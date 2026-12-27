import { z } from 'zod'
import type { RadianVersion } from '../home/catalogue.ts'
import { zero, type Band } from '../interpret/bands.ts'
import { interpret } from '../interpret/rules.ts'
import type { Detail } from './source.ts'
import { singleRate } from './windows.ts'

function daytime(b: Band, days: string[]) {
  const w = b.windows?.[0]
  return (
    b.windows?.length === 1 &&
    w?.startTime === '10:00' &&
    w.endTime === '15:59' &&
    w.days.length === days.length &&
    w.days.every((d) => days.includes(d)) &&
    new Set(w.days).size === days.length
  )
}

// The structured tier alone cannot confirm that household use shares
// the daily limit. Keep the hardware question if that wording is absent.
function sharedDaily(value: unknown) {
  const incentives = z
    .array(
      z.object({
        description: z.string(),
        startDate: z.never().optional(),
        endDate: z.never().optional(),
      }),
    )
    .safeParse(value).data
  const claims = incentives?.filter((i) => /kwh\b/i.test(i.description))
  if (claims?.length !== 1) return false
  return /^Free general usage from 10am-4pm every Saturday and Sunday \(up to 15\s*kWh per day\)\.?$/i.test(
    claims[0]!.description,
  )
}

export function radianTerms(d: Detail, controlledLoad: boolean) {
  const c = d.electricityContract
  const i = interpret(d)
  const { bands, basis, issues } = i.imports
  const period = c.tariffPeriod[0]!
  const meterTypes = z.tuple([z.literal('Type 4')]).parse(c['meterTypes'])
  const weekday = bands.find((b) => daytime(b, ['MON', 'TUE', 'WED', 'THU', 'FRI']))?.rates
  const weekend = bands.find((b) => daytime(b, ['SAT', 'SUN']))
  const [first, tail, extra] = weekend?.rates ?? []
  if (
    c['eligibility'] !== undefined ||
    i.vpp.participation !== 'not-indicated' ||
    i.clock !== 'LOCAL' ||
    c.tariffPeriod.length !== 1 ||
    period['timeZone'] !== undefined ||
    period['singleRate'] !== undefined ||
    period['demandCharges'] !== undefined ||
    basis !== 'published' ||
    issues.length ||
    bands.length !== 4 ||
    bands.some((b) => b.period !== 'P1D' || b.startDate !== '08-01' || b.endDate !== '07-31') ||
    weekday?.length !== 1 ||
    weekday[0]!.volume !== undefined ||
    ![
      weekday[0]!.unitPrice,
      singleRate(bands, '17:00-20:59'),
      singleRate(bands, '00:00-09:59', '16:00-16:59', '21:00-23:59'),
    ].every((p) => Number(p) > 0) ||
    !first ||
    !zero(first.unitPrice) ||
    extra ||
    tail?.volume !== undefined
  )
    throw Error('Unreviewed Radian requirements or schedule')

  const listedDailyKWh = first.volume === 15 ? 15 : null
  const excessAUDPerKWh = tail?.unitPrice ?? null
  const freeWindow: RadianVersion['freeWindow'] = {
    circuit: 'general',
    clock: 'LOCAL',
    season: { from: '08-01', through: '07-31' },
    days: ['SAT', 'SUN'],
    from: '10:00',
    until: '16:00',
    period: 'P1D',
    firstAUDPerKWh: first.unitPrice,
    listedDailyKWh,
    excessAUDPerKWh,
    assumption:
      listedDailyKWh &&
      excessAUDPerKWh &&
      i.freeImport[0]?.status === 'listed' &&
      sharedDaily(c['incentives'])
        ? 'shared-daily-house-first'
        : null,
  }
  return {
    family: 'radian' as const,
    endpoint: 'radian' as const,
    controlledLoad,
    meterTypes,
    freeWindow,
  }
}
