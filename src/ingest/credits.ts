// Private observations. Preserve malformed and incomplete entries before a
// validator for executable rate blocks could discard their identity.
import { interpret, type Interpretation } from '../interpret/rules.ts'
import { isDeepStrictEqual } from 'node:util'
import { z } from 'zod'
import { canonical, hash } from './store.ts'
import { parseDetail, type Detail, type Listing } from './source.ts'
import { instant, price, type Version } from '../home/catalogue.ts'

export type Scope = {
  endpoint: string
  distributor: string
  postcode: string
  planId: string
  lastUpdated: string
}
export type Capture = {
  endpoint: string
  listing: Listing
  raw: Buffer
  sha256: string
}
const availability = z.object({
  geography: z.object({
    distributors: z.array(z.string()),
    includedPostcodes: z.array(z.string()),
    excludedPostcodes: z.array(z.string()).default([]),
  }),
  effectiveFrom: instant,
  effectiveTo: instant.optional(),
})

// Compare the complete supplied fields before parsing strips extra geography
// or defaults exclusions. Only a jointly omitted end means no listed end.
function reconcile(listing: Listing, detail: Detail) {
  for (const field of ['type', 'geography', 'effectiveFrom', 'effectiveTo']) {
    const label = field + ' for ' + listing.planId
    if (listing[field] === undefined && detail[field] === undefined) {
      if (field === 'effectiveTo') continue
      throw Error('Missing listing and detail ' + label)
    }
    if (listing[field] === undefined) throw Error('Missing listing ' + label)
    if (detail[field] === undefined) throw Error('Missing detail ' + label)
    if (!isDeepStrictEqual(listing[field], detail[field])) throw Error('Listing mismatch ' + label)
  }
  const bounds = availability.parse(detail)
  if (bounds.effectiveTo && Date.parse(bounds.effectiveTo) <= Date.parse(bounds.effectiveFrom))
    throw Error('Invalid effective interval for ' + listing.planId)
  return bounds
}

const entry = z.object({
  payerType: z.string(),
  scheme: z.string(),
})
const flat = z.object({
  tariffUType: z.literal('singleTariff'),
  timeVaryingTariffs: z.never().optional(),
  singleTariff: z.object({
    period: z.literal('P1Y'),
    rates: z.tuple([
      z.object({
        measureUnit: z.literal('KWH'),
        volume: z.never().optional(),
        unitPrice: z.unknown().optional(),
      }),
    ]),
  }),
  startDate: z.unknown().optional(),
  endDate: z.unknown().optional(),
})
function observeSlot(raw: unknown, i: number) {
  const identity = entry.safeParse(raw).data
  const block = flat.safeParse(raw).data
  return {
    raw,
    path: '/electricityContract/solarFeedInTariff/' + i,
    payer: identity?.payerType,
    scheme: identity?.scheme,
    flatKWh: !!block,
    unitPrice: block?.singleTariff.rates[0].unitPrice,
    from: block?.startDate,
    through: block?.endDate,
  }
}
/**
 * Reconcile the archived listing and detail before interpreting any credit.
 * Preserve malformed entries for review without assigning a price.
 */
export function observe(capture: Capture, area: Pick<Scope, 'distributor' | 'postcode'>) {
  const { endpoint, raw, listing, sha256 } = capture
  if (hash(raw) !== sha256) throw Error('Capture digest mismatch')
  const detail = parseDetail(raw, listing)
  const { geography: g, effectiveFrom, effectiveTo } = reconcile(listing, detail)
  if (
    !g.distributors.includes(area.distributor) ||
    !g.includedPostcodes.includes(area.postcode) ||
    g.excludedPostcodes.includes(area.postcode)
  )
    throw Error('Outside capture geography')
  const { planId, lastUpdated } = detail
  const list = detail.electricityContract['solarFeedInTariff']
  const malformed = list !== undefined && !Array.isArray(list)
  const slots = Array.isArray(list) ? list : []
  if (malformed) slots.push(list)
  return {
    scope: {
      endpoint,
      planId,
      lastUpdated,
      distributor: area.distributor,
      postcode: area.postcode,
    },
    sha256,
    listing,
    detail,
    availability: { effectiveFrom, effectiveTo: effectiveTo ?? null },
    credits: slots.map(observeSlot),
    malformed,
  }
}
export type Observation = ReturnType<typeof observe>

/** Match corrections by endpoint, full plan ID, update, postcode and distributor. */
export const sameScope = (a: Scope, b: Scope) =>
  a.endpoint === b.endpoint &&
  a.planId === b.planId &&
  a.lastUpdated === b.lastUpdated &&
  a.postcode === b.postcode &&
  a.distributor === b.distributor

// The caller supplies one active set. No persistence or live register here.
export type CreditCorrection = {
  id: string
  targets: readonly ReturnType<typeof creditTarget>[]
  value: Extract<Version['retailer'], { basis: 'corrected' }>
}

type Slot = Observation['credits'][number]
function listed(s: Slot) {
  const from = z.iso.date().safeParse(s.from).data
  const through = z.iso.date().safeParse(s.through).data
  if (!s.flatKWh) return null
  const audPerKWh = price.safeParse(s.unitPrice).data
  if (s.unitPrice !== undefined && audPerKWh === undefined) return null
  if (s.from === undefined && s.through === undefined)
    return { audPerKWh: audPerKWh ?? null, applies: null }
  if (!from || !through || from > through) return null
  return { audPerKWh: audPerKWh ?? null, applies: { from, through } }
}

function retailerSlot(o: Observation) {
  const slots = o.credits.filter((s) => s.payer === 'RETAILER' && s.scheme === 'OTHER')
  // An unclassified credit might be another retailer price. Do not
  // choose a seemingly unique slot until all payers are accounted for.
  const unidentified = o.credits.some((slot) => !slot.payer || !slot.scheme)
  if (o.malformed || unidentified || slots.length > 1) return 'ambiguous-retailer'
  const [slot] = slots
  if (!slot) return 'missing-retailer'
  return slot.flatKWh ? slot : 'unsupported-retailer'
}

function market(o: Observation) {
  const d = o.detail
  return (
    d.customerType === 'RESIDENTIAL' &&
    d.fuelType === 'ELECTRICITY' &&
    d.brand === o.scope.endpoint &&
    d['type'] === 'MARKET'
  )
}

// Import bands and other payers have independent calculations. Keep the rest of
// the contract (including eligibility prose) and all non-owned slot conditions.
function dependencies(o: Observation, slot: Slot) {
  const { electricityContract, ...product } = o.detail
  const { tariffPeriod, solarFeedInTariff, timeZone, ...conditions } = electricityContract
  const terms = structuredClone(slot.raw) as Record<string, unknown>
  delete terms['startDate']
  delete terms['endDate']
  const single = terms['singleTariff'] as { rates: Record<string, unknown>[] }
  delete single.rates[0]!['unitPrice']
  return hash(canonical({ product, conditions, terms }))
}

/** Bind an exact residential market target to its reviewed conditions and observed fields. */
export function creditTarget(o: Observation) {
  const slot = retailerSlot(o)
  if (typeof slot === 'string' || !market(o))
    throw Error('Expected unique flat market retailer credit')
  return {
    ...o.scope,
    sha256: o.sha256,
    conditions: dependencies(o, slot),
    original: { unitPrice: slot.unitPrice, from: slot.from, through: slot.through },
  }
}

/** Compare listed decimals without rounding or equating missing values with zero. */
export function normalPrice(value: unknown) {
  const amount = price.safeParse(value).data
  if (!amount) return value
  const [whole, fraction = ''] = amount.split('.')
  return whole!.replace(/^0+(?=\d)/, '') + '.' + fraction.replace(/0+$/, '')
}

function contradiction(
  slot: Slot,
  target: ReturnType<typeof creditTarget>,
  value: CreditCorrection['value'],
) {
  // Repeating either the original or the approved price is consistent.
  // A new explicit date can still contradict the original scope.
  const prior = target.original
  const amount = normalPrice(slot.unitPrice)
  if (
    slot.unitPrice !== undefined &&
    amount !== normalPrice(prior.unitPrice) &&
    amount !== normalPrice(value.audPerKWh)
  )
    return true
  return (
    (slot.from !== undefined && slot.from !== prior.from) ||
    (slot.through !== undefined && slot.through !== prior.through)
  )
}

type Retailer = Exclude<Version['retailer'], { basis: 'timed' }>
type Outcome = { status: 'source' | 'held' | 'conflict' | 'retained'; retailer: Retailer }

// Separate payers can share a window. Only issues on this exact slot
// undermine its flat price. Scheme combination still requires confirmation.
function supportedPrice(slot: Slot, pricing: Interpretation['exports']) {
  const value = listed(slot)
  if (!value || value.audPerKWh === null) return value
  if (pricing.basis !== 'published') return null
  if (pricing.issues.some((i) => i.path === slot.path || i.path.startsWith(slot.path + '/')))
    return null
  return value
}

function resolveRetailer(
  o: Observation,
  pricing: Interpretation['exports'],
  match?: { decision: CreditCorrection; target: ReturnType<typeof creditTarget> },
): Outcome {
  const slot = retailerSlot(o)
  if (typeof slot === 'string')
    return { status: match ? 'held' : 'source', retailer: { basis: 'unresolved', reason: slot } }
  const unsupported = { basis: 'unresolved', reason: 'unsupported-retailer' } as const
  if (!match) {
    const original = supportedPrice(slot, pricing)
    return { status: 'source', retailer: original ? { basis: 'listed', ...original } : unsupported }
  }
  const { target, decision } = match
  if (!market(o) || target.conditions !== dependencies(o, slot))
    return { status: 'held', retailer: unsupported }
  return {
    status: contradiction(slot, target, decision.value) ? 'conflict' : 'retained',
    retailer: decision.value,
  }
}

/** Report private refresh drift separately from the effective catalogue credit. */
export function inspectCredit(
  o: Observation,
  active: readonly CreditCorrection[],
  pricing = interpret(o.detail).exports,
) {
  const matches = active.flatMap((decision) =>
    decision.targets.filter((t) => sameScope(o.scope, t)).map((target) => ({ decision, target })),
  )
  if (matches.length > 1) throw Error('Overlapping retailer credit decisions')
  return { sha256: o.sha256, ...resolveRetailer(o, pricing, matches[0]) }
}

/** Resolve one market credit without transferring authority to government benefits. */
export function resolveCredits(
  o: Observation,
  active: readonly CreditCorrection[],
  pricing = interpret(o.detail).exports,
) {
  const government = o.credits
    .filter((s) => s.payer === 'GOVERNMENT' && s.scheme === 'PREMIUM')
    .map((s) => {
      const value = supportedPrice(s, pricing)
      if (!value)
        return { scheme: 'PREMIUM', basis: 'unresolved', reason: 'unsupported-government' } as const
      return { scheme: 'PREMIUM' as const, ...value }
    })
  return { retailer: inspectCredit(o, active, pricing).retailer, government }
}

/**
 * Withhold corrected or unpublished prices on standing offers. The correction process
 * covers market offers only. Supply the export interpretation for these same bytes.
 */
export function standingCredit(
  o: Observation,
  active: readonly CreditCorrection[],
  pricing: Interpretation['exports'],
) {
  const { retailer } = inspectCredit(o, active, pricing)
  if (retailer.basis === 'corrected')
    return { basis: 'unresolved', reason: 'unsupported-retailer' } as const
  return retailer
}
