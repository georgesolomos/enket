// Private observations. Preserve malformed and incomplete entries before a
// validator for executable rate blocks could discard their identity.
import { isDeepStrictEqual } from 'node:util'
import { z } from 'zod'
import { hash } from './store.ts'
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
  targets: readonly Scope[]
  value: Extract<Version['retailer'], { basis: 'corrected' }>
}

type Slot = Observation['credits'][number]
function listed(s: Slot) {
  const from = z.iso.date().safeParse(s.from).data
  const through = z.iso.date().safeParse(s.through).data
  return {
    audPerKWh: price.safeParse(s.unitPrice).data ?? null,
    applies: from && through && from <= through ? { from, through } : null,
  }
}

/**
 * Apply at most one scoped correction to an identifiable flat market credit. Keep
 * government benefits separate and withhold an ambiguous retailer price. Overlapping
 * corrections are an error even if their prices agree.
 */
export function resolveCredits(o: Observation, active: readonly CreditCorrection[]) {
  const matches = active.filter((d) => d.targets.some((t) => sameScope(o.scope, t)))
  if (matches.length > 1) throw Error('Overlapping retailer credit decisions')
  const [decision] = matches
  const slots = o.credits.filter((s) => s.payer === 'RETAILER' && s.scheme === 'OTHER')
  const government = o.credits
    .filter((s) => s.payer === 'GOVERNMENT' && s.scheme === 'PREMIUM' && s.flatKWh)
    .map((s) => ({ scheme: 'PREMIUM' as const, ...listed(s) }))
  const [slot] = slots
  const d = o.detail
  let retailer: Exclude<Version['retailer'], { basis: 'timed' }>
  if (o.malformed || o.credits.some((s) => !s.payer || !s.scheme) || slots.length > 1)
    retailer = { basis: 'unresolved', reason: 'ambiguous-retailer' }
  else if (!slot) retailer = { basis: 'unresolved', reason: 'missing-retailer' }
  else if (
    !slot.flatKWh ||
    (decision &&
      (d.customerType !== 'RESIDENTIAL' ||
        d.fuelType !== 'ELECTRICITY' ||
        d.brand !== o.scope.endpoint ||
        d['type'] !== 'MARKET'))
  )
    retailer = { basis: 'unresolved', reason: 'unsupported-retailer' }
  else if (decision) retailer = decision.value
  else if ((slot.from !== undefined || slot.through !== undefined) && !listed(slot).applies)
    retailer = { basis: 'unresolved', reason: 'unsupported-retailer' }
  else retailer = { basis: 'listed', ...listed(slot) }
  return { retailer, government }
}

/**
 * Withhold corrected or unpublished prices on standing offers. The correction process
 * covers market offers only.
 */
export function standingCredit(
  o: Observation,
  active: readonly CreditCorrection[],
  published: boolean,
) {
  const { retailer } = resolveCredits(o, active)
  if (
    retailer.basis === 'corrected' ||
    (retailer.basis === 'listed' && retailer.audPerKWh !== null && !published)
  )
    return { basis: 'unresolved', reason: 'unsupported-retailer' } as const
  return retailer
}
