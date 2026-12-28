import type { Window } from '../model.ts'

export const minuteMs = 60_000
export const iso = (minute: number) => new Date(minute * minuteMs).toISOString()

export const weekdays = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const
export const minuteOfDay = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3))

export function civilDay(date: string) {
  const weekday = new Date(date + 'T00:00:00Z').getUTCDay() || 7
  return { monthDay: date.slice(5), day: weekday as Window['days'][number] }
}

// Work forward from real instants so a skipped wall time is never manufactured
// and both occurrences of a repeated minute remain independently priceable.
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

// Australian civil clocks have at most one offset change in a day. Locate
// the transition to minute precision without scanning a year minute by minute.
export function* clockSpans(start: number, end: number, clock: 'AEST' | 'LOCAL', zone: string) {
  const offsetAt = offsetReader(clock, zone)
  let cursor = start
  while (cursor < end) {
    const offset = offsetAt(cursor)
    const local = cursor + offset
    const startMinute = ((local % 1440) + 1440) % 1440
    let stop = Math.min(end, cursor + 1440 - startMinute)
    if (offsetAt(stop - 1) !== offset) {
      let lo = cursor
      while (stop - lo > 1) {
        const mid = Math.floor((lo + stop) / 2)
        if (offsetAt(mid) === offset) lo = mid
        else stop = mid
      }
    }
    yield {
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
