import { z } from 'zod'
import { price, type AdjustedVersion, type AdjustedTerms } from '../home/catalogue.ts'
import { extract, missingUnit, windows, zero, type Band } from '../interpret/bands.ts'
import { interpret, type Interpretation } from '../interpret/rules.ts'
import type { Detail } from './source.ts'

type Contract = Detail['electricityContract']
type Retailer = AdjustedVersion['retailer']
export type EveningOrder = NonNullable<Retailer['evening']>['dailyOrder']

// EME inclusive end minutes, including the overnight outside band.
function daily(spans: Band['windows'], ...expected: string[]) {
  return (
    spans?.length === expected.length &&
    expected.every((pair) =>
      spans.some(
        (w) =>
          w.days.length === 7 &&
          new Set(w.days).size === 7 &&
          w.startTime + '-' + w.endTime === pair,
      ),
    )
  )
}

// Both Happy Hour versions list only positive estimates. Validate the
// complete shape before reporting no free period. Never price these rates.
function noFreeWindow(c: Contract) {
  const { bands, issues } = extract(c, 'import')
  const flat = c['pricingModel'] === 'SINGLE_RATE'
  if (
    c.tariffPeriod.length !== 1 ||
    issues.some((i) => !flat || i.reason !== missingUnit) ||
    !bands.every(
      (b) =>
        b.period === 'P1Y' &&
        b.startDate === '07-01' &&
        b.endDate === '06-30' &&
        b.rates.length === 1 &&
        b.rates[0]!.volume === undefined &&
        Number(b.rates[0]!.unitPrice) > 0,
    )
  )
    return null
  const complete = flat
    ? bands.length === 1 && !bands[0]!.windows
    : bands.length === 3 &&
      bands.some((b) => daily(b.windows, '15:00-00:59', '06:00-09:59')) &&
      bands.some((b) => daily(b.windows, '01:00-05:59')) &&
      bands.some((b) => daily(b.windows, '10:00-14:59'))
  return complete ? 'none' : null
}

function freeWindow(
  c: Contract,
  terms: Interpretation['unverifiedTerms'],
): AdjustedVersion['freeWindow'] {
  const period = c.tariffPeriod[0]!
  const { bands, issues } = extract(c, 'import')
  const midday = bands.find((b) => daily(b.windows, '11:00-14:59'))
  const outside = bands.find((b) => daily(b.windows, '00:00-10:59', '15:00-23:59'))
  if (
    c['timeZone'] !== 'LOCAL' ||
    c.tariffPeriod.length !== 1 ||
    period['startDate'] !== '07-01' ||
    period['endDate'] !== '06-30' ||
    period['demandCharges'] !== undefined ||
    issues.length ||
    bands.length !== 2 ||
    !midday ||
    !outside ||
    midday.period !== 'P1D' ||
    outside.period !== 'P1D' ||
    midday.rates.length !== 2 ||
    outside.rates.length !== 1 ||
    !zero(midday.rates[0]!.unitPrice) ||
    midday.rates[1]!.volume !== undefined ||
    outside.rates[0]!.volume !== undefined ||
    Number(midday.rates[1]!.unitPrice) <= 0 ||
    Number(outside.rates[0]!.unitPrice) <= 0
  )
    return null
  // A wording hint remains an example condition. Neither limit implies the other.
  const caps = terms.filter((t) => t.kind === 'hourly-cap')
  return {
    from: '11:00',
    until: '15:00',
    hourlyKWh:
      caps.length === 1 &&
      caps[0]!.path === '/electricityContract/variation' &&
      caps[0]!.kWhPerHour === '8'
        ? 8
        : null,
    totalKWh: midday.rates[0]!.volume === 32 ? 32 : null,
  }
}

// Retain a missing price separately from the identity of its block. A
// missing second price need not prevent a sale wholly in the first block.
const timed = z.array(
  z.object({
    payerType: z.literal('RETAILER'),
    scheme: z.literal('OTHER'),
    startDate: z.never().optional(),
    endDate: z.never().optional(),
    tariffUType: z.literal('timeVaryingTariffs'),
    singleTariff: z.never().optional(),
    timeVaryingTariffs: z.tuple([
      z.object({
        period: z.literal('P1D'),
        timeVariations: windows,
        rates: z.tuple([
          z.object({
            measureUnit: z.literal('KWH'),
            volume: z.literal(15).optional(),
            unitPrice: price.nullable().catch(null).optional(),
          }),
        ]),
      }),
    ]),
  }),
)

function timedRetailer(c: Contract, published: boolean, order: EveningOrder): Retailer {
  const result: Retailer = { basis: 'timed', outsideAUDPerKWh: null, evening: null }
  if (!published || c['timeZone'] !== 'LOCAL') return result
  const parsed = timed.safeParse(c['solarFeedInTariff']).data
  if (!parsed) return result
  const blocks = parsed.map((s) => s.timeVaryingTariffs[0])
  const outside = blocks.filter((b) => daily(b.timeVariations, '21:30-17:29'))
  const peak = blocks.filter((b) => daily(b.timeVariations, '17:30-21:29'))
  if (outside.length + peak.length !== blocks.length) return result
  const off = outside[0]?.rates[0]
  if (outside.length === 1 && off?.volume === undefined && off?.unitPrice && zero(off.unitPrice))
    result.outsideAUDPerKWh = off.unitPrice
  const first = peak.find((b) => b.rates[0].volume === 15)
  const tail = peak.find((b) => b.rates[0].volume === undefined)
  if (peak.length === 2 && first && tail)
    result.evening = {
      from: '17:30',
      until: '21:30',
      firstKWh: 15,
      firstAUDPerKWh: first.rates[0].unitPrice ?? null,
      tailAUDPerKWh: tail.rates[0].unitPrice ?? null,
      dailyOrder: order,
    }
  return result
}

export function adjustedTerms(
  d: Detail,
  family: AdjustedVersion['family'],
  order: EveningOrder,
): AdjustedTerms {
  const c = d.electricityContract
  const usage = c['pricingModel']
  const types = z
    .array(z.object({ type: z.string() }))
    .parse(c['eligibility'])
    .map((e) => e.type)
  if (
    d.brand !== 'flow-power' ||
    (usage !== 'TIME_OF_USE' && !(family === 'happy-hour' && usage === 'SINGLE_RATE')) ||
    !['EXISTING_SOLAR', 'EXISTING_BATTERY', 'EXISTING_SMART_METER'].every((type) =>
      types.includes(type),
    )
  )
    throw Error('Unreviewed adjusted product or equipment')
  const i = interpret(d)
  return {
    family,
    usage,
    controlledLoad: false,
    fairUseExampleKWh: null,
    purchases: null,
    government: [],
    requires: ['solar', 'battery', 'smart-meter'],
    importBasis: i.imports.basis === 'adjusted' ? 'adjusted' : 'unresolved',
    freeWindow: family === 'flow-4free' ? freeWindow(c, i.unverifiedTerms) : noFreeWindow(c),
    retailer: timedRetailer(c, i.exports.basis === 'published', order),
  }
}
