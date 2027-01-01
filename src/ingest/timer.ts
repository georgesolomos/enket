import { z } from 'zod'
import { extract, windows, type Band } from '../interpret/bands.ts'
import type { Observation } from './credits.ts'
import { daily, singleRate } from './windows.ts'

const meter = z.object({ type: z.literal('EXISTING_SMART_METER') })
const smartMeter = z.tuple([meter])
const businessMeter = z.tuple([
  meter,
  z.object({
    type: z.literal('OTHER'),
    information: z.literal('SOHO'),
    description: z.string().regex(/only available to home business customers/i),
  }),
])
const separate = z
  .array(
    z.object({
      rateBlockUType: z.literal('timeOfUseRates'),
      startDate: z.never().optional(),
      endDate: z.never().optional(),
      singleRate: z.never().optional(),
      timeOfUseRates: z.tuple([z.object({ timeOfUse: windows })]),
    }),
  )
  .length(3)

// The reviewed seasonal ENGIE example in audit/sapn/charging.md.
// These AUD/kWh neighbours identify the listed AEST schedule, including
// its inclusive last minutes. They cannot resolve the free-hours conflict.
const listedRates = { peak: '0.5349', overnight: '0.3197', shoulder: '0.1787' }
const seasons = [
  {
    start: '10-01',
    zero: '11:00-14:59',
    until: '15:00',
    peak: ['06:00-08:59', '16:00-22:59'],
    overnight: '23:00-05:59',
    shoulder: ['09:00-10:59', '15:00-15:59'],
  },
  {
    start: '05-01',
    zero: '12:00-15:59',
    until: '16:00',
    peak: ['07:00-09:59', '17:00-23:59'],
    overnight: '00:00-06:59',
    shoulder: ['10:00-11:59', '16:00-16:59'],
  },
] as const

// Check the neighbours as well as the inclusive EME end. Neither overnight
// band resolves how ENGIE bills the change of season.
function listedWindow(bands: Band[], season: (typeof seasons)[number]) {
  const group = bands.filter((b) => b.startDate === season.start)
  const tier = group.find((b) => daily(b.windows, season.zero))
  if (
    !tier ||
    group.length !== 4 ||
    group.some((b) => b.endDate !== tier.endDate || b.period !== 'P1D') ||
    tier.rates.length !== 2 ||
    tier.rates[1]!.volume !== undefined ||
    singleRate(group, ...season.peak) !== listedRates.peak ||
    singleRate(group, season.overnight) !== listedRates.overnight ||
    singleRate(group, ...season.shoulder) !== listedRates.shoulder
  )
    throw Error('Unreviewed seasonal schedule')
  return {
    season: { from: tier.startDate, through: tier.endDate },
    from: tier.windows![0]!.startTime,
    until: season.until,
    period: tier.period,
    listedBlockKWh: tier.rates[0]!.volume,
    firstAUDPerKWh: tier.rates[0]!.unitPrice,
    excessAUDPerKWh: tier.rates[1]!.unitPrice,
  }
}

/**
 * Keep the seasonal AEST timer and meter restrictions tied to the reviewed hours conflict.
 * The timer supports a hardware comparison while the free allowance stays unresolved.
 */
export function timerTerms(
  { detail, sha256 }: Observation,
  controlledLoad: boolean,
  review: string | undefined,
) {
  // The review covers the complete wording, including the meter condition,
  // AEST terms and both descriptions. It grants no free charging.
  if (review !== sha256) throw Error('Unreviewed seasonal hours conflict')
  const c = detail.electricityContract
  const homeBusinessOnly = businessMeter.safeParse(c['eligibility']).success
  const { bands, issues } = extract(c, 'import')
  const supportedMeter = homeBusinessOnly || smartMeter.safeParse(c['eligibility']).success
  const twoSeasons = c.tariffPeriod.length === 2 && bands.length === 8
  const mixedSchedule = c.tariffPeriod.some(
    (period) =>
      period['timeZone'] !== undefined ||
      period['singleRate'] !== undefined ||
      period['demandCharges'] !== undefined,
  )
  if (
    !supportedMeter ||
    c['incentives'] !== undefined ||
    !twoSeasons ||
    issues.length ||
    mixedSchedule
  )
    throw Error('Unreviewed seasonal requirements or tariff')
  return {
    ...(homeBusinessOnly && { homeBusinessOnly }),
    offerType: detail['type'],
    listedClock: c['timeZone'],
    meterTypes: c['meterTypes'],
    timedControlledLoadBlocks: controlledLoad ? separate.parse(c['controlledLoad']).length : 0,
    listedWindows: seasons.map((season) => listedWindow(bands, season)),
  }
}
