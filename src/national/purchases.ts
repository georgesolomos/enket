import type { Period, Schedule } from './schedule.ts'
import type { Recurring } from './terms.ts'

type Terms = Pick<Recurring, 'imports' | 'directAUDPerKWh' | 'directAllDay' | 'sale' | 'schedule'>
function daily(from: string, until: string, price: string | null): Period {
  return { from, until, days: 'daily', price }
}
/** Expand only the observed hours in a partial review. A gap cannot
 * establish a default or a new refill opportunity. */
export function pricesFor(r: Terms): Schedule {
  if (r.schedule) return r.schedule
  const buy: Period[] = []
  const i = r.imports
  if (i) {
    const w = i.window
    const midday = daily(w?.from ?? '11:00', '15:00', i.midday)
    if (w)
      midday.allowance =
        w.dailyKWh === null ? null : { firstKWh: w.dailyKWh, excess: w.excessAUDPerKWh }
    if (w?.from === '12:00') buy.push(daily('11:00', '12:00', i.shoulder))
    buy.push(daily('00:00', '06:00', i.night), midday, daily('16:00', '20:00', i.peak))
  }
  const schedule: Schedule = {
    clock: 'LOCAL',
    buy: { default: null, periods: buy },
    sell: r.directAllDay
      ? { default: r.directAUDPerKWh, periods: [] }
      : { default: null, periods: [daily('08:00', '16:00', r.directAUDPerKWh)] },
  }
  if (r.sale) {
    const { from, until, first, firstKWh, tail } = r.sale
    schedule.stored = {
      default: null,
      periods: [{ ...daily(from, until, first), allowance: { firstKWh, excess: tail } }],
    }
  }
  return schedule
}
