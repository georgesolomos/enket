import { minuteOfDay } from '../billing/clock.ts'
import { timingFor } from '../opportunities/window.ts'
import type { DatedVersion } from './terms.ts'

export const zone = 'Australia/Adelaide'

/** Site calendar date at a Unix instant in ms. Adelaide by default. */
export function decisionDate(at: number, siteZone: string = zone) {
  const parts = new Intl.DateTimeFormat('en-AU', {
    timeZone: siteZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(at)
  return ['year', 'month', 'day'].map((k) => parts.find((p) => p.type === k)!.value).join('-')
}

/**
 * Convert the contract timer to site time (Adelaide by default). Return null unless the full
 * contract day lies within this revision, including on daylight saving dates.
 */
export function localWindow(
  revision: Pick<DatedVersion, 'effectiveFrom' | 'effectiveTo'>,
  date: string,
  window: { clock: 'LOCAL' | 'AEST'; from: string; until: string },
  siteZone: string = zone,
) {
  const timing = timingFor(date, window.clock, siteZone, {
    startMinute: minuteOfDay(window.from),
    endMinute: minuteOfDay(window.until),
  })
  if (
    !timing ||
    Date.parse(timing.dayStart) < Date.parse(revision.effectiveFrom) ||
    (revision.effectiveTo && Date.parse(timing.nextDayStart) > Date.parse(revision.effectiveTo))
  )
    return null
  return { from: timing.localStart.slice(11), until: timing.localEnd.slice(11) }
}
