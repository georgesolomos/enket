import { civilDay } from '../billing/clock.ts'
import { timingFor } from '../opportunities/window.ts'
import { inSeason } from '../rates.ts'
import type { DatedVersion } from './catalogue.ts'
import { dailyRevisions } from './daily.ts'
import type { HomeRequest } from './day.ts'
import { juneCharging } from './midday.ts'

const weekdays = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const
const minute = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))

function juneExample(v: DatedVersion, input: HomeRequest, date: string, middayKW?: number) {
  const w = v.freeWindow
  const { monthDay, day } = civilDay(date)
  const timing = timingFor(date, w.clock, 'Australia/Adelaide', {
    startMinute: minute(w.from),
    endMinute: minute(w.until),
  })
  if (
    !timing ||
    Date.parse(timing.dayStart) < Date.parse(v.effectiveFrom) ||
    (v.effectiveTo && Date.parse(timing.nextDayStart) > Date.parse(v.effectiveTo))
  )
    return { date, status: 'held' as const, reason: 'revision' }
  if (!inSeason(w.season, monthDay) || !w.days.some((d) => d === weekdays[day - 1]))
    return { date, status: 'inapplicable' as const, reason: 'no-window' }

  const { conditional, ...limits } = juneCharging(
    input,
    {
      from: timing.localStart.slice(11),
      until: timing.localEnd.slice(11),
      assumedDailyKWh: w.assumption ? w.listedDailyKWh : null,
    },
    middayKW,
  )
  if (!conditional) return { date, ...limits, status: 'held' as const, reason: 'shared-daily-tier' }
  return {
    date,
    ...limits,
    status: 'indicative' as const,
    assumption: w.assumption,
    ...conditional,
  }
}

export function datedResult(facts: DatedVersion, input: HomeRequest) {
  const requirements =
    facts.family === 'radian'
      ? ['type-4-meter', 'network-tariff']
      : dailyRevisions[facts.endpoint].checks
  const checks = [...requirements, 'fees', 'shared-free-window', 'grid-charging']
  if (facts.controlledLoad) checks.push('controlled-load')
  const held = () => ({ status: 'held' as const, reasons: ['dated-window-only'] })
  return {
    facts,
    checks,
    eligibility: 'needs-confirmation',
    exclusions: [],
    gridPermission: 'unknown',
    storedExportPermission: 'unknown',
    datedExamples: {
      monday: juneExample(facts, input, '2027-06-14'),
      saturday: juneExample(facts, input, '2027-06-12'),
      lightSaturday: juneExample(facts, input, '2027-06-12', 1),
    },
    summer: { netAUD: held() },
    winter: { netAUD: held() },
    annualAUD: held(),
  }
}
