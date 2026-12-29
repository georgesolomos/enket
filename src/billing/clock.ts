import type { Window } from '../model.ts'

export const minuteMs = 60_000
/** Format whole minutes since the Unix epoch as a UTC instant. */
export const iso = (minute: number) => new Date(minute * minuteMs).toISOString()

export const weekdays = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const
/** Convert validated HH:mm to wall minutes. Preserve 24:00 as the end of the day. */
export const minuteOfDay = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3))

/** Derive MM-DD and weekday (Monday = 1) independently of the host time zone. */
export function civilDay(date: string) {
  const weekday = new Date(date + 'T00:00:00Z').getUTCDay() || 7
  return { monthDay: date.slice(5), day: weekday as Window['days'][number] }
}

// Start from real instants so a skipped local time never becomes a billable minute.
function offsetReader(clock: 'AEST' | 'LOCAL', zone: string) {
  if (clock === 'AEST') return () => 600
  const format = new Intl.DateTimeFormat('en-AU', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hourCycle: 'h23',
    hour: '2-digit',
    minute: '2-digit',
  })
  return (minute: number) => {
    const parts = Object.fromEntries(
      format.formatToParts(minute * minuteMs).map((p) => [p.type, Number(p.value)]),
    )
    return (
      Date.UTC(
        parts['year']!,
        parts['month']! - 1,
        parts['day']!,
        parts['hour']!,
        parts['minute']!,
      ) /
        minuteMs -
      minute
    )
  }
}

/**
 * Split the half-open range of Unix minutes at contract midnights and offset changes. Each
 * span has a constant offset. Its midnight is the origin for that offset, so both
 * occurrences of a repeated minute map to distinct instants.
 */
export function* clockSpans(start: number, end: number, clock: 'AEST' | 'LOCAL', zone: string) {
  const offsetAt = offsetReader(clock, zone)
  let cursor = start
  while (cursor < end) {
    const offset = offsetAt(cursor)
    const local = cursor + offset
    const startMinute = ((local % 1440) + 1440) % 1440
    let stop = Math.min(end, cursor + 1440 - startMinute)
    // Australian clocks change at most once per day, so the endpoint offsets
    // tell us whether to search this span for a transition.
    if (offsetAt(stop - 1) !== offset) {
      let lo = cursor
      while (stop - lo > 1) {
        const mid = Math.floor((lo + stop) / 2)
        if (offsetAt(mid) === offset) lo = mid
        else stop = mid
      }
    }
    // Midnight can be skipped or repeated. Only a change of date resets a day.
    const day = Math.floor(local / 1440)
    yield {
      startsDay: Math.floor((cursor - 1 + offsetAt(cursor - 1)) / 1440) !== day,
      endsDay: Math.floor((stop + offsetAt(stop)) / 1440) !== day,
      date: iso(local).slice(0, 10),
      previousDate: iso(local - 1440).slice(0, 10),
      offset,
      startMinute,
      endMinute: startMinute + stop - cursor,
      midnight: cursor - startMinute,
    }
    cursor = stop
  }
}
