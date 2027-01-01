import { z } from 'zod'
import { digest, instant, label, postcode, revision, type Recurring } from '../national/terms.ts'
import { scopeOf, type Listing, type Projection } from '../national/regions.ts'
import { processPlan } from './automatic.ts'
import { observe, type Capture } from './credits.ts'
import { canonical, hash } from './store.ts'

// An explicit judgement about source conditions, never a price override.
// Keep the private evidence reference out of the public facts.
const decision = z.strictObject({
  endpoint: label,
  planId: label,
  lastUpdated: instant,
  sha256: digest,
  distributor: label,
  postcodes: z
    .array(postcode)
    .min(1)
    .refine((codes) => new Set(codes).size === codes.length),
  reviewedAt: instant,
  evidence: label,
  basis: z.literal('ordinary-general-use'),
  conditions: z.literal('conditional-access-no-required-extras'),
  credit: z.literal('direct-retailer-only'),
  checks: z.array(label).min(1),
})
type Decision = z.infer<typeof decision>

function reviewedTerms(source: Capture, listing: Listing, review: Decision) {
  const { distributor, postcodes } = review
  const { detail, availability } = observe(source, { distributor, postcode: postcodes[0]! })
  if (
    source.sha256 !== review.sha256 ||
    source.endpoint !== review.endpoint ||
    detail.planId !== review.planId ||
    detail.lastUpdated !== review.lastUpdated ||
    detail['type'] !== listing.offerType ||
    detail.displayName !== listing.name ||
    availability.effectiveFrom !== listing.effectiveFrom ||
    availability.effectiveTo !== listing.effectiveTo
  )
    throw Error('Changed review source')
  const { purchase, direct, engine, evidence } = processPlan(detail)
  if (
    !purchase ||
    !direct ||
    engine.length ||
    evidence.some((e) => e !== 'fees' && e !== 'green-power')
  )
    throw Error('Outside ordinary review')
  const { supplyAUD, clock, buy } = purchase
  const { reviewedAt, checks } = review
  return {
    ...listing,
    distributor,
    reviewedAt,
    checks,
    failed: false,
    enrolment: 'conditional',
    vpp: 'not-indicated',
    retailerControl: 'not-indicated',
    requires: [],
    kind: 'recurring',
    clock,
    supplyAUD,
    purchaseGST: 'add-10-percent',
    schedule: { clock, buy, sell: { default: direct.unitPrice, periods: [] } },
    imports: null,
    importHold: null,
    directAUDPerKWh: null,
    creditDates: direct.dates,
    sale: null,
    reward: null,
    payment: null,
  } satisfies Omit<Recurring, 'key' | 'postcode'>
}

function findListing(p: Projection, review: Decision) {
  for (const group of p.listings ?? []) {
    const offer = group.offers.find(
      (r) =>
        r.endpoint === review.endpoint &&
        r.planId === review.planId &&
        r.lastUpdated === review.lastUpdated &&
        r.sha256 === review.sha256,
    )
    if (offer && !offer.controlledLoad) return { group, offer }
  }
  throw Error('Missing exact general-use listing')
}

/**
 * Replace only explicitly reviewed listings in a verified input. Recompute
 * rates from source bytes. Every postcode needs a matching regional example.
 * Recheck the proposed projection independently before staging it.
 */
export function applyOrdinaryReview(p: Projection, source: Capture, value: unknown): Projection {
  const review = decision.parse(value)
  if (review.distributor !== p.distributor) throw Error('Changed review network')
  const { group, offer } = findListing(p, review)
  const facts = reviewedTerms(source, offer, review)
  const sites = new Map(p.sites.map((s) => [s.postcode, s]))
  const approved = new Set(review.postcodes)
  const area = z
    .object({
      includedPostcodes: z.array(postcode),
      excludedPostcodes: z.array(postcode).default([]),
    })
    .parse(source.listing['geography'])
  const possible = new Set(area.includedPostcodes).difference(new Set(area.excludedPostcodes))
  const additions = review.postcodes.map((postcode) => {
    if (
      !possible.has(postcode) ||
      !group.postcodes.includes(postcode) ||
      !sites.get(postcode)?.usageRegion
    )
      throw Error('Outside reviewed sites')
    const scope = scopeOf({ ...facts, postcode })
    const key = hash(canonical([scope, source.sha256]))
    return revision.parse({ ...facts, postcode, key })
  })
  const listings = p.listings!.filter((g) => g !== group)
  const others = group.offers.filter((r) => r !== offer)
  if (others.length) listings.push({ ...group, offers: others })
  const remaining = group.postcodes.filter((code) => !approved.has(code))
  if (remaining.length) listings.push({ postcodes: remaining, offers: [offer] })
  const { listings: previous, ...base } = p
  return { ...base, rows: [...p.rows, ...additions], ...(listings.length && { listings }) }
}
