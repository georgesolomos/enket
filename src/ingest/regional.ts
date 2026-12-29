import { z } from 'zod'
import { example, request } from '../home/day.ts'
import { regionalDay } from '../home/regional-day.ts'
import { ausgrid, ausnet } from './regional-reviews.ts'
import { canonical } from './store.ts'
import { normalPrice, sameScope, type Observation, type Scope } from './credits.ts'

const window = { from: z.literal('11:00'), until: z.literal('14:00'), clock: z.literal('LOCAL') }
export const regionalFinding = z.discriminatedUnion('field', [
  z.strictObject({
    field: z.literal('clock'),
    offerType: z.literal('STANDING'),
    slot: z.literal('solar-sharer'),
    value: z.strictObject(window),
  }),
  z.strictObject({
    field: z.literal('allowance'),
    offerType: z.literal('STANDING'),
    slot: z.literal('midday-power-saver'),
    value: z.strictObject({ ...window, dailyKWh: z.literal(24), per: z.literal('connection') }),
  }),
  z.strictObject({
    field: z.literal('claim'),
    offerType: z.literal('MARKET'),
    slot: z.literal('disputed'),
    value: z.strictObject({ displayOnly: z.literal(true), price: z.null() }),
  }),
])
type Finding = z.infer<typeof regionalFinding>
// A release addition does not extend the three private preview targets.
const pins = [ausgrid[0], ausnet[0], ausnet[1]] as const

/** Bind each kind of review to its independently verified revision and location. */
export function regionalPin(scope: Scope, sha256: string, finding: Finding) {
  const pin = pins.find(
    (p) =>
      sameScope({ ...p, postcode: scope.postcode }, scope) && Object.hasOwn(p.keys, scope.postcode),
  )
  if (
    !pin ||
    pin.sha256 !== sha256 ||
    pin.basis !== finding.slot ||
    pin.offerType !== finding.offerType
  )
    throw Error('Unreviewed regional evidence')
  return pin
}

// Keep the actual tier order, volumes, units and terms. Reordering seasons,
// weekday lists or distinct bands and changing unrelated prices are harmless.
function normalized(key: string, value: unknown): unknown {
  if (Array.isArray(value)) {
    const items = value.map((v) => normalized('', v))
    if (['periods', 'timeOfUseRates', 'days', 'timeOfUse'].includes(key))
      return items.map(canonical).sort()
    return items
  }
  if (!value || typeof value !== 'object') return value
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, normalized(k, v)]))
}
function reviewedPeriods(
  input: Observation['detail']['electricityContract']['tariffPeriod'],
  view: 'terms' | 'reviewed-prices',
) {
  const periods = structuredClone(input)
  for (const period of periods) {
    delete period['dailySupplyCharge']
    const bands = period['timeOfUseRates']
    if (!Array.isArray(bands)) continue
    for (const band of bands) {
      if (!Array.isArray(band?.rates)) continue
      for (const rate of band.rates) {
        if (!rate || typeof rate !== 'object') continue
        if (view === 'reviewed-prices' && rate.volume === 24)
          rate.unitPrice = normalPrice(rate.unitPrice)
        else delete rate.unitPrice
      }
    }
  }
  return normalized('periods', periods)
}

function dependencies(source: Observation) {
  const { electricityContract, ...product } = source.detail
  const { solarFeedInTariff, tariffPeriod, ...conditions } = electricityContract
  // Keep each reviewed price inside its original tier while sorting bands.
  return {
    terms: canonical({ product, conditions, periods: reviewedPeriods(tariffPeriod, 'terms') }),
    prices: canonical(reviewedPeriods(tariffPeriod, 'reviewed-prices')),
  }
}

/** Compare refreshed evidence against an original verified with regionalPin before using the dated pilot.
 * A market claim can explain physical room only. The example assumes battery ownership
 * and no solar. No review grants eligibility, permission or a bill.
 */
export function regionalOutcome(
  original: Observation,
  current: Observation,
  pin: ReturnType<typeof regionalPin>,
  date: string,
) {
  if (
    !sameScope(original.scope, { ...pin, postcode: original.scope.postcode }) ||
    !Object.hasOwn(pin.keys, original.scope.postcode) ||
    original.detail['type'] !== pin.offerType
  )
    throw Error('Wrong regional target')
  if (!sameScope(original.scope, current.scope)) return { status: 'new-revision' as const }
  const before = dependencies(original),
    after = dependencies(current)
  if (before.terms !== after.terms) return { status: 'held' as const }
  const settings = example(
    request.parse({
      home: { postcode: current.scope.postcode, solar: false, battery: true },
      at: current.scope.lastUpdated,
    }),
  )
  const day = regionalDay(pin, z.iso.date().parse(date), settings)
  const status = before.prices === after.prices ? ('retained' as const) : ('conflict' as const)
  return {
    status,
    day,
    eligibility: 'needs-confirmation',
    price: null,
    storedExportPermission: 'unknown',
  }
}
