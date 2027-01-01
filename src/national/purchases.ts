import type { Period, Schedule } from './schedule.ts'
import type { Recurring } from './terms.ts'

type Terms = Pick<Recurring, 'imports' | 'directAUDPerKWh' | 'directAllDay' | 'sale' | 'schedule'>
function daily(from: string, until: string, price: string | null): Period {
  return { from, until, days: 'daily', price }
}
/** Expand only the observed hours in a partial review. A gap cannot
 * establish a default or a new refill opportunity. */
export function pricesFor(terms: Terms): Schedule {
  if (terms.schedule) return terms.schedule
  const buy: Period[] = []
  const imports = terms.imports
  if (imports) {
    const window = imports.window
    const midday = daily(window?.from ?? '11:00', '15:00', imports.midday)
    if (window)
      midday.allowance =
        window.dailyKWh === null
          ? null
          : { firstKWh: window.dailyKWh, excess: window.excessAUDPerKWh }
    if (window?.from === '12:00') buy.push(daily('11:00', '12:00', imports.shoulder))
    buy.push(daily('00:00', '06:00', imports.night), midday, daily('16:00', '20:00', imports.peak))
  }

  // Sampled direct exports cover 08:00–16:00 only. Outside this
  // observation an all-day credit needs explicit evidence.
  const schedule: Schedule = {
    clock: 'LOCAL',
    buy: { default: null, periods: buy },
    sell: terms.directAllDay
      ? { default: terms.directAUDPerKWh, periods: [] }
      : { default: null, periods: [daily('08:00', '16:00', terms.directAUDPerKWh)] },
  }
  if (terms.sale) {
    const { from, until, first, firstKWh, tail } = terms.sale
    schedule.stored = {
      default: null,
      periods: [{ ...daily(from, until, first), allowance: { firstKWh, excess: tail } }],
    }
  }
  return schedule
}
