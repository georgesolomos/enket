import { z } from 'zod'
import { dailyEndpoint, type DailyVersion } from '../home/catalogue.ts'
import { dailyCircuitTypes } from '../home/daily.ts'
import { zero } from '../interpret/bands.ts'
import { interpret } from '../interpret/rules.ts'
import type { Observation } from './credits.ts'
import { canonical, hash } from './store.ts'
import { daily, singleRate } from './windows.ts'

// Only Lumo has a separate incentive among the standing examples. Do not
// extrapolate dated wording or a changed load restriction to both days.
const primaryLoad = z.tuple([
  z.object({
    description: z
      .string()
      .regex(/\b24\s*kwh\b/i)
      .regex(/per day|\/day|daily/i)
      .regex(/\b12pm-3pm\b/i)
      .regex(/primary load/i)
      .regex(/reasonable use/i),
    startDate: z.never().optional(),
    endDate: z.never().optional(),
  }),
])
const disputedHours = z.tuple([
  z.object({
    description: z
      .string()
      .regex(/\b24\s*kwh\b/i)
      .regex(/\b11am-2pm\b/i),
    startDate: z.never().optional(),
    endDate: z.never().optional(),
  }),
])
const smartMeter = z.tuple([z.object({ type: z.literal('EXISTING_SMART_METER') })])

export function dailyTerms(
  { detail: d, scope }: Observation,
  controlledLoad: boolean,
  incentiveSha256?: string,
) {
  const endpoint = dailyEndpoint.parse(d.brand)
  const offerType = z.enum(['STANDING', 'MARKET']).parse(d['type'])
  const c = d.electricityContract
  const i = interpret(d)
  const { bands, basis, issues } = i.imports
  const period = c.tariffPeriod[0]!
  const requiresMeter = endpoint === 'alinta' || endpoint === 'covau' || endpoint === 'powershop'
  const [first, tail, extra] = bands.find((b) => daily(b.windows, '12:00-14:59'))?.rates ?? []
  const shoulder = singleRate(bands, '10:00-11:59', '15:00-15:59')
  if (
    (requiresMeter
      ? !smartMeter.safeParse(c['eligibility']).success
      : c['eligibility'] !== undefined) ||
    i.vpp.participation !== 'not-indicated' ||
    (i.clock !== 'LOCAL' && i.clock !== 'AEST') ||
    c.tariffPeriod.length !== 1 ||
    period['timeZone'] !== undefined ||
    period['singleRate'] !== undefined ||
    period['demandCharges'] !== undefined ||
    basis !== 'published' ||
    issues.length ||
    bands.length !== 4 ||
    bands.some((b) => b.period !== 'P1D') ||
    ![
      shoulder,
      singleRate(bands, '00:00-05:59'),
      singleRate(bands, '06:00-09:59', '16:00-23:59'),
    ].every((p) => Number(p) > 0) ||
    !first ||
    !zero(first.unitPrice) ||
    extra ||
    (tail && (tail.volume !== undefined || tail.unitPrice !== shoulder))
  )
    throw Error('Unreviewed daily requirements or schedule')

  // Bind the complete array to the reviewed revision and area. A market
  // review identifies a contradiction only. Neither set of hours wins.
  const incentives = c['incentives']
  const reviewed =
    incentives !== undefined && hash(canonical([scope, incentives])) === incentiveSha256
  const hoursHold: DailyVersion['freeWindow']['hoursHold'] =
    offerType === 'STANDING'
      ? null
      : reviewed && disputedHours.safeParse(incentives).success
        ? { reason: 'conflicting-hours', incentiveFrom: '11:00', incentiveUntil: '14:00' }
        : { reason: 'unverified-hours' }
  const supported =
    endpoint === 'lumo'
      ? primaryLoad.safeParse(incentives).success && reviewed
      : incentives === undefined
  const listedDailyKWh = first.volume === 24 ? 24 : null
  const freeWindow: DailyVersion['freeWindow'] = {
    circuit: 'general',
    clock: i.clock,
    season: {
      from: z.string().parse(period['startDate']),
      through: z.string().parse(period['endDate']),
    },
    days: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
    hoursHold,
    from: '12:00',
    until: '15:00',
    period: 'P1D',
    firstAUDPerKWh: first.unitPrice,
    listedDailyKWh,
    excessAUDPerKWh: tail?.unitPrice ?? null,
    assumption:
      listedDailyKWh && tail && i.freeImport[0]?.status === 'listed' && supported && !hoursHold
        ? 'shared-daily-house-first'
        : null,
  }
  // Check the private discriminators before projecting just the count.
  // Unselected revisions can be inspected but fail catalogue validation.
  const expected = dailyCircuitTypes(scope)
  const circuits = z
    .array(z.object({ rateBlockUType: z.enum(['singleRate', 'timeOfUseRates']) }))
    .default([])
    .refine(
      (blocks) =>
        !expected ||
        (blocks.length === expected.length &&
          blocks.every((b, i) => b.rateBlockUType === expected[i])),
    )
    .parse(c['controlledLoad'])
  return {
    family: 'daily-24kWh' as const,
    endpoint,
    offerType,
    controlledLoad,
    controlledLoadBlocks: circuits.length,
    meterTypes: z.array(z.string()).parse(c['meterTypes']),
    freeWindow,
  }
}
