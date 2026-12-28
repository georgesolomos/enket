import { inSeason } from '../rates.ts'
import { localWindow } from './calendar.ts'
import type { Settings } from './day.ts'
import { chargingDay } from './midday.ts'
import { solarSharerWindow } from './solar-sharer.ts'
import type { ausgrid } from './regional-reviews.ts'

type Review = Omit<(typeof ausgrid)[number], 'seasons'> & {
  seasons: readonly { from: string; through: string }[]
}

/**
 * Compare a reviewed local window with the portion reachable by a noon timer.
 * Hold incomplete days and ambiguous seasons. Use a constant 4.7 kW load to
 * isolate timing and solar effects. Neither timer establishes permission.
 */
export function regionalDay(review: Review, date: string, settings: Settings) {
  const active = review.seasons.filter((s) => inSeason(s, date.slice(5)))
  const hold = (reason: string) => ({ status: 'held' as const, date, reason })
  if (active.length !== 1) return hold('season')
  const { window, listedClock, distributor, zone } = review
  const regulated = solarSharerWindow({ distributor, retailerDailyKWh: window.volume }, date)
  if (!regulated || regulated.from !== window.from || regulated.until !== window.until)
    return hold('unreviewed-window')
  const local = localWindow(review, date, regulated, zone)
  if (!local) return hold('revision')
  const listedLocal = localWindow(review, date, { ...window, clock: listedClock }, zone)
  const hours = { ...local, assumedDailyKWh: regulated.dailyKWh }
  const home = { ...settings, solarCity: review.city }
  const month = Number(date.slice(5, 7))
  return {
    status: 'indicative' as const,
    date,
    regulated,
    listedLocal,
    charging: chargingDay(home, hours, month),
    noonTimer: chargingDay(home, { ...hours, timer: { from: '12:00', until: hours.until } }, month),
  }
}
