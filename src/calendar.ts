import { minuteOfDay } from './billing/clock.ts'
import { timingFor } from './opportunities/window.ts'

/** Site calendar date at a Unix instant in ms. */
export function decisionDate(at: number, siteZone: string) {
  const parts = new Intl.DateTimeFormat('en-AU', {
    timeZone: siteZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(at)
  return ['year', 'month', 'day'].map((k) => parts.find((p) => p.type === k)!.value).join('-')
}

/**
 * Convert the contract timer to site time. Return null unless the full
 * contract day lies within this revision, including on daylight saving dates.
 * Each local HH:mm belongs to the supplied date unless its own ISO date
 * is returned. A midnight end therefore retains the following day.
 */
export function localWindow(
  revision: { effectiveFrom: string; effectiveTo: string | null },
  date: string,
  window: { clock: 'LOCAL' | 'AEST'; from: string; until: string },
  siteZone: string,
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
  const fromDate = timing.localStart.slice(0, 10)
  const untilDate = timing.localEnd.slice(0, 10)
  return {
    from: timing.localStart.slice(11),
    until: timing.localEnd.slice(11),
    ...(fromDate !== date && { fromDate }),
    ...(untilDate !== date && { untilDate }),
  }
}
