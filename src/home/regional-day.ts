import { inSeason } from '../rates.ts'
import { localWindow } from './calendar.ts'
import type { Settings } from './day.ts'
import { chargingDay } from './midday.ts'
import { solarSharerWindow } from './solar-sharer.ts'
import type { RegionalReview } from './regional-review.ts'

// Historical AusNet standing review in audit/discovery/regional.md.
// The local 24 kWh guarantee comes from the Victorian Pricing Order
// independently of the missing unit in the AEST listing.
const ausNetReview = { from: '2026-10-01', through: '2027-06-30' }

type Season = { from: string; through: string; start?: string }

/** Reviewed standing hours for one local date. Excludes disputed market claims. */
export function entitlement(review: RegionalReview, date: string) {
  if (review.basis === 'solar-sharer')
    return solarSharerWindow(
      { distributor: review.distributor, retailerDailyKWh: review.window.volume },
      date,
    )
  if (review.basis !== 'midday-power-saver') return null
  if (date < ausNetReview.from || date > ausNetReview.through) return null
  return {
    basis: 'midday-power-saver-2026-27',
    clock: 'LOCAL',
    from: '11:00',
    until: '14:00',
    dailyKWh: 24,
  } as const
}

/**
 * Compare a reviewed local window with the portion reachable by a noon timer.
 * Hold incomplete days and ambiguous seasons. Use a constant 4.7 kW load to
 * isolate timing and solar effects. Neither timer establishes permission.
 */
export function regionalDay(review: RegionalReview, date: string, settings: Settings) {
  const active = review.seasons.filter((s) => inSeason(s, date.slice(5)))
  const hold = (reason: string) => ({ status: 'held' as const, date, reason })
  if (active.length !== 1) return hold('season')
  const { window, listedClock, zone } = review
  const season: Season = active[0]!
  const from = 'from' in window ? window.from : season.start
  if (!from) return hold('season')
  const listedLocal = localWindow(
    review,
    date,
    { from, until: window.until, clock: listedClock },
    zone,
  )
  const home = { ...settings, solarCity: review.city }
  const month = Number(date.slice(5, 7))
  if (review.basis === 'disputed') {
    if (!listedLocal) return hold('revision')
    return {
      status: 'physical-only' as const,
      date,
      reason: 'conflicting-price' as const,
      listedLocal,
      charging: chargingDay(home, { ...listedLocal, assumedDailyKWh: null }, month),
    }
  }
  const regulated = entitlement(review, date)
  if (!regulated) return hold('unreviewed-window')
  const local = localWindow(review, date, regulated, zone)
  if (!local) return hold('revision')
  const hours = { ...local, assumedDailyKWh: regulated.dailyKWh }
  return {
    status: 'indicative' as const,
    date,
    regulated,
    listedLocal,
    charging: chargingDay(home, hours, month),
    noonTimer: chargingDay(home, { ...hours, timer: { from: '12:00', until: hours.until } }, month),
  }
}
