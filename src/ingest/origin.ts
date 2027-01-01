import { z } from 'zod'
import {
  flatPurchases,
  originPurchases,
  originRevisions,
  price,
  type OriginTerms,
} from '../home/catalogue.ts'
import { windows } from '../interpret/bands.ts'
import { interpret, type Interpretation } from '../interpret/rules.ts'
import type { Detail } from './source.ts'
import { daily, singleRate, timed } from './windows.ts'

// The three Adelaide Battery Earner revisions in home/catalogue.ts
// share the 17:00–21:00 window. EME includes the last minute, while
// the projected clock excludes its end. See audit/sapn/README.md.
const peak = '17:00-20:59'
const outside = '21:00-16:59'
const hours = { from: '17:00', until: '21:00' } as const
function imports({ basis, issues, bands }: Interpretation['imports']) {
  if (
    basis !== 'published' ||
    issues.length ||
    bands.length !== 2 ||
    bands.some((b) => b.period !== 'P1Y' || b.startDate !== '07-01' || b.endDate !== '06-30')
  )
    return null
  const off = singleRate(bands, outside)
  if (!off) return null
  return (
    originPurchases.safeParse({
      ...flatPurchases(off, 'KWH'),
      peak: singleRate(bands, peak),
      peakWindow: hours,
    }).data ?? null
  )
}

// Independent undated rates. A missing price can leave the other window
// usable, while an unidentified or overlapping band could affect either.
// Inspect any listed volume so it holds only its own window.
const feed = timed('P1Y', 'any')
function exportsFor(c: Detail['electricityContract'], i: Interpretation): OriginTerms['retailer'] {
  const result: OriginTerms['retailer'] = {
    basis: 'timed',
    pricing: 'single-per-window',
    outsideAUDPerKWh: null,
    evening: null,
  }
  const entries = feed.safeParse(c['solarFeedInTariff']).data
  if (i.clock !== 'LOCAL' || i.exports.basis !== 'published' || !entries) return result
  const bands = entries.map((e) => e.timeVaryingTariffs[0])
  const evening = bands.filter((b) => daily(b.timeVariations, peak))
  const other = bands.filter((b) => daily(b.timeVariations, outside))
  if (evening.length + other.length !== bands.length) return result
  const single = (matches: typeof bands) => {
    if (matches.length !== 1) return null
    const rate = matches[0]!.rates[0]
    return rate.volume === undefined ? rate : null
  }
  const first = single(evening)
  if (first) result.evening = { ...hours, audPerKWh: first.unitPrice ?? null }
  result.outsideAUDPerKWh = single(other)?.unitPrice ?? null
  return result
}

const separate = z.object({
  period: z.literal('P1Y'),
  dailySupplyCharge: price,
  rates: z.tuple([
    z.object({ measureUnit: z.literal('KWH'), unitPrice: price, volume: z.never().optional() }),
  ]),
})
const flatCircuit = z.tuple([
  z.object({
    rateBlockUType: z.literal('singleRate'),
    singleRate: separate,
    startDate: z.never().optional(),
    endDate: z.never().optional(),
    timeOfUseRates: z.never().optional(),
  }),
])
const timedCircuit = z
  .array(
    z.object({
      rateBlockUType: z.literal('timeOfUseRates'),
      singleRate: z.never().optional(),
      startDate: z.literal('2024-04-18'),
      endDate: z.literal('9999-12-31'),
      timeOfUseRates: z.tuple([separate.extend({ timeOfUse: windows })]),
    }),
  )
  .length(3)

function circuit(
  kind: (typeof originRevisions)[number]['kind'],
  raw: unknown,
): OriginTerms['circuit'] {
  if (kind === 'general') return null
  if (kind === 'flat') {
    const rate = flatCircuit.safeParse(raw).data?.[0].singleRate
    return rate
      ? { kind, supplyAUD: rate.dailySupplyCharge, audPerKWh: rate.rates[0].unitPrice }
      : null
  }
  const entries = timedCircuit.safeParse(raw).data
  if (!entries) return null
  const bands = entries.map((e) => e.timeOfUseRates[0])
  const supplyAUD = bands[0]!.dailySupplyCharge
  const rate = (...spans: string[]) =>
    bands.find((b) => daily(b.timeOfUse, ...spans))?.rates[0].unitPrice
  const day = rate('09:30-16:29'),
    night = rate('23:30-06:29'),
    rest = rate('06:30-09:29', '16:30-23:29')
  if (!day || !night || !rest || bands.some((b) => b.dailySupplyCharge !== supplyAUD)) return null
  return {
    kind,
    supplyAUD,
    applies: { from: entries[0]!.startDate, through: entries[0]!.endDate },
    daytime: { from: '09:30', until: '16:30', audPerKWh: day },
    overnight: { from: '23:30', until: '06:30', audPerKWh: night },
    outsideAUDPerKWh: rest,
  }
}

// The OTHER condition needs a separate interpretation for each reviewed revision. Its
// presence alone cannot exclude a household.
const requiredClauses = [
  /must be net metered and must not be receiving a premium feed-in tariff/i,
  /must not exceed 50kW of inverter capacity or must be limited to 50kW of export/i,
  /\beligible network tariff\b/i,
]
const conditions = z
  .array(z.object({ type: z.literal('OTHER'), description: z.string() }))
  .length(3)

/**
 * Validate Battery Earner against its reviewed revision and circuit. Preserve separate
 * load terms for inspection without treating that circuit as a battery charging source.
 */
export function originTerms(d: Detail, controlledLoad: boolean): OriginTerms {
  const contract = d.electricityContract
  const terms = interpret(d)
  const revision = originRevisions.find(
    (r) => r.planId === d.planId && r.lastUpdated === d.lastUpdated,
  )
  const meterTypes = z
    .tuple([z.literal('Type 4'), z.literal('Type 4a')])
    .safeParse(contract['meterTypes']).data
  const checks = conditions.safeParse(contract['eligibility']).data
  const supported =
    checks &&
    requiredClauses.every((clause) => checks.some(({ description }) => clause.test(description)))
  const invalid = 'Unreviewed Origin revision or requirements'
  if (!revision || !meterTypes || !supported) throw Error(invalid)
  if (controlledLoad !== (revision.kind !== 'general')) throw Error(invalid)
  if (terms.vpp.participation !== 'not-indicated') throw Error(invalid)

  const period = contract.tariffPeriod[0]!
  const localSchedule =
    terms.clock === 'LOCAL' &&
    contract.tariffPeriod.length === 1 &&
    period['timeZone'] === undefined &&
    period['demandCharges'] === undefined &&
    period['singleRate'] === undefined
  return {
    family: 'origin',
    controlledLoad,
    circuit: circuit(revision.kind, contract['controlledLoad']),
    meterTypes,
    inverterOrExportLimitKW: 50,
    fairUseExampleKWh: null,
    government: [],
    purchases: localSchedule ? imports(terms.imports) : null,
    retailer: exportsFor(contract, terms),
  }
}
