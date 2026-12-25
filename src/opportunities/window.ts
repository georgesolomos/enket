import { z } from 'zod'
import { civilDay, clockSpans, iso, minuteMs } from '../billing/clock.ts'
import { inSeason } from '../rates.ts'
import type { Band } from '../interpret/bands.ts'

type Clock = 'AEST' | 'LOCAL'
const weekdays = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const
const valid = z.iso.date()
const minute = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3))

// A single contiguous opportunity on one contract date. No expansion of
// expired absolute dates into annual seasons or joining disjoint windows.
export function onDate(
  band: Band,
  date: string,
  end: 'inclusive' | 'exclusive',
  exporting: boolean,
) {
  const { startDate: from, endDate: through, windows } = band
  const { day, monthDay } = civilDay(date)
  if (from && through) {
    if (valid.safeParse('2000-' + from).success && valid.safeParse('2000-' + through).success) {
      if (!inSeason({ from, through }, monthDay)) return null
    } else if (
      !exporting ||
      !valid.safeParse(from).success ||
      !valid.safeParse(through).success ||
      date < from ||
      date > through
    )
      return null
  } else if (!exporting || from !== undefined || through !== undefined) return null
  if (windows?.length !== 1) return null
  const w = windows[0]!
  if (!w.days.includes(weekdays[day - 1]!)) return null
  const startMinute = minute(w.startTime)
  const endMinute = minute(w.endTime) + (end === 'inclusive' ? 1 : 0)
  return startMinute < endMinute && endMinute <= 1440 ? { startMinute, endMinute } : null
}

function localTime(at: number, zone: string) {
  const [span] = clockSpans(at, at + 1, 'LOCAL', zone)
  return iso(at + span!.offset).slice(0, 16)
}

// Intersect real instants with civil minutes, including both occurrences
// of a repeated hour. A split interval needs a different hardware model.
export function timingFor(
  date: string,
  clock: Clock,
  zone: string,
  window: { startMinute: number; endMinute: number },
) {
  const utc = Date.parse(date + 'T00:00:00Z') / minuteMs
  const spans = [...clockSpans(utc - 1440, utc + 2880, clock, zone)].filter((s) => s.date === date)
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
    dayStart: iso(spans[0]!.midnight),
    nextDayStart: iso(spans.at(-1)!.midnight + 1440),
  }
}

// At the hardware ceiling, direct consumption or existing PV comes first.
// This is one independent day's volume experiment, never a money ledger.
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
