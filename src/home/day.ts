import { z } from 'zod'
import { displayAUD, priceUnits, scale } from '../billing/money.ts'
import { instant, type Version, type ZeroheroVersion } from './catalogue.ts'

const size = z.number().positive().max(100).multipleOf(0.01)
const preference = z.enum(['ask', 'allow', 'decline']).default('ask')
const zerohero = z
  .strictObject({
    eveningIncentive: z.boolean().default(true),
    rewardPercent: z.int().min(0).max(100).default(85),
    assumeDailyTier: z.boolean().default(true),
  })
  .prefault({})
export const request = z.strictObject({
  at: instant,
  home: z.strictObject({
    postcode: z.string().regex(/^\d{4}$/),
    solar: z.boolean(),
    battery: z.boolean(),
    solarKW: size.optional(),
    usableKWh: size.optional(),
  }),
  strategy: z.enum(['balanced', 'set-and-forget', 'maximise-earnings']).default('balanced'),
  storedSales: preference,
  gridCharging: preference,
  vpp: preference,
  retailerControl: preference,
  zerohero,
  solarMaxClock: z.enum(['LOCAL', 'AEST']).default('LOCAL'),
  payment: z
    .strictObject({
      payOnTime: z.boolean().default(true),
      directDebit: z.boolean().default(true),
    })
    .prefault({}),
  circuit: z.enum(['unsure', 'yes', 'no']).default('unsure'),
})
export type HomeRequest = z.input<typeof request>
type Input = z.output<typeof request>

// Hundredths of kWh/kW/day. Same public Adelaide series as the city CSV.
const sun = [631, 580, 466, 337, 240, 195, 215, 285, 393, 495, 569, 641]
export const days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
// Sizes to 0.01 kW × generation to 0.01 × shares to 0.01. Include both
// denominators so 95% each way and the inverse refill are exact.
// The last factor preserves whole percentage discounts on exact costs.
export const kWh = 1_000_000n * 361n * 400n * 100n
const energy = (n: number) => (BigInt(Math.round(n * 100)) * kWh) / 100n
export const min = (a: bigint, b: bigint) => (a < b ? a : b)
const positive = (a: bigint) => (a > 0n ? a : 0n)
export const inputFor = (delivered: bigint) => (delivered * 400n) / 361n
export const outputFor = (input: bigint) => (input * 361n) / 400n
export const quantity = (value: bigint, count: number) => displayAUD(value, kWh * BigInt(count), 12)
export const aud = (value: bigint, count = 1) =>
  displayAUD(value, kWh * scale * 10n * BigInt(count), 12)

export function example(q: Input) {
  const solarKW = q.home.solar ? (q.home.solarKW ?? 10) : 0
  const usableKWh = q.home.battery ? (q.home.usableKWh ?? 32) : 0
  return {
    solarKW,
    usableKWh,
    reserveKWh: Math.min(2, usableKWh),
    inverterKW: 10,
    exportLimitKW: 10,
    importLimitKW: 6,
    efficiencyEachWay: 0.95,
    strategy: q.home.battery ? q.strategy : null,
    gridCharging: q.gridCharging,
    storedSales: q.storedSales,
    vpp: q.vpp,
    retailerControl: q.retailerControl,
  }
}

// Repeating monthly day. Store only for the evening and following night.
// Keep spare solar separate from all grid charging.
export function household(e: ReturnType<typeof example>, month: number, sharedSaleSlots = 4) {
  const winter = month >= 3 && month <= 8
  const production = (energy(e.solarKW) * BigInt(sun[month]!)) / 100n
  const load = energy(winter ? 4.7 : 1)
  const inverter = energy(e.inverterKW),
    connection = energy(e.importLimitKW)
  const pv = min(inverter, (production * (winter ? 20n : 15n)) / 100n)
  const side = min(inverter, production / 10n)
  const imports = positive(load - pv)
  const surplus = positive(pv - load) * 4n + side * (winter ? 2n : 4n)
  const capacity = energy(e.usableKWh) - energy(e.reserveKWh)
  const inputRoom = (capacity * 20n) / 19n
  const target = min(inputRoom, inputFor(12n * kWh))
  const solarCharge = min(surplus, target)
  const canCharge = e.gridCharging !== 'decline' && target > solarCharge
  // The three-hour sale shares the inverter with 2 kW of demand until
  // 20:00. SolarMax may move the timer by half an hour.
  const limit = energy(e.exportLimitKW)
  const saleRoom =
    (BigInt(sharedSaleSlots) * min(limit, inverter - 2n * kWh) +
      BigInt(6 - sharedSaleSlots) * min(limit, inverter)) /
    2n
  const available = min(saleRoom, outputFor(min(surplus - solarCharge, inputRoom - solarCharge)))
  const offered =
    e.storedSales === 'decline' || e.strategy === 'set-and-forget'
      ? 0n
      : e.strategy === 'maximise-earnings'
        ? available
        : available / 2n
  return {
    available,
    offered,
    midday: imports * 4n,
    solarCharge,
    direct: surplus - solarCharge,
    needed: canCharge ? target - solarCharge : 0n,
    room: pv > load ? 0n : 4n * min(inverter - pv, connection - imports),
    // No simultaneous surplus export and grid refill. In winter only
    // 10–11 receives PV, in summer both shoulder hours do.
    before11Room: side === 0n ? connection / 2n : 0n,
    shoulderRoom: connection * (side === 0n ? 2n : winter ? 1n : 0n),
    nightRoom: connection * 2n,
    paid: e.strategy !== 'set-and-forget',
  }
}
type Day = ReturnType<typeof household>

export function creditFor(direct: bigint, price: string) {
  return direct * priceUnits(price)! * 10n
}

// Uniform 16–20 demand. Cover all 8 kWh before assuming no imports
// at 18–21. Never decide equality at the unverified hourly threshold.
export function lowImportReward(
  delivered: bigint,
  terms: ZeroheroVersion['lowImport'],
  percent: number,
) {
  if (percent === 0 || delivered < 8n * kWh) return 0n
  if (!terms) return null
  return (priceUnits(terms.audPerDay)! * kWh * 10n * BigInt(percent)) / 100n
}

export function supplyFor(price: string, count: number) {
  return priceUnits(price)! * kWh * 11n * BigInt(count)
}

// All arguments use the same integer energy unit. House imports take
// precedence. An excess price cannot be inferred from a fair-use threshold.
export function sharedWindow(
  free: boolean,
  limit: bigint | null,
  house: bigint,
  opportunity: bigint,
) {
  if (!free) return { freeHouse: 0n, freeCharge: 0n }
  if (limit === null && (house > 0n || opportunity > 0n))
    return { hold: 'missing-fair-use' } as const
  if (limit !== null && house > limit) return { hold: 'unknown-excess' } as const
  return { freeHouse: house, freeCharge: limit === null ? 0n : min(opportunity, limit - house) }
}

export function day(v: Exclude<Version, { family: 'solarmax' }>, f: Day, assumeDailyTier: boolean) {
  const p = v.purchases
  if (!p) return { hold: 'import-terms' } as const
  // The four identical midday hours begin at 11. ZEROHERO buys the
  // first hour at shoulder price and shares only the last three.
  const noon = v.family === 'zerohero'
  const before = noon ? f.midday / 4n : 0n
  const room = noon ? (f.room * 3n) / 4n : f.room
  const listedTier = noon || v.family === 'four4free'
  let limit: number | null = v.fairUseExampleKWh
  if (noon) limit = assumeDailyTier ? v.noonWindow!.listedDailyKWh : null
  if (v.family === 'four4free') limit = v.freeWindow!.listedDailyKWh
  const window = sharedWindow(
    listedTier || v.family === 'free4',
    limit === null ? null : energy(limit),
    f.midday - before,
    min(f.needed, room),
  )
  if (window.hold) return listedTier ? ({ hold: 'daily-tier-unconfirmed' } as const) : window
  const { freeHouse, freeCharge } = window
  const peak = priceUnits(p.peak)!,
    night = priceUnits(p.midnightTo6)!,
    shoulder = priceUnits(p.shoulder)!
  let remaining = f.needed - freeCharge
  let storedInput = f.solarCharge + freeCharge
  let paidCharge = 0n,
    paidCost = 0n
  // Prefer the cheaper refill. At equality avoid charging and losses.
  const topUp = (rate: bigint, room: bigint) => {
    if (!f.paid || rate * 400n >= peak * 361n) return
    const load = rate * 400n < night * 361n ? 12n : 8n
    const add = min(room, min(remaining, positive(inputFor(load * kWh) - storedInput)))
    paidCharge += add
    paidCost += add * rate
    storedInput += add
    remaining -= add
  }
  // Neither GloBird offer has a cheaper shoulder refill. Use 04–06 only.
  if (v.family === 'free4' && shoulder < night) topUp(shoulder, f.shoulderRoom)
  topUp(night, f.nightRoom)
  if (v.family === 'free4' && shoulder >= night) topUp(shoulder, f.shoulderRoom)
  const delivered = outputFor(storedInput)
  const peakGrid = positive(8n * kWh - delivered)
  const nightGrid = 4n * kWh - positive(delivered - 8n * kWh)
  const purchases =
    (peakGrid * peak +
      nightGrid * night +
      paidCost +
      before * shoulder +
      (f.midday - before) * priceUnits(p.midday)!) *
    11n
  return { freeHouse, freeCharge, paidCharge, delivered, purchases }
}
