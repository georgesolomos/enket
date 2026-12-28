import { minuteOfDay } from '../billing/clock.ts'
import { timingFor } from '../opportunities/window.ts'
import type { DatedVersion } from './catalogue.ts'

export const zone = 'Australia/Adelaide'

// Recurring examples check credit applicability on the local decision date.
export function decisionDate(at: number) {
  const parts = new Intl.DateTimeFormat('en-AU', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(at)
  return ['year', 'month', 'day'].map((k) => parts.find((p) => p.type === k)!.value).join('-')
}

// Dated actions need a whole contract day within the revision. Resolve
// its real instants before locating the timer on the household clock.
export function localWindow(
  v: Pick<DatedVersion, 'effectiveFrom' | 'effectiveTo'>,
  date: string,
  w: { clock: 'LOCAL' | 'AEST'; from: string; until: string },
) {
  const timing = timingFor(date, w.clock, zone, {
    startMinute: minuteOfDay(w.from),
    endMinute: minuteOfDay(w.until),
  })
  if (
    !timing ||
    Date.parse(timing.dayStart) < Date.parse(v.effectiveFrom) ||
    (v.effectiveTo && Date.parse(timing.nextDayStart) > Date.parse(v.effectiveTo))
  )
    return null
  return { from: timing.localStart.slice(11), until: timing.localEnd.slice(11) }
}
