import { zone } from './calendar.ts'
import { clockSpans, minuteMs } from '../billing/clock.ts'
import { priceUnits } from '../billing/money.ts'
import type { SolarMaxVersion } from './terms.ts'
import { inputFor, kWh, min, middaySlot, outputFor, sharedWindow, type household } from './day.ts'

// COV1117616MRE3, audit/sapn/README.md, SolarMax. The tariff uses
// half-hour slots from midnight. Its free and sale windows each run
// for three hours. Test both the AEST and local clock readings.
const slotsPerDay = 48
const aestOffsetMinutes = 10 * 60
const freeStart = 11 * 2
const saleStart = 18 * 2
const windowSlots = 3 * 2
const peakStart = 15 * 2
const peakEnd = 21 * 2

function shiftAt(utcMinute: number) {
  const [span] = clockSpans(utcMinute, utcMinute + 1, 'LOCAL', zone)
  return (span!.offset - aestOffsetMinutes) / 30
}
const time = (slot: number) =>
  String(Math.floor(slot / 2)).padStart(2, '0') + (slot % 2 ? ':30' : ':00')

/**
 * Map half-hour slots on the Adelaide example day to contract bands. Midnight and the
 * daytime windows may use different offsets across a daylight saving change.
 */
export function schedule(clock: 'LOCAL' | 'AEST', date: string) {
  const utc = Date.parse(date) / minuteMs
  // Probe noon AEST and 23:00 AEST the night before, on opposite
  // sides of any daylight saving transition.
  const shift = clock === 'LOCAL' ? 0 : shiftAt(utc + 2 * 60)
  const midnight = clock === 'LOCAL' ? 0 : shiftAt(utc - 11 * 60)
  const window = (start: number) => ({
    from: time(start + shift),
    until: time(start + windowSlots + shift),
  })
  const evening = (slot: number) =>
    slot >= saleStart + shift && slot < saleStart + windowSlots + shift
  return {
    windows: { free: window(freeStart), evening: window(saleStart) },
    // Evening demand runs until 20:00, sharing the inverter.
    sharedSaleSlots: [32, 33, 34, 35, 36, 37, 38, 39].filter(evening).length,
    evening,
    buy(slot: number) {
      const offset = slot === 0 ? midnight : shift
      const contractSlot = (slot - offset + slotsPerDay) % slotsPerDay
      if (contractSlot < 6 * 2) return 'midnightTo6'
      if (contractSlot >= freeStart && contractSlot < freeStart + windowSlots) return 'midday'
      if (contractSlot >= peakStart && contractSlot < peakEnd) return 'peak'
      return 'shoulder'
    },
  }
}

type Groups = Record<'midnightTo6' | 'peak' | 'shoulder' | 'midday', bigint>

/**
 * Price imports on one contract day. Only midday use above the allowance pays the excess
 * rate. An unknown allowance blocks pricing only if the home imports at midday.
 */
export function importsFor(offer: SolarMaxVersion, imports: Groups) {
  const prices = offer.purchases
  const window = offer.freeWindow
  if (!prices || !window || (imports.midday > 0n && window.listedDailyKWh === null)) return null
  const excess = imports.midday - min(imports.midday, BigInt(window.listedDailyKWh ?? 0) * kWh)
  return (
    (imports.midnightTo6 * priceUnits(prices.midnightTo6)! +
      imports.peak * priceUnits(prices.peak)! +
      imports.shoulder * priceUnits(prices.shoulder)! +
      excess * priceUnits(window.excessAUDPerKWh)!) *
    11n
  )
}

/**
 * Allocate local half-hours to contract bands. Only the part of the refill
 * that beats a later home purchase after losses is worth buying.
 */
export function solarMaxDay(
  v: SolarMaxVersion,
  f: ReturnType<typeof household>,
  s: ReturnType<typeof schedule>,
) {
  const p = v.purchases
  if (!p) return { hold: 'import-terms' } as const
  const g: Groups = { midnightTo6: 0n, peak: 0n, shoulder: 0n, midday: 0n }
  let room = 0n,
    nightRoom = 0n
  // 00–04 load, 04–06 top-up. In summer 00:00 can still be on the
  // previous contract day's shoulder. In winter cheap power ends at 05:30.
  for (let slot = 0; slot < 8; slot++) g[s.buy(slot)] += kWh / 2n
  for (let slot = 8; slot < 12; slot++)
    if (s.buy(slot) === 'midnightTo6') nightRoom += f.nightRoom / 4n
  const shoulderLoad = g.shoulder
  // The winter timer can begin at 10:30. Keep the PV-only half hour
  // clear if it already has a surplus. Heating runs 11–15 regardless.
  for (let slot = 21; slot < 30; slot++) {
    const band = s.buy(slot)
    const halfHour = middaySlot(f, slot)
    g[band] += halfHour.house
    if (band === 'midday') room += halfHour.room
  }
  const limit = v.freeWindow!.listedDailyKWh
  const window = sharedWindow(
    true,
    limit === null ? null : BigInt(limit) * kWh,
    // Only the covered share is free. importsFor prices the rest of g.midday.
    limit === null ? g.midday : min(g.midday, BigInt(limit) * kWh),
    min(room, f.needed),
  )
  if (window.hold === 'missing-fair-use') return { hold: 'daily-tier-unconfirmed' } as const
  if (window.hold) return window
  const { freeHouse, freeCharge } = window
  g.midday += freeCharge
  const stored = f.solarCharge + freeCharge
  // All 16–20 demand is peak under either clock. Supply that first,
  // then the dearer part of 00–04. Never buy a refill to resell.
  const peak = f.peakTarget
  const shoulderTarget = (shoulderLoad * f.nightTarget) / (4n * kWh)
  const refill = priceUnits(p.midnightTo6)! * 400n
  let target = 0n
  if (refill < priceUnits(p.shoulder)! * 361n) target = peak + shoulderTarget
  else if (refill < priceUnits(p.peak)! * 361n) target = peak
  const paidCharge =
    f.paid && inputFor(target) > stored
      ? min(nightRoom, min(f.needed - freeCharge, inputFor(target) - stored))
      : 0n
  const delivered = outputFor(stored + paidCharge)
  const peakUsed = min(delivered, peak)
  const shoulderUsed = min(delivered - peakUsed, shoulderTarget)
  g.peak += 8n * kWh - peakUsed
  g.shoulder -= shoulderUsed
  g.midnightTo6 += paidCharge - (delivered - peakUsed - shoulderUsed)
  return { freeHouse, freeCharge, paidCharge, delivered, purchases: importsFor(v, g)! }
}
