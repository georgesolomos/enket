import { minuteOfDay } from '../billing/clock.ts'
import { localWindow } from '../calendar.ts'
import { solarSharerWindow } from '../home/solar-sharer.ts'
import { allocate, balance, min, output, quantity, type Day } from './day.ts'
import type { Settings } from './request.ts'
import { listedStart, middayPowerSaverPeriod, type Dated } from './terms.ts'

// Victorian Pricing Order 2026, clauses 9–12 and schedules 2–3.
// AusNet standing offers only, within middayPowerSaverPeriod. This
// local guarantee is independent of the AEST listing. A larger verified
// retailer allowance survives. See audit/discovery/regional.md.
const ausNetMinimumKWh = 24
const ausNetWindow = { from: '11:00', until: '14:00' }

function entitlement(r: Dated, date: string, listed: { from: string; until: string }) {
  if (r.basis === 'solar-sharer')
    return solarSharerWindow(
      { distributor: r.distributor, retailerDailyKWh: r.retailerDailyKWh } as Parameters<
        typeof solarSharerWindow
      >[0],
      date,
    )
  if (r.basis === 'midday-power-saver') {
    if (date < middayPowerSaverPeriod.from || date > middayPowerSaverPeriod.through) return null
    return { ...ausNetWindow, dailyKWh: Math.max(ausNetMinimumKWh, r.retailerDailyKWh ?? 0) }
  }
  return { ...listed, dailyKWh: r.retailerDailyKWh }
}

// Intersect half-open local minutes before converting kW to kWh. Validated
// Australian daytime windows have quarter-hour or coarser boundaries.
function overlap(from: number, until: number, bandStart: number, bandEnd: number) {
  return BigInt(Math.max(0, Math.min(until, bandEnd) - Math.max(from, bandStart)))
}

function total(d: Day, from: number, until: number, field: 'imports' | 'room') {
  return (
    d.sun.hours.reduce((n, h, i) => n + h[field] * overlap(from, until, i * 60, i * 60 + 60), 0n) /
    60n
  )
}

function charging(
  d: Day,
  s: Settings,
  window: { from: string; until: string; dailyKWh: number | null },
  start: string,
  house: bigint,
) {
  const { from, until, dailyKWh } = window
  const first = minuteOfDay(start)
  const end = minuteOfDay(until)
  const room = total(d, first, end, 'room')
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

function hours(r: Dated, date: string, zone: string) {
  const from = listedStart(r, date)
  if (!from) return { reason: 'unreviewed-window' } as const
  const listedLocal = localWindow(r, date, { from, until: r.until, clock: r.clock }, zone)
  if (!listedLocal) return { reason: 'revision' } as const
  const window = entitlement(r, date, listedLocal)
  if (!window) return { reason: 'unreviewed-window' } as const
  if (
    r.basis !== 'listed' &&
    r.basis !== 'disputed' &&
    !localWindow(r, date, { ...window, clock: 'LOCAL' }, zone)
  )
    return { reason: 'revision' } as const
  if (window.from < '10:00' || window.until > '16:00')
    return { reason: 'unsupported-hours' } as const
  return { listedLocal, window }
}

/** Compare starts for a validated revision and site on a complete contract
 * date. Preserve the whole house allocation and infer no bill or consent. */
export function timerDay(r: Dated, s: Settings, date: string) {
  const hold = <Reason extends string>(reason: Reason) => ({
    status: 'held' as const,
    date,
    reason,
  })
  if (!s.zone) return hold('missing-clock')
  const local = hours(r, date, s.zone)
  if ('reason' in local) return hold(local.reason)
  const { listedLocal, window } = local
  const d = balance(s, Number(date.slice(5, 7)) - 1, s.heatingKW)
  if (!d) return { ...hold('missing-solar-yield'), ...local }
  if (d.sun.hours.slice(11, 15).some((h) => d.connection !== null && h.imports > d.connection))
    return { ...hold('import-limit'), ...local }
  const house = total(d, minuteOfDay(window.from), minuteOfDay(window.until), 'imports')
  const full = charging(d, s, window, window.from, house)
  if (r.basis === 'disputed')
    return {
      date,
      listedLocal,
      charging: full,
      status: 'physical-only' as const,
      reason: 'conflicting-price',
    }

  // Delaying the battery never releases the house's earlier allocation.
  const start = window.from > '12:00' ? window.from : '12:00'
  const noonTimer = charging(d, s, window, start, house)
  return { status: 'indicative' as const, date, listedLocal, charging: full, noonTimer }
}
