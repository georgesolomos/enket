import { z } from 'zod'
import { solarSharerWindow } from './solar-sharer.ts'
import { displayAUD, priceUnits, scale } from '../billing/money.ts'
import { instant, referenceKey, type Offer, type ZeroheroVersion } from './catalogue.ts'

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
  lookup: z.strictObject({ planId: z.string(), endpoint: z.string().optional() }).optional(),
  current: referenceKey.optional(),
  home: z.strictObject({
    postcode: z.string().regex(/^\d{4}$/),
    solar: z.boolean(),
    battery: z.boolean(),
    solarKW: size.optional(),
    inverterKW: size.optional(),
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
  usage: z.enum(['time-of-use', 'single-rate', 'any']).default('time-of-use'),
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
export const winterMiddayKW = 4.7
const eveningDemand = 8n * kWh
const overnightDemand = 4n * kWh
export const laterDemand = eveningDemand + overnightDemand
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
  const inverterKW = q.home.inverterKW ?? 10
  return {
    solarKW,
    usableKWh,
    reserveKWh: Math.min(2, usableKWh),
    inverterKW,
    // Keep the pilot's 10 kW operating ceiling. A larger nameplate can
    // still affect contract conditions independently of actual output.
    inverterOperatingKW: Math.min(inverterKW, 10),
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

export type Settings = ReturnType<typeof example>

export function storedSaleVeto(settings: Settings) {
  if (settings.storedSales === 'decline') return 'declined'
  if (settings.strategy === 'set-and-forget') return 'set-and-forget'
  return null
}

// Repeating monthly day. Store only for the evening and following night.
// Keep spare solar separate from all grid charging.
export function household(
  e: ReturnType<typeof example>,
  month: number,
  sharedSaleSlots = 4,
  middayKW?: number,
) {
  const winter = month >= 3 && month <= 8
  const production = (energy(e.solarKW) * BigInt(sun[month]!)) / 100n
  const load = energy(middayKW ?? (winter ? winterMiddayKW : 1))
  const inverter = energy(e.inverterOperatingKW),
    connection = energy(e.importLimitKW)
  const pv = min(inverter, (production * (winter ? 20n : 15n)) / 100n)
  const side = min(inverter, production / 10n)
  const imports = positive(load - pv)
  const surplus = positive(pv - load) * 4n + side * (winter ? 2n : 4n)
  const capacity = energy(e.usableKWh) - energy(e.reserveKWh)
  const inputRoom = (capacity * 20n) / 19n
  const gridRoom = min(inverter, connection)
  const peakTarget = min(eveningDemand, 4n * inverter)
  const nightTarget = min(overnightDemand, 4n * inverter)
  const target = min(inputRoom, inputFor(peakTarget + nightTarget))
  const solarCharge = min(surplus, target)
  const canCharge = e.gridCharging !== 'decline' && target > solarCharge
  // The three-hour sale shares the inverter with 2 kW of demand until
  // 20:00. SolarMax may move the timer by half an hour.
  const limit = energy(e.exportLimitKW)
  const saleRoom =
    (BigInt(sharedSaleSlots) * min(limit, positive(inverter - 2n * kWh)) +
      BigInt(6 - sharedSaleSlots) * min(limit, inverter)) /
    2n
  const available = min(saleRoom, outputFor(min(surplus - solarCharge, inputRoom - solarCharge)))
  const offered = storedSaleVeto(e)
    ? 0n
    : e.strategy === 'maximise-earnings'
      ? available
      : available / 2n
  return {
    available,
    offered,
    peakTarget,
    nightTarget,
    midday: imports * 4n,
    solarCharge,
    direct: surplus - solarCharge,
    inputRoomAfterSolar: inputRoom - solarCharge,
    needed: canCharge ? target - solarCharge : 0n,
    room: pv > load ? 0n : 4n * min(inverter - pv, connection - imports),
    // No simultaneous surplus export and grid refill. In winter only
    // 10–11 receives PV, in summer both shoulder hours do.
    tenTo11Room: side === 0n ? gridRoom : 0n,
    shoulderRoom: gridRoom * (side === 0n ? 2n : winter ? 1n : 0n),
    nightRoom: gridRoom * 2n,
    paid: e.strategy !== 'set-and-forget',
  }
}
type Day = ReturnType<typeof household>

// One hour of household imports in the uniform 11:00–15:00 block.
export const hourlyHouse = (f: Day) => f.midday / 4n

// Local half hours from 10:00 to 16:00. The tariff determines which
// slots share an allowance and which still incur a purchase.
export function middaySlot(f: Day, slot: number) {
  if (slot >= 22 && slot < 30) return { house: f.midday / 8n, room: f.room / 8n }
  const room = slot < 22 ? f.tenTo11Room : f.shoulderRoom - f.tenTo11Room
  return { house: 0n, room: room / 2n }
}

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
  if (percent === 0 || delivered < eveningDemand) return 0n
  if (!terms) return null
  return (priceUnits(terms.audPerDay)! * kWh * 10n * BigInt(percent)) / 100n
}

// AUD uses a common denominator of ten for the archived 10% uplift.
// The quoted supply and purchases already include GST.
function purchaseFactor(v: Offer) {
  return 'purchaseGST' in v ? 10n : 11n
}

export function supplyFor(v: Offer, count: number) {
  return v.supplyAUD === null
    ? null
    : priceUnits(v.supplyAUD)! * kWh * purchaseFactor(v) * BigInt(count)
}

export function firstTier(limit: bigint, house: bigint, opportunity: bigint) {
  const freeHouse = min(house, limit)
  return { freeHouse, freeCharge: min(opportunity, limit - freeHouse) }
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
  if (limit === null) {
    if (house > 0n || opportunity > 0n) return { hold: 'missing-fair-use' } as const
    return { freeHouse: 0n, freeCharge: 0n }
  }
  if (house > limit) return { hold: 'unknown-excess' } as const
  return { ...firstTier(limit, house, opportunity) }
}

export function dodoAllowance(v: Extract<Offer, { family: 'dodo' }>, localDate: string) {
  const window = v.freeWindow
  if (!window?.reviewedSolarSharer) return null
  return solarSharerWindow(
    {
      distributor: 'SA Power Networks',
      retailerDailyKWh: window.listedDailyKWh,
    },
    localDate,
  )
}

export function day(
  v: Exclude<Offer, { family: 'solarmax' }>,
  f: Day,
  assumeDailyTier: boolean,
  localDate: string,
) {
  const p = v.purchases
  if (!p) {
    // A fully solar-supplied day needs no purchase price. Standing Offer
    // still needs reviewed annual blocks and the GreenPower option.
    const delivered = outputFor(f.solarCharge)
    if (
      (v.family === 'agl-rewards' ||
        (v.family === 'agl-standing' && v.annualBlocks && v.greenPower)) &&
      f.midday === 0n &&
      delivered === eveningDemand + overnightDemand
    )
      return { freeHouse: 0n, freeCharge: 0n, paidCharge: 0n, delivered, purchases: 0n }
    return { hold: 'import-terms' } as const
  }
  // The four identical midday hours begin at 11. Noon plans buy the
  // first hour at shoulder price and share only the last three.
  const dodo = v.family === 'dodo'
  const noon = v.family === 'zerohero' || dodo
  const before = noon ? hourlyHouse(f) : 0n
  const room = noon ? (f.room * 3n) / 4n : f.room
  const listedTier = noon || v.family === 'four4free'
  let limit: number | null = v.family === 'free4' ? v.fairUseExampleKWh : null
  if (v.family === 'zerohero') limit = assumeDailyTier ? v.noonWindow!.listedDailyKWh : null
  if (v.family === 'four4free') limit = v.freeWindow!.listedDailyKWh
  // Outside the determination only an independently listed tier can apply.
  if (dodo) limit = dodoAllowance(v, localDate)?.dailyKWh ?? v.freeWindow!.listedDailyKWh
  const house = f.midday - before
  const excess = dodo && limit !== null ? positive(house - energy(limit)) : 0n
  if (dodo && excess > 0n && v.freeWindow!.excessAUDPerKWh === null)
    return { hold: 'unknown-excess' } as const
  const window = sharedWindow(
    listedTier || v.family === 'free4',
    limit === null ? null : energy(limit),
    house - excess,
    min(f.needed, room),
  )
  if (window.hold) return listedTier ? ({ hold: 'daily-tier-unconfirmed' } as const) : window
  const { freeHouse, freeCharge } = window
  const quoted = 'oneTo6' in p
  const peak = priceUnits(p.peak)!,
    night = priceUnits(quoted ? p.oneTo6 : p.midnightTo6)!,
    midday = priceUnits(p.midday)!,
    shoulder = quoted ? midday : priceUnits(p.shoulder)!
  // Split both uniform four-hour loads and their inverter-limited targets.
  // Origin starts at 17, AGL continues until 01 the following morning.
  let eveningHours = 4n,
    overnightHours = 0n
  if ('peakWindow' in p) {
    const from = Number(p.peakWindow.from.slice(0, 2))
    const end = Number(p.peakWindow.until.slice(0, 2))
    const until = end < from ? end + 24 : end
    const overlap = (start: number) =>
      BigInt(Math.max(0, Math.min(start + 4, until) - Math.max(start, from)))
    eveningHours = overlap(16)
    overnightHours = overlap(24)
  }
  const peakDemand = (eveningDemand * eveningHours + overnightDemand * overnightHours) / 4n
  const peakTarget = (f.peakTarget * eveningHours + f.nightTarget * overnightHours) / 4n
  const otherDemand = overnightDemand + eveningDemand - peakDemand
  let remaining = f.needed - freeCharge
  let storedInput = f.solarCharge + freeCharge
  let paidCharge = 0n,
    paidCost = 0n
  // Prefer the cheaper refill. At equality avoid charging and losses.
  const topUp = (rate: bigint, room: bigint) => {
    if (!f.paid || rate * 400n >= peak * 361n) return
    const load = rate * 400n < night * 361n ? f.peakTarget + f.nightTarget : peakTarget
    const add = min(room, min(remaining, positive(inputFor(load) - storedInput)))
    paidCharge += add
    paidCost += add * rate
    storedInput += add
    remaining -= add
  }
  // The quote buys 10–15 after solar and the home. The 15–16 hour is peak.
  if (quoted) topUp(midday, f.tenTo11Room + f.room)
  const middayCharge = paidCharge
  // Dodo can also use 11–12 after household imports and PV.
  if (dodo) topUp(shoulder, f.shoulderRoom + f.room / 4n)
  if (v.family === 'free4' && shoulder < night) topUp(shoulder, f.shoulderRoom)
  topUp(night, f.nightRoom)
  if (v.family === 'free4' && shoulder >= night) topUp(shoulder, f.shoulderRoom)
  const delivered = outputFor(storedInput)
  const peakGrid = peakDemand - min(delivered, peakTarget)
  const otherGrid = otherDemand - positive(delivered - peakTarget)
  const purchases =
    (peakGrid * peak +
      otherGrid * night +
      paidCost +
      (before + excess) * shoulder +
      (house - excess) * midday) *
    purchaseFactor(v)
  return {
    freeHouse,
    freeCharge,
    paidCharge,
    delivered,
    purchases,
    timedUsage: { peakDemand, peakGrid, middayCharge },
  }
}
