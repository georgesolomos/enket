import { isWinter, retained, supplied } from './usage.ts'
import { eveningDemand, householdWh } from './demand.ts'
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
// The same few decimal prices recur across thousands of hourly intervals.
// Bound the cache across edits. Only the original price text is a key.
const prices = new Map<string, bigint>()
/** Exact price units per kWh or day for schema-validated decimal text. */
export function rate(s: string) {
  const known = prices.get(s)
  if (known !== undefined) return known
  const units = priceUnits(s)!
  if (prices.size >= 512) prices.clear()
  prices.set(s, units)
  return units
}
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
// One household cycle per day. End the previous night's discharge by
// the earliest midday timer, or sooner when the panels start to refill.
// Once evening demand needs the battery, keep later surplus for direct
// export. A late burst of light cannot meet an earlier shortfall.
function cycle(hours: { surplus: bigint; imports: bigint }[], regional: boolean) {
  if (!regional) return { morningEnd: 4, storageEnd: 20 }
  const firstSurplus = hours.findIndex((h) => h.surplus > 0n)
  const firstShortfall = hours.findIndex((h, i) => i >= 16 && h.imports > 0n)
  return {
    morningEnd: firstSurplus < 0 ? 10 : Math.min(10, firstSurplus),
    storageEnd: firstShortfall < 0 ? 24 : firstShortfall,
  }
}

// The standalone timer uses a fixed midday example. All recurring
// offers and manual rates share one seasonal multiplier, before solar.
function household(s: Settings, month: number, heatingKW?: number) {
  const winter = isWinter(month)
  const factor = heatingKW === undefined ? (s.dailyScale?.[winter ? 'winter' : 'summer'] ?? 1) : 1
  if (s.usageRegion && heatingKW === undefined) {
    const hours = householdWh(s.usageRegion, month, { ...s, winterMiddayKWh: s.heatingKW * 4 })
    const scaled = hours.map((wh) => Math.round(wh * factor))
    const demandWh = s.eveningVariation
      ? eveningDemand(scaled, s.usageRegion, month, s.eveningVariation)
      : scaled
    return {
      regional: true,
      load: (hour: number) => (BigInt(demandWh[hour]!) * kWh) / 1000n,
    }
  }
  // Only the original three windows have demand in the fallback example.
  const middayKW = heatingKW ?? (winter ? s.heatingKW : undefined)
  const middayKWh = middayKW === undefined ? s.summerMiddayKWh : middayKW * 4
  const scaled = (value: number) => (BigInt(Math.round(value * factor * 1000)) * kWh) / 1000n
  const midday = scaled(middayKWh) / 4n
  const evening = scaled(s.eveningKWh)
  return {
    regional: false,
    load: (hour: number) => demand(hour, midday, evening),
    night: scaled(s.overnightKWh),
  }
}

function solar(s: Settings, month: number, yieldPerKW: number, heatingKW?: number) {
  const { regional, load: loadAt, night } = household(s, month, heatingKW)
  const winter = isWinter(month)
  const production = (energy(s.solarKW) * BigInt(Math.round(yieldPerKW * 10000))) / 10000n
  const inverter = energy(s.inverterKW)
  const connection = s.importLimitKW === undefined ? null : energy(s.importLimitKW)
  const limit = energy(s.exportLimitKW)
  const shares = s.solarCity ? sunlight[s.solarCity].hours[month] : undefined
  const hours = Array.from({ length: 24 }, (_, hour) => {
    const share = shares?.[hour] ?? exampleShare(hour, winter)
    const pv = min(inverter, (production * BigInt(share)) / 10000n)
    const load = loadAt(hour)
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
  const { morningEnd, storageEnd } = cycle(hours, regional)
  const sum = (from: number, until: number, field: keyof (typeof hours)[number]) =>
    hours.slice(from, until).reduce((v, h) => v + h[field], 0n)
  return {
    wholeDay: regional,
    hours,
    production,
    clipped: production - sum(0, 24, 'pv'),
    morningEnd,
    storageEnd,
    surplus: sum(0, storageEnd, 'surplus'),
    exportable: sum(0, storageEnd, 'direct'),
    afterEvening: regional ? 0n : sum(20, 24, 'surplus'),
    afterDirect: sum(storageEnd, 24, 'direct'),
    lateCurtailment: regional ? sum(storageEnd, 24, 'surplus') - sum(storageEnd, 24, 'direct') : 0n,
    overnight: night ?? sum(0, 4, 'load'),
    laterDemand: sum(20, 24, 'deliverable') + sum(0, morningEnd, 'deliverable'),
    peakTarget: sum(16, 20, 'deliverable'),
    midday: sum(11, 15, 'imports'),
    salePower: sum(18, 21, 'saleRoom'),
    connection,
    evening: sum(16, 20, 'load'),
    inverter,
  }
}

// Only the three-window fallback reuses space after 20:00. Its evening
// load is level and production falls, so all early surplus precedes use.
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
    direct:
      direct +
      (sun.wholeDay ? sun.afterDirect : min(sun.afterDirect, sun.afterEvening - afterCharge)),
    curtailed: spare - direct + sun.lateCurtailment,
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
  const night = sun.overnight
  const later = sun.wholeDay ? sun.laterDemand : min(night, 4n * inverter)
  return {
    sun,
    evening,
    night,
    peakTarget,
    connection,
    midday,
    ...storagePlan(s, sun, later),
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
