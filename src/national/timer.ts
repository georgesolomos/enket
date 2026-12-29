import { minuteOfDay } from '../billing/clock.ts'
import { localWindow } from '../home/calendar.ts'
import { solarSharerWindow } from '../home/solar-sharer.ts'
import { allocate, balance, energy, min, output, quantity, type Day } from './day.ts'
import type { Settings } from './request.ts'
import type { Dated } from './terms.ts'

function entitlement(r: Dated, date: string, listed: { from: string; until: string }) {
  if (r.basis === 'solar-sharer')
    return solarSharerWindow(
      { distributor: r.distributor, retailerDailyKWh: r.retailerDailyKWh } as Parameters<
        typeof solarSharerWindow
      >[0],
      date,
    )
  if (r.basis === 'midday-power-saver') {
    if (date < '2026-10-01' || date > '2027-06-30') return null
    return { from: '11:00', until: '14:00', dailyKWh: Math.max(24, r.retailerDailyKWh ?? 0) }
  }
  return { ...listed, dailyKWh: r.retailerDailyKWh }
}

function charging(
  d: Day,
  s: Settings,
  window: { from: string; until: string; dailyKWh: number | null },
  start: string,
) {
  const { from, until, dailyKWh } = window
  let house = 0n,
    room = 0n
  for (let minute = minuteOfDay(from); minute < minuteOfDay(until); minute += 30) {
    const midday = minute >= 660 && minute < 900
    if (midday) house += d.sun.imports / 2n
    if (minute < minuteOfDay(start)) continue
    if (midday) room += d.room / 2n
    else if (!d.sun.side) room += min(d.connection, energy(s.inverterKW)) / 2n
  }
  const useful = s.freeCharging === 'decline' ? 0n : min(d.needed, room)
  const split = dailyKWh === null ? null : allocate(house, useful, dailyKWh)
  return {
    from,
    until,
    start,
    houseKWh: quantity(house),
    solarChargeKWh: quantity(d.solarCharge),
    usefulInputKWh: quantity(useful),
    dailyKWh,
    conditional: split
      ? {
          firstHouseKWh: quantity(split.freeHouse),
          excessHouseKWh: quantity(split.excess),
          firstChargeKWh: quantity(split.freeCharge),
          deliveredFromChargeKWh: quantity(output(split.freeCharge)),
        }
      : null,
  }
}

/** Price no bill. Compare the local access window and a later timer on
 * a complete contract date, preserving the whole household allocation. */
export function timerDay(r: Dated, s: Settings, date: string) {
  const hold = (reason: string) => ({ status: 'held' as const, date, reason })
  if (!s.zone) return hold('missing-clock')
  const listedLocal = localWindow(r, date, r, s.zone)
  if (!listedLocal) return hold('revision')
  const window = entitlement(r, date, listedLocal)
  if (!window) return hold('unreviewed-window')
  if (
    r.basis !== 'listed' &&
    r.basis !== 'disputed' &&
    !localWindow(r, date, { ...window, clock: 'LOCAL' }, s.zone)
  )
    return hold('revision')
  if (window.from < '10:00' || window.until > '16:00') return hold('unsupported-hours')
  const d = balance(s, Number(date.slice(5, 7)) - 1, s.heatingKW)
  if (!d) return hold('missing-solar-yield')
  if (d.sun.imports > d.connection) return hold('import-limit')
  const full = charging(d, s, window, window.from)
  if (r.basis === 'disputed')
    return {
      date,
      listedLocal,
      charging: full,
      status: 'physical-only' as const,
      reason: 'conflicting-price',
    }
  const noonTimer = charging(d, s, window, window.from > '12:00' ? window.from : '12:00')
  return { status: 'indicative' as const, date, listedLocal, charging: full, noonTimer }
}
