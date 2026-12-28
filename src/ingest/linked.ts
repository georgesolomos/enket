import { z } from 'zod'
import { interpret } from '../interpret/rules.ts'
import type { Observation } from './credits.ts'
import { daily, noonSchedule, singleRate, timed } from './windows.ts'

const days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
const circuits = z
  .array(
    z.object({
      rateBlockUType: z.enum(['singleRate', 'timeOfUseRates']),
      startDate: z.never().optional(),
      endDate: z.never().optional(),
    }),
  )
  .default([])
  .refine((rows) =>
    rows.every((r) => r.rateBlockUType === (rows.length === 3 ? 'timeOfUseRates' : 'singleRate')),
  )
const datedFeed = z.array(
  timed('P1Y', 'any').element.extend({
    startDate: z.literal('2026-10-01'),
    endDate: z.literal('9999-12-31'),
  }),
)
const blockNames = z.array(z.object({ displayName: z.string() }))

type Contract = Observation['detail']['electricityContract']
type Interpretation = ReturnType<typeof interpret>

function linkedImports(contract: Contract, interpretation: Interpretation, agl: boolean) {
  const { bands, issues } = interpretation.imports
  const [period] = contract.tariffPeriod
  if (
    interpretation.clock !== 'LOCAL' ||
    interpretation.vpp.participation !== 'not-indicated' ||
    interpretation.imports.basis !== 'published' ||
    issues.length ||
    bands.length !== 4 ||
    contract.tariffPeriod.length !== 1 ||
    !period ||
    period['timeZone'] !== undefined ||
    period['singleRate'] !== undefined ||
    period['demandCharges'] !== undefined ||
    bands.some(
      (b) => b.period !== (agl ? 'P1D' : 'P1Y') || b.startDate !== '07-01' || b.endDate !== '06-30',
    ) ||
    (agl
      ? contract['eligibility'] !== undefined
      : !z
          .array(z.object({ type: z.literal('OTHER') }))
          .length(3)
          .safeParse(contract['eligibility']).success)
  )
    throw Error('Unreviewed linked access or imports')

  return { bands, period }
}

function linkedExports(contract: Contract, interpretation: Interpretation, agl: boolean) {
  const entries = (agl ? datedFeed : timed('P1Y', 'any'))
    .length(2)
    .parse(contract['solarFeedInTariff'])
  const blocks = entries.map((e) => e.timeVaryingTariffs[0])
  const peak = blocks.find((b) => daily(b.timeVariations, agl ? '17:00-20:59' : '18:00-20:59'))
  const outside = blocks.find((b) => daily(b.timeVariations, agl ? '21:00-16:59' : '21:00-17:59'))
  if (
    !peak ||
    !outside ||
    blocks.some((b) => b.rates[0].volume !== undefined) ||
    interpretation.exports.basis !== 'published'
  )
    throw Error('Unreviewed linked export schedule')
  return { peak, outside }
}

function originAllowance(
  period: Contract['tariffPeriod'][number],
  bands: Interpretation['imports']['bands'],
  terms: unknown,
) {
  const labels = blockNames.parse(period['timeOfUseRates'])
  const overnight = labels.findIndex((b) => b.displayName === 'Overnight')
  const free = bands.find((b) => daily(b.windows, '11:00-14:59'))
  if (
    !free ||
    free.rates.length !== 1 ||
    free.rates[0]!.volume !== undefined ||
    !singleRate(bands, '16:00-21:59', '06:00-08:59') ||
    !singleRate(bands, '09:00-10:59', '15:00-15:59') ||
    labels.filter((b) => b.displayName === 'Overnight').length !== 1 ||
    !z
      .string()
      .regex(/28\s*kwh/i)
      .regex(/11am-3pm/i)
      .safeParse(terms).success
  )
    throw Error('Unreviewed Battery Charge allowance')
  return { free, overnight }
}

/** Bind the refill and both sale windows to one reviewed market revision. */
export function linkedTerms({ detail, sha256 }: Observation, review: string | undefined) {
  // One full-detail review per exact market revision. It covers eligibility,
  // the incentive or contract wording and any dispute in the feed-in terms.
  if (review !== sha256) throw Error('Unreviewed linked market terms')
  const contract = detail.electricityContract
  const agl = detail.brand === 'agl'
  const interpretation = interpret(detail)
  const { bands, period } = linkedImports(contract, interpretation, agl)
  const { peak, outside } = linkedExports(contract, interpretation, agl)
  const common = {
    offerType: detail['type'],
    meterTypes: contract['meterTypes'],
    controlledLoadBlocks: circuits.parse(contract['controlledLoad']).length,
  }
  const window = { clock: interpretation.clock, days, until: '15:00' }
  const feed = {
    basis: 'timed',
    clock: interpretation.clock,
    days,
    period: peak.period,
    until: '21:00',
    audPerKWh: peak.rates[0].unitPrice ?? null,
  }
  if (agl) {
    const schedule = noonSchedule(contract, bands)
    if (
      !schedule ||
      !schedule.tail ||
      !schedule.shoulderPrice ||
      !z
        .tuple([
          z.object({
            description: z
              .string()
              .regex(/24\s*kwhs?\/day/i)
              .regex(/12pm-3pm every day/i),
          }),
        ])
        .safeParse(contract['incentives']).success
    )
      throw Error('Unreviewed Three for Free allowance')
    return {
      ...common,
      inverterOrExportLimitKVAPerPhase: 10,
      freeWindow: {
        ...window,
        from: '12:00',
        period: 'P1D',
        firstAUDPerKWh: schedule.first.unitPrice,
        listedBlockKWh: schedule.first.volume,
        excessAUDPerKWh: schedule.tail.unitPrice,
        hoursHold:
          detail.planId === 'AGL1175228MRE2@EME'
            ? { reason: 'conflicting-hours', productFrom: '11:00', productUntil: '14:00' }
            : null,
      },
      retailer: {
        ...feed,
        from: '17:00',
        applies: { from: '2026-10-01', through: '9999-12-31' },
        outsideAUDPerKWh: outside.rates[0].unitPrice ?? null,
      },
    }
  }

  const { free, overnight } = originAllowance(period, bands, contract['terms'])
  return {
    ...common,
    freeWindow: {
      ...window,
      from: '11:00',
      period: 'P1Y',
      firstAUDPerKWh: free.rates[0]!.unitPrice,
      listedBlockKWh: null,
      reviewedDailyKWh: 28,
      hoursHold: null,
      namedExcess: {
        band: 'Overnight',
        audPerKWh: singleRate(bands.slice(overnight, overnight + 1), '22:00-05:59'),
      },
    },
    retailer: {
      ...feed,
      from: '18:00',
      applies: 'revision',
      listedOutsideAUDPerKWh: outside.rates[0].unitPrice,
      describedOutsideAndExcessAUDPerKWh: '0.03',
      outsideAUDPerKWh: null,
      billingPeriodAverageKWhPerDay: 10,
    },
  }
}
