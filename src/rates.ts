import type { Rate, Window } from './model.ts'

type CalendarDay = { monthDay: string; day: Window['days'][number] }

export function inSeason({ from, through }: Pick<Window, 'from' | 'through'>, monthDay: string) {
  return from <= through
    ? from <= monthDay && monthDay <= through
    : from <= monthDay || monthDay <= through
}

export function appliesOn(w: Window, date: CalendarDay) {
  return inSeason(w, date.monthDay) && w.days.includes(date.day)
}

// Input has already been validated and split at midnight in the contract clock.
export function rateAt<T extends Rate>(rates: readonly T[], at: CalendarDay & { minute: number }) {
  return rateAtMinute(
    rates.filter((r) => appliesOn(r.window, at)),
    at.minute,
  )
}

// The schedule compiler has already resolved weekdays and seasons, including
// any portion carried over from an overnight window on the preceding date.
export function rateAtMinute<T extends Rate>(daily: readonly T[], minute: number) {
  const matches = daily.filter(({ window: w }) => w.startMinute <= minute && minute < w.endMinute)
  if (matches.length === 0) return { status: 'missing' } as const
  if (matches.length > 1) return { status: 'ambiguous' } as const
  return { status: 'priced', rate: matches[0]! } as const
}
