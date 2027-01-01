import { isWinter, retained, supplied } from './usage.ts'
import { sunlight } from './sunlight.ts'
import { displayAUD, priceUnits, scale } from '../billing/money.ts'
import type { Settings } from './request.ts'

// Preserve hundredths of kW, kWh and yield, both losses and percentage discounts.
// Include whole-minute fractions of 3, 3½, 4, 4½ and 5 hours and a second conversion.
export const kWh = 1_000_000n * retained * supplied * 100n * 75_600n * supplied * 75_600n
/** Convert a validated quantity in hundredths to the common integer scale. */
export const energy = (value: number) => (BigInt(Math.round(value * 100)) * kWh) / 100n
/** Format scaled energy in kWh. */
export const quantity = (value: bigint) => displayAUD(value, kWh, 12)
/** Exact price units per kWh or day for schema-validated decimal text. */
export const rate = (s: string) => priceUnits(s)!
/** All money includes a denominator of ten for optional GST uplift. */
export const aud = (value: bigint, days = 1n) => displayAUD(value, kWh * scale * 10n * days, 12)
/** Smaller physical limit, in common units. */
export const min = (a: bigint, b: bigint) => (a < b ? a : b)
/** Energy remaining after competing use, floored at zero. */
export const positive = (v: bigint) => (v > 0n ? v : 0n)
/** AC delivered from AC input at 95% efficiency each way. */
export const output = (v: bigint) => (v * retained) / supplied
/** AC charge needed before both conversion losses. */
export const input = (v: bigint) => (v * supplied) / retained
/** AC charging capacity above protected reserve, before charging losses. */
export function capacity(home: Settings) {
  // The reserve is entered to the Wh. Only the incoming conversion
  // consumes storage space, so undo one loss to recover AC input.
  const reserve = (BigInt(Math.round(home.reserveKWh * 1000)) * kWh) / 1000n
  return ((energy(home.usableKWh) - reserve) * 20n) / 19n
}

// A supplied daily estimate without local observations uses the illustrative
// shoulder bands. A mapped site keeps its local shape even with a yield edit.
function exampleShare(hour: number, winter: boolean) {
  if (hour >= 11 && hour < 15) return winter ? 2000 : 1500
  // Shares are in ten-thousandths. The remaining 20% or 40% falls
  // in the two winter or four summer shoulder hours.
  const first = winter ? 9 : 8
  const end = winter ? 15 : 16
  return hour >= first && hour < end ? 1000 : 0
}
function demand(hour: number, midday: bigint, evening: bigint) {
  if (hour >= 11 && hour < 15) return midday
  if (hour >= 16 && hour < 20) return evening / 4n
  return 0n
}
function solar(s: Settings, month: number, yieldPerKW: number, heatingKW?: number) {
  const winter = isWinter(month)
  const production = (energy(s.solarKW) * energy(yieldPerKW)) / kWh
  // Standalone timer comparisons deliberately use one load for both dates.
  const middayKW = heatingKW ?? (winter ? s.heatingKW : undefined)
  const midday = middayKW === undefined ? energy(s.summerMiddayKWh) / 4n : energy(middayKW)
  const evening = energy(s.eveningKWh)
  const inverter = energy(s.inverterKW)
  const connection = s.importLimitKW === undefined ? null : energy(s.importLimitKW)
  const limit = energy(s.exportLimitKW)
  const shares = s.solarCity ? sunlight[s.solarCity].hours[month] : undefined
  const hours = Array.from({ length: 24 }, (_, hour) => {
    const share = shares?.[hour] ?? exampleShare(hour, winter)
    const pv = min(inverter, (production * BigInt(share)) / 10000n)
    const load = demand(hour, midday, evening)
    const imports = positive(load - pv)
    const surplus = positive(pv - load)
    const direct = min(limit, surplus)

    // Solar and the battery share the inverter. Meet the house load
    // before finding room for a grid refill or an additional export.
    const sparePower = inverter - pv
    const headroom =
      connection === null ? sparePower : min(sparePower, positive(connection - imports))
    const room = surplus ? 0n : headroom
    const deliverable = min(sparePower, imports)
    const saleRoom = min(limit - direct, sparePower - deliverable)
    return { pv, load, imports, surplus, direct, room, deliverable, saleRoom }
  })
  const sum = (from: number, until: number, field: keyof (typeof hours)[number]) =>
    hours.slice(from, until).reduce((v, h) => v + h[field], 0n)
  return {
    hours,
    production,
    clipped: production - sum(0, 24, 'pv'),
    surplus: sum(0, 20, 'surplus'),
    exportable: sum(0, 20, 'direct'),
    afterEvening: sum(20, 24, 'surplus'),
    afterDirect: sum(20, 24, 'direct'),
    peakTarget: sum(16, 20, 'deliverable'),
    midday: sum(11, 15, 'imports'),
    salePower: sum(18, 21, 'saleRoom'),
    connection,
    evening,
    inverter,
  }
}

// In every monthly profile output falls through 16–20 while demand stays
// level. Surplus in that block therefore precedes any battery discharge.
// After 20:00, the battery can reuse space freed by the evening load.
/** Reserve solar for the evening and the following night's deliverable
 * demand. Inputs are AC kWh on the common integer scale. */
export function storagePlan(s: Settings, sun: ReturnType<typeof solar>, night: bigint) {
  const capacityLimit = capacity(s)
  const eveningInput = min(capacityLimit, input(sun.peakTarget))
  const nightInput = min(capacityLimit, input(night))
  const earlyCharge = min(sun.surplus, min(capacityLimit, eveningInput + nightInput))
  const carry = positive(earlyCharge - eveningInput)
  const afterCharge = min(sun.afterEvening, nightInput - carry)
  const target = min(capacityLimit, eveningInput + nightInput - afterCharge)
  const spare = sun.surplus - earlyCharge
  const direct = min(sun.exportable, spare)
  return {
    solarCharge: earlyCharge + afterCharge,
    afterCharge,
    needed: s.gridCharging === 'decline' ? 0n : target - earlyCharge,
    direct: direct + min(sun.afterDirect, sun.afterEvening - afterCharge),
    curtailed: spare - direct,
    available: min(sun.salePower, output(min(spare, capacityLimit - earlyCharge))),
  }
}

/** Estimate a local day. Dated activities refine the overnight target
 * for the actual number of elapsed hours at the next midnight. */
export function balance(s: Settings, month: number, heatingKW?: number) {
  const yieldPerKW = s.solarYield?.[month]
  if (yieldPerKW === undefined) return null
  const sun = solar(s, month, yieldPerKW, heatingKW)
  const { peakTarget, inverter, connection, evening, midday } = sun
  const night = energy(s.overnightKWh)
  return {
    sun,
    evening,
    night,
    peakTarget,
    connection,
    midday,
    ...storagePlan(s, sun, min(night, 4n * inverter)),
  }
}
export type Day = NonNullable<ReturnType<typeof balance>>

/** Share an allowance across the whole window, preserving house priority.
 * Null means the split cannot be established. */
export function allocate(house: bigint, useful: bigint, allowance: number | null) {
  if (allowance === null && (house > 0n || useful > 0n)) return null
  const limit = energy(allowance ?? 0)
  const freeHouse = min(house, limit)
  const freeCharge = min(useful, limit - freeHouse)
  return { freeHouse, freeCharge, excess: house - freeHouse }
}
