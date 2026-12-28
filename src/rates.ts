import type { Rate, Window } from './model.ts'

type CalendarDay = { monthDay: string; day: Window['days'][number] }

/** Test inclusive MM-DD bounds, allowing a recurring season to span New Year. */
export function inSeason({ from, through }: Pick<Window, 'from' | 'through'>, monthDay: string) {
  return from <= through
    ? from <= monthDay && monthDay <= through
    : from <= monthDay || monthDay <= through
}

/** Require both a matching season and a matching weekday on the contract calendar. */
export function appliesOn(w: Window, date: CalendarDay) {
  return inSeason(w, date.monthDay) && w.days.includes(date.day)
}

/**
 * Look up a rate on the contract clock after validating and splitting overnight windows. A
 * gap or overlap leaves the price unresolved.
 */
export function rateAt<T extends Rate>(rates: readonly T[], at: CalendarDay & { minute: number }) {
  return rateAtMinute(
    rates.filter((r) => appliesOn(r.window, at)),
    at.minute,
  )
}

/**
 * Use half-open minute ranges after the caller has resolved weekdays, seasons and
 * overnight carry. Report overlapping matches as ambiguous even when their prices agree.
 */
export function rateAtMinute<T extends Rate>(daily: readonly T[], minute: number) {
  const matches = daily.filter(({ window: w }) => w.startMinute <= minute && minute < w.endMinute)
  if (matches.length === 0) return { status: 'missing' } as const
  if (matches.length > 1) return { status: 'ambiguous' } as const
  return { status: 'priced', rate: matches[0]! } as const
}
