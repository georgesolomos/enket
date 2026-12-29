import { displayAUD, priceUnits, scale } from '../billing/money.ts'
import type { Settings } from './request.ts'

// Preserve hundredths of kW, kWh and yield, both losses and percentage discounts.
// Include whole-minute fractions of 3, 3½, 4, 4½ and 5 hours and a second conversion.
export const kWh = 1_000_000n * 361n * 400n * 100n * 75_600n * 400n * 75_600n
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
export const output = (v: bigint) => (v * 361n) / 400n
/** AC charge needed before both conversion losses. */
export const input = (v: bigint) => (v * 400n) / 361n
/** AC charging capacity above protected reserve, before charging losses. */
export const capacity = (s: Settings) =>
  ((energy(s.usableKWh) - (BigInt(Math.round(s.reserveKWh * 1000)) * kWh) / 1000n) * 20n) / 19n

function solar(s: Settings, month: number, yieldPerKW: number, heatingKW?: number) {
  const winter = month >= 3 && month <= 8
  const production = (energy(s.solarKW) * energy(yieldPerKW)) / kWh
  const load = energy(heatingKW ?? (winter ? s.heatingKW : 1))
  const inverter = energy(s.inverterKW)
  const limit = energy(s.exportLimitKW)
  const pv = min(inverter, (production * (winter ? 20n : 15n)) / 100n)
  // No modelled load on either shoulder. Winter generation ends at 15:00.
  const morning = min(inverter, production / 10n)
  const afternoon = winter ? 0n : morning
  const extra = positive(pv - load)
  const shoulders = 2n * (morning + afternoon)
  const surplus = extra * 4n + shoulders
  const exportable = min(limit, extra) * 4n + 2n * (min(limit, morning) + min(limit, afternoon))
  const clipped = production - 4n * pv - shoulders
  return {
    pv,
    morning,
    afternoon,
    load,
    surplus,
    exportable,
    clipped,
    production,
    imports: positive(load - pv),
  }
}

/** One local repeating day (January = 0). Reserve home use first, charging
 * from otherwise curtailed energy before displacing a direct export. */
export function balance(s: Settings, month: number, heatingKW?: number) {
  const yieldPerKW = s.solarYield?.[month]
  if (yieldPerKW === undefined) return null
  const sun = solar(s, month, yieldPerKW, heatingKW)
  const { surplus, pv, imports, load } = sun
  const inverter = energy(s.inverterKW)
  const connection = energy(s.importLimitKW)
  const limit = energy(s.exportLimitKW)
  const evening = energy(s.eveningKWh)
  const night = 4n * kWh
  const peakTarget = min(evening, 4n * inverter)
  const target = min(capacity(s), input(peakTarget + min(night, 4n * inverter)))
  const solarCharge = min(surplus, target)
  const spare = surplus - solarCharge
  const direct = min(sun.exportable, spare)
  // Two hours of the 18–21 sale share the inverter with the evening load.
  const salePower = min(limit, positive(inverter - evening / 4n)) * 2n + min(limit, inverter)
  const available = min(salePower, output(min(spare, capacity(s) - solarCharge)))
  const room = pv > load ? 0n : min(inverter - pv, positive(connection - imports))
  return {
    sun,
    evening,
    night,
    peakTarget,
    solarCharge,
    direct,
    curtailed: spare - direct,
    available,
    room,
    needed: s.gridCharging === 'decline' ? 0n : target - solarCharge,
    connection,
    midday: imports * 4n,
    nightRoom: min(inverter, connection) * 2n,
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
