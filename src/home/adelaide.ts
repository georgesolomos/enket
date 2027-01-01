import type { Successor } from './rollover.ts'
import { creditResolver, creditReview } from './validity.ts'
import { z } from 'zod'
import { canonical, sha256Of } from '../canonical.ts'
import {
  adelaideTerms,
  dailyEndpoint,
  instant,
  positivePrice,
  type Quote,
  type Version,
} from './terms.ts'
import { createDailyLookup, type DailyRevision } from './daily.ts'
import { evaluateHome } from './household.ts'
import { digest } from './regional-review.ts'
import type { request } from './day.ts'

const unique = (items: string[]) => new Set(items).size === items.length
const checks = z
  .array(
    z.enum([
      'smart-meter',
      'network-tariff',
      'contract',
      'qualifications',
      'fixed-aest',
      'meter-clock',
      'meter',
      'offer-end',
      'type-4-meter',
      'primary-load',
      'reasonable-use',
      'free-window-hours',
      'daily-reset',
      'general-use',
      'area-availability',
      'feed-in-eligibility',
      'meter-conflict',
      'billing-frequency',
      'direct-debit',
      'self-scheduling',
      'billing-period-average',
      'power-response-events',
      'greenpower',
      'government-eligibility',
      'scheme-combination',
      'market-benefits',
      'feed-in-dates',
      'local-time-adjustment',
      'rate-units',
      'interval-meter',
      'daylight-opt-in',
      'referral-discount',
      'signup-card-or-direct-debit',
      'excess-rate',
    ]),
  )
  .min(1)
  .refine(unique)
const season = z.union([
  z.strictObject({ from: z.literal('01-01'), through: z.literal('12-31') }),
  z.strictObject({ from: z.literal('07-01'), through: z.literal('06-30') }),
])
const sharer = z.strictObject({
  period: z.enum(['P1D', 'P1Y']),
  listedBlockKWh: z.literal(24).nullable(),
  retailerDailyKWh: z.int().positive().nullable(),
  billingPeriodAverageKWhPerDay: z.int().positive().optional(),
  retailerBatteryCharging: z.literal('included-in-primary-load').optional(),
  localClockReview: z.literal(true).optional(),
  retainIncompleteTier: z.literal(true).optional(),
  namedExcess: z
    .strictObject({ band: z.literal('Solar Soak'), audPerKWh: positivePrice })
    .optional(),
})

// Type 0 conflicts with the meter advice on the fixed-price exception.
// A different retailer cannot use the exception to bypass its pricing screen.
function supportedFixedScreen(r: DailyRevision) {
  if (!r.fixedPriceReview) return r.endpoint !== 'amber' && !r.meterTypes.includes('Type 0')
  return (
    r.endpoint === 'amber' &&
    r.meterTypes.length === 1 &&
    r.meterTypes[0] === 'Type 0' &&
    !!r.solarSharer &&
    r.checks.includes('meter-conflict')
  )
}

function supportedClass(r: DailyRevision) {
  if (r.offerType === 'STANDING') return !r.marketHours
  return (
    !!r.marketHours &&
    !r.solarSharer &&
    !r.primaryLoadReview &&
    (r.marketHours === 'listed' || r.checks.includes('free-window-hours'))
  )
}

function supportedClock(r: DailyRevision) {
  if (r.clock === 'LOCAL') return !r.solarSharer?.localClockReview
  return !!r.solarSharer?.localClockReview && r.checks.includes('fixed-aest')
}

const dailyEvidence = z
  .strictObject({
    endpoint: dailyEndpoint,
    planId: z.string().regex(/^[A-Z0-9]+@EME$/),
    lastUpdated: instant,
    effectiveFrom: instant,
    effectiveTo: instant.nullable(),
    offerType: z.enum(['STANDING', 'MARKET']),
    controlledLoadTypes: z.union([
      z.tuple([]),
      z.tuple([z.literal('singleRate')]),
      z.tuple([
        z.literal('timeOfUseRates'),
        z.literal('timeOfUseRates'),
        z.literal('timeOfUseRates'),
      ]),
    ]),
    controlledLoadDates: z
      .strictObject({ from: z.iso.date(), through: z.iso.date() })
      .refine((d) => d.from <= d.through)
      .optional(),
    meterTypes: z
      .array(z.enum(['Type 0', 'Type 4', 'Type 4a', 'Type 5']))
      .min(1)
      .refine(unique),
    clock: z.enum(['LOCAL', 'AEST']),
    season,
    tail: positivePrice.nullable(),
    checks,
    eligibility: z.enum(['reviewed-other', 'existing-smart-meter']).optional(),
    marketHours: z.enum(['listed', '11:00', '23:00']).optional(),
    primaryLoadReview: z.literal(true).optional(),
    fixedPriceReview: z.literal(true).optional(),
    solarSharer: sharer.optional(),
  })
  .refine(supportedClass)
  .refine(supportedFixedScreen)
  .refine(supportedClock)
  .refine((r) => !r.solarSharer?.namedExcess || r.tail === null)
  .refine((r) => !r.controlledLoadDates || r.controlledLoadTypes.length > 0)
  .refine((r) => r.eligibility !== 'existing-smart-meter' || r.checks.includes('smart-meter'))
  .refine((r) => !r.primaryLoadReview || r.checks.includes('primary-load'))
  .refine((r) => r.eligibility !== 'reviewed-other' || r.checks.includes('area-availability'))
  .refine(
    (r) =>
      !r.solarSharer?.billingPeriodAverageKWhPerDay || r.checks.includes('billing-period-average'),
  )

export const adelaide = {
  pilot: adelaideTerms,
  creditReviews: z.array(creditReview),
  sources: z.array(digest),
  daily: z.array(dailyEvidence),
}

type Adelaide = z.infer<z.ZodObject<typeof adelaide>>

// The pilot alias predates content keys. Only the original complete quote can
// keep that alias. Changes and partial quotes need their own content identity.
const originalQuoteDigest = '06f83c3d85d3ec9a73f14c694985e703639e1c09856809129e9e7c917a5d8407'

async function checkQuote({ key, ...terms }: Quote) {
  const expected = key === 'agl-battery-rewards-5000' ? originalQuoteDigest : key
  if ((await sha256Of(canonical(terms))) !== expected)
    throw Error('Supplementary quote key mismatch')
}

// These families carry product-specific advice and labels. A matching rate
// schedule elsewhere cannot establish those conditions.
function supportedProduct(v: Version) {
  switch (v.family) {
    case 'free4':
      return v.endpoint === 'ovo-energy'
    case 'anytime':
      return v.endpoint === 'future-x'
    case 'solarmax':
      return v.endpoint === 'covau'
    case 'zerohero':
    case 'four4free':
      return v.endpoint === 'globird'
    default:
      return true // Other families restrict their endpoint in the schema.
  }
}

async function checkSources({ pilot, sources }: Adelaide) {
  const { versions, observedAt, distributor, postcode } = pilot
  if (sources.length !== versions.length) throw Error('Missing or extra Adelaide source')
  if (pilot.quote) {
    if (versions.some((v) => v.key === pilot.quote?.key)) throw Error('Duplicate quote key')
    await checkQuote(pilot.quote)
  }
  if (!versions.every(supportedProduct)) throw Error('Unsupported Adelaide product')
  await Promise.all(
    versions.map(async ({ endpoint, planId, lastUpdated, key }, i) => {
      if (Date.parse(lastUpdated) > Date.parse(observedAt))
        throw Error('Revision after observation')
      const scope = { endpoint, planId, lastUpdated, distributor, postcode }
      if ((await sha256Of(canonical([scope, sources[i]]))) !== key)
        throw Error('Adelaide key mismatch')
    }),
  )
}

/** Bind a validated Adelaide projection to its own evidence. A caller receives a fresh copy on every edit. */
export async function openAdelaide(
  data: Adelaide,
  termsSha256: string,
  successors: readonly Successor[] = [],
) {
  const { pilot, daily } = data
  const { catalogueId, ...content } = pilot
  if ((await sha256Of(canonical(content))) !== catalogueId) throw Error('Pilot catalogue mismatch')
  await checkSources(data)
  const lookup = createDailyLookup(daily)
  const tiers = pilot.versions.filter((v) => v.family === 'daily-24kWh')
  if (tiers.length !== daily.length || !tiers.every((v) => lookup(v)))
    throw Error('Daily evidence mismatch')
  const { creditReviews } = data
  const terms: unknown[] = [catalogueId, daily]
  if (creditReviews.length || successors.length) terms.push(creditReviews)
  if (successors.length) terms.push(successors)
  if ((await sha256Of(canonical(terms))) !== termsSha256) throw Error('Unreviewed Adelaide terms')
  const resolve = creditResolver(pilot, creditReviews)
  return (query: ReturnType<typeof request.parse>) =>
    evaluateHome(resolve(Date.parse(query.at)), query, lookup)
}
