import { z } from 'zod'
import { price, positivePrice, type RadianVersion } from '../home/catalogue.ts'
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

type Contract = Detail['electricityContract']

function validSchedule(contract: Contract, terms: ReturnType<typeof interpret>) {
  const { bands, basis, issues } = terms.imports
  const period = contract.tariffPeriod[0]!
  return (
    contract['eligibility'] === undefined &&
    terms.vpp.participation === 'not-indicated' &&
    terms.clock === 'LOCAL' &&
    contract.tariffPeriod.length === 1 &&
    period['timeZone'] === undefined &&
    period['singleRate'] === undefined &&
    period['demandCharges'] === undefined &&
    basis === 'published' &&
    issues.length === 0 &&
    bands.length === 4 &&
    bands.every(
      (band) => band.period === 'P1D' && band.startDate === '08-01' && band.endDate === '07-31',
    )
  )
}

function hasPaidBands(bands: Band[]) {
  const weekday = bands.find((b) => daytime(b, ['MON', 'TUE', 'WED', 'THU', 'FRI']))?.rates
  return (
    weekday?.length === 1 &&
    weekday[0]!.volume === undefined &&
    [
      weekday[0]!.unitPrice,
      singleRate(bands, '17:00-20:59'),
      singleRate(bands, '00:00-09:59', '16:00-16:59', '21:00-23:59'),
    ].every((price) => Number(price) > 0)
  )
}

function weekendRates(contract: Contract, terms: ReturnType<typeof interpret>) {
  const { bands } = terms.imports
  const weekend = bands.find((b) => daytime(b, ['SAT', 'SUN']))
  const [first, tail, extra] = weekend?.rates ?? []
  if (
    !validSchedule(contract, terms) ||
    !hasPaidBands(bands) ||
    !first ||
    !price.safeParse(first.unitPrice).success ||
    !zero(first.unitPrice) ||
    (tail && !positivePrice.safeParse(tail.unitPrice).success) ||
    extra ||
    tail?.volume !== undefined
  )
    throw Error('Unreviewed Radian requirements or schedule')

  return { first, tail }
}

/**
 * Match the weekend window and its surrounding paid bands. Retain the physical opportunity
 * if the wording cannot confirm that the house and battery share a daily tier.
 */
export function radianTerms(detail: Detail, controlledLoad: boolean) {
  const contract = detail.electricityContract
  const terms = interpret(detail)
  const meterTypes = z.tuple([z.literal('Type 4')]).parse(contract['meterTypes'])
  const { first, tail } = weekendRates(contract, terms)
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
      terms.freeImport[0]?.status === 'listed' &&
      sharedDaily(contract['incentives'])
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
