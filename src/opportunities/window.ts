import { z } from 'zod'
import {
  civilDay,
  clockSpans,
  iso,
  minuteMs,
  minuteOfDay,
  minutesPerDay,
  weekdays,
} from '../billing/clock.ts'
import { inSeason } from '../rates.ts'
import type { Band } from '../interpret/bands.ts'

type Clock = 'AEST' | 'LOCAL'
const valid = z.iso.date()

function coversDate(band: Band, date: string, monthDay: string, exporting: boolean) {
  const { startDate: from, endDate: through } = band
  if (!from || !through) return exporting && from === undefined && through === undefined
  if (valid.safeParse('2000-' + from).success && valid.safeParse('2000-' + through).success)
    return inSeason({ from, through }, monthDay)
  // Absolute feed-in dates expire. Never expand them into a repeating season.
  return (
    exporting &&
    valid.safeParse(from).success &&
    valid.safeParse(through).success &&
    from <= date &&
    date <= through
  )
}

/**
 * Resolve one contiguous opportunity on the contract date. Convert the
 * source end-minute convention to a half-open range before testing duration.
 */
export function onDate(
  band: Band,
  date: string,
  end: 'inclusive' | 'exclusive',
  exporting: boolean,
) {
  const { day, monthDay } = civilDay(date)
  if (!coversDate(band, date, monthDay, exporting)) return null
  const { windows } = band
  if (windows?.length !== 1) return null
  const w = windows[0]!
  if (!w.days.includes(weekdays[day - 1]!)) return null
  const startMinute = minuteOfDay(w.startTime)
  const endMinute = minuteOfDay(w.endTime) + (end === 'inclusive' ? 1 : 0)
  return startMinute < endMinute && endMinute <= minutesPerDay ? { startMinute, endMinute } : null
}

function localTime(at: number, zone: string) {
  const [span] = clockSpans(at, at + 1, 'LOCAL', zone)
  return iso(at + span!.offset).slice(0, 16)
}

/**
 * Intersect real instants with contract minutes, including both occurrences
 * of a repeated hour. Return null for a missing or disjoint interval.
 */
export function timingFor(
  date: string,
  clock: Clock,
  zone: string,
  window: { startMinute: number; endMinute: number },
) {
  const utc = Date.parse(date + 'T00:00:00Z') / minuteMs
  // Include a UTC day on either side so local midnight and offset
  // changes are inside the search even when the two dates differ.
  const from = utc - minutesPerDay
  const until = utc + 2 * minutesPerDay
  const spans = [...clockSpans(from, until, clock, zone)].filter((span) => span.date === date)
  const parts = spans
    .map((s) => ({
      start: s.midnight + Math.max(s.startMinute, window.startMinute),
      end: s.midnight + Math.min(s.endMinute, window.endMinute),
    }))
    .filter((p) => p.end > p.start)
  if (!parts.length || parts.some((p, i) => i > 0 && parts[i - 1]!.end !== p.start)) return null
  const start = parts[0]!.start
  const end = parts.at(-1)!.end
  return {
    start: iso(start),
    end: iso(end),
    minutes: end - start,
    localStart: localTime(start, zone),
    localEnd: localTime(end, zone),
    dayStart: iso(spans[0]!.midnight + spans[0]!.startMinute),
    nextDayStart: iso(spans.at(-1)!.midnight + spans.at(-1)!.endMinute),
  }
}

/**
 * Allocate whole Wh at the hardware ceiling. Household use or existing PV
 * has priority over the battery. This example does not price either tier.
 */
export function splitDaily(dailyWh: number, existingWh: number, batteryWh: number) {
  const firstExisting = Math.min(dailyWh, existingWh)
  const firstBattery = Math.min(dailyWh - firstExisting, batteryWh)
  return {
    dailyWh,
    first: { existingWh: firstExisting, batteryWh: firstBattery },
    tail: { existingWh: existingWh - firstExisting, batteryWh: batteryWh - firstBattery },
    unusedWh: dailyWh - firstExisting - firstBattery,
  }
}
