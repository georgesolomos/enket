import { z } from 'zod'
import { solarSharerWindow } from './solar-sharer.ts'
import { displayAUD, priceUnits, scale } from '../billing/money.ts'
import { instant, referenceKey, type Offer, type ZeroheroVersion } from './terms.ts'

// Frozen pilot settings (README.md, Compatibility). The 2 kWh reserve
// and fixed 6 kW connection belong to this example only. A larger
// nameplate still matters for eligibility above the operating ceiling.
const pilot = {
  solarKW: 10,
  usableKWh: 32,
  reserveKWh: 2,
  inverterKW: 10,
  maxOperatingKW: 10,
  exportLimitKW: 10,
  importLimitKW: 6,
}

const size = z.number().positive().max(100).multipleOf(0.01)
const preference = z.enum(['ask', 'allow', 'decline']).default('ask')
// The 85% reward share is a scenario assumption for eligible days.
// It cannot determine whether the household receives the incentive.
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
  exportPair: z
    .tuple([referenceKey, referenceKey])
    .refine(([a, b]) => a !== b, 'Choose two different export plans')
    .optional(),
  keptKeys: z.array(referenceKey).default([]),
  starredKeys: z.array(referenceKey).default([]),
  sort: z.enum(['retailer', 'name', 'annual', 'summer', 'winter']).default('retailer'),
  allMatches: z.boolean().default(false),
  shortlistOnly: z.boolean().default(false),
  noVppOnly: z.boolean().default(false),
  freeHoursOnly: z.boolean().default(false),
  eveningBoostOnly: z.boolean().default(false),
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
/** Decision instant and household inputs. Ownership enables conditional examples only. */
export type HomeRequest = z.input<typeof request>
type Input = z.output<typeof request>

// Hundredths of kWh/kW/day. Illustrative city means, defaulting to Adelaide.
const sun = {
  Brisbane: [550, 506, 406, 365, 287, 259, 283, 357, 436, 489, 542, 563],
  Melbourne: [568, 516, 401, 274, 194, 149, 167, 214, 311, 428, 515, 576],
  Sydney: [536, 504, 392, 335, 254, 208, 241, 309, 416, 481, 553, 577],
  Adelaide: [631, 580, 466, 337, 240, 195, 215, 285, 393, 495, 569, 641],
}
// Historical repeating year, January to December, without a leap day.
export const days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
// With 95% efficiency on each conversion, every 400 AC input units
// yield 361 output units. Keep both factors in the common scale.
export const retained = 361n
const supplied = 400n

/** Compare exact price units per AC kWh, including both storage losses.
 * A tie leaves energy for direct use or sale. */
export function worthStoring(costNow: bigint, valueLater: bigint) {
  return costNow * supplied < valueLater * retained
}

/**
 * Integer units per AC kWh. Preserve hundredths in sizes, generation and
 * shares, then both directions of the 361/400 round trip and percentage
 * discounts without intermediate rounding.
 */
export const kWh = 1_000_000n * retained * supplied * 100n

// Pilot load in audit/sapn/README.md. The midday load is uniform
// over 11:00–15:00. The later loads cover 16:00–20:00 and 00:00–04:00.
export const winterMiddayKW = 4.7
const eveningDemand = 8n * kWh
const overnightDemand = 4n * kWh
export const laterDemand = eveningDemand + overnightDemand
const energy = (n: number) => (BigInt(Math.round(n * 100)) * kWh) / 100n

/** Keep both limits in the same integer scale so rounding cannot move a threshold. */
export const min = (a: bigint, b: bigint) => (a < b ? a : b)
const positive = (a: bigint) => (a > 0n ? a : 0n)
/** AC input needed for a given AC output at 95% efficiency each way, in scaled kWh. */
export const inputFor = (delivered: bigint) => (delivered * supplied) / retained
/** AC energy delivered after charging and discharging, in scaled kWh. */
export const outputFor = (input: bigint) => (input * retained) / supplied
/** Convert a scaled energy total to mean daily kWh over a positive day count. */
export const quantity = (value: bigint, count: number) => displayAUD(value, kWh * BigInt(count), 12)
/** Format an exact cost as decimal AUD, optionally averaged over a positive day count. */
export const aud = (value: bigint, count = 1) =>
  displayAUD(value, kWh * scale * 10n * BigInt(count), 12)

/**
 * Apply example sizes only for installed systems. A default strategy can
 * model conditional actions but cannot grant consent or site permission.
 */
export function example(input: Input) {
  const { home } = input
  const solarKW = home.solar ? (home.solarKW ?? pilot.solarKW) : 0
  const usableKWh = home.battery ? (home.usableKWh ?? pilot.usableKWh) : 0
  const inverterKW = home.inverterKW ?? pilot.inverterKW
  return {
    solarKW,
    usableKWh,
    reserveKWh: Math.min(pilot.reserveKWh, usableKWh),
    inverterKW,
    inverterOperatingKW: Math.min(inverterKW, pilot.maxOperatingKW),
    exportLimitKW: pilot.exportLimitKW,
    importLimitKW: pilot.importLimitKW,
    efficiencyEachWay: 0.95,
    strategy: home.battery ? input.strategy : null,
    gridCharging: input.gridCharging,
    storedSales: input.storedSales,
    vpp: input.vpp,
    retailerControl: input.retailerControl,
  }
}

export type Settings = ReturnType<typeof example> & { solarCity?: keyof typeof sun }

/**
 * Explain why the owner or strategy rules out selling stored solar. A null result leaves
 * site and retailer permission unresolved.
 */
export function storedSaleVeto(settings: Settings) {
  if (settings.storedSales === 'decline') return 'declined'
  if (settings.strategy === 'set-and-forget') return 'set-and-forget'
  return null
}

function offeredForSale(settings: Settings, available: bigint) {
  if (storedSaleVeto(settings)) return 0n
  return settings.strategy === 'maximise-earnings' ? available : available / 2n
}

/**
 * Model one repeating day in the zero-based month. Reserve solar for evening
 * and overnight demand before offering surplus. Grid refills serve the home only.
 * All energy quantities use the integer kWh scale. Power inputs are in kW.
 * sharedSaleSlots counts half-hours sharing the inverter with evening load.
 */
export function household(
  settings: Settings,
  month: number,
  sharedSaleSlots = 4,
  middayKW?: number,
) {
  if (!Number.isInteger(month) || month < 0 || month >= 12) throw Error('Invalid solar month')
  const winter = month >= 3 && month <= 8
  const monthlyYield = sun[settings.solarCity ?? 'Adelaide'][month]!
  const production = (energy(settings.solarKW) * BigInt(monthlyYield)) / 100n
  const load = energy(middayKW ?? (winter ? winterMiddayKW : 1))
  const inverter = energy(settings.inverterOperatingKW)
  const connection = energy(settings.importLimitKW)

  // Four midday hours get 80% of winter or 60% of summer generation.
  // Each remaining shoulder hour gets 10%, before inverter clipping.
  const pv = min(inverter, (production * (winter ? 20n : 15n)) / 100n)
  const shoulderPV = min(inverter, production / 10n)
  const imports = positive(load - pv)
  const surplus = positive(pv - load) * 4n + shoulderPV * (winter ? 2n : 4n)

  const capacity = energy(settings.usableKWh) - energy(settings.reserveKWh)
  const inputRoom = (capacity * 20n) / 19n
  const gridRoom = min(inverter, connection)
  const peakTarget = min(eveningDemand, 4n * inverter)
  const nightTarget = min(overnightDemand, 4n * inverter)
  const target = min(inputRoom, inputFor(peakTarget + nightTarget))
  const solarCharge = min(surplus, target)
  const canCharge = settings.gridCharging !== 'decline' && target > solarCharge

  // The three-hour sale shares the inverter with 2 kW of demand until
  // 20:00. SolarMax may move the timer by half an hour.
  const limit = energy(settings.exportLimitKW)
  const saleRoom =
    (BigInt(sharedSaleSlots) * min(limit, positive(inverter - 2n * kWh)) +
      BigInt(6 - sharedSaleSlots) * min(limit, inverter)) /
    2n
  const available = min(saleRoom, outputFor(min(surplus - solarCharge, inputRoom - solarCharge)))
  const offered = offeredForSale(settings, available)

  // Without shoulder generation both hours are clear. Winter PV ends at 15:00.
  let unusedShoulderHours = winter ? 1n : 0n
  if (shoulderPV === 0n) unusedShoulderHours = 2n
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
    // In the model, surplus solar precludes a simultaneous grid refill.
    tenTo11Room: shoulderPV === 0n ? gridRoom : 0n,
    shoulderRoom: gridRoom * unusedShoulderHours,
    nightRoom: gridRoom * 2n,
    paid: settings.strategy !== 'set-and-forget',
  }
}
type Day = ReturnType<typeof household>

/** Assume uniform demand across the four hours from 11:00 to 15:00. */
export const hourlyHouse = (f: Day) => f.midday / 4n

/**
 * Allocate demand and charging room to a local half-hour from 10:00 to 16:00. Slots count
 * from midnight so a shifted tariff can reuse the same load profile.
 */
export function middaySlot(sample: Day, slot: number) {
  // Only the eight half-hours from 11:00 to 15:00 share midday demand.
  const first = 11 * 2
  const until = 15 * 2
  if (slot >= first && slot < until) {
    return { house: sample.midday / 8n, room: sample.room / 8n }
  }
  const { tenTo11Room, shoulderRoom } = sample
  const room = slot < first ? tenTo11Room : shoulderRoom - tenTo11Room
  return { house: 0n, room: room / 2n }
}

/**
 * Multiply scaled AC energy by a validated AUD/kWh rate without the import uplift.
 */
export function creditFor(direct: bigint, price: string) {
  return direct * priceUnits(price)! * 10n
}

/**
 * Use full coverage of the 8 kWh evening load as a conservative test for the reward. This
 * avoids guessing how the retailer treats an exact hourly threshold. A disabled reward
 * earns zero. Missing terms leave a potential reward unpriced.
 */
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

/**
 * Value the specified number of days at the applicable supply rate. A missing rate leaves
 * the amount unknown even if the home buys no energy.
 */
export function supplyFor(v: Offer, count: number) {
  return v.supplyAUD === null
    ? null
    : priceUnits(v.supplyAUD)! * kWh * purchaseFactor(v) * BigInt(count)
}

/**
 * Give household imports first claim on a known allowance so a battery refill cannot
 * displace them. Use the same energy unit for all quantities.
 */
export function firstTier(limit: bigint, house: bigint, opportunity: bigint) {
  const freeHouse = min(house, limit)
  return { freeHouse, freeCharge: min(opportunity, limit - freeHouse) }
}

/**
 * Return zero for a plan without free hours. If a window exists, keep unknown terms
 * distinct from a zero allowance. A missing limit matters only when the home or battery
 * could use it.
 */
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

/**
 * Use the reviewed daily entitlement only within its local date range. A null result
 * leaves the caller to check any independently listed tier.
 */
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

type DailyOffer = Exclude<Offer, { family: 'solarmax' }>
type PurchaseRates = NonNullable<DailyOffer['purchases']>

// A fully solar-supplied day needs no purchase price. The standing offer
// still needs reviewed annual blocks and the GreenPower option.
function canPriceWithoutImports(offer: DailyOffer, sample: Day, delivered: bigint) {
  if (sample.midday !== 0n || delivered !== laterDemand) return false
  if (offer.family === 'agl-rewards') return true
  return offer.family === 'agl-standing' && offer.annualBlocks && offer.greenPower
}

function dailyLimit(offer: DailyOffer, assumeDailyTier: boolean, localDate: string) {
  // Validated purchase rates require the corresponding tariff window.
  switch (offer.family) {
    case 'free4':
      return offer.fairUseExampleKWh
    case 'zerohero':
      return assumeDailyTier ? offer.noonWindow!.listedDailyKWh : null
    case 'four4free':
      return offer.freeWindow!.listedDailyKWh
    case 'dodo':
      // Outside the determination only an independently listed tier can apply.
      return dodoAllowance(offer, localDate)?.dailyKWh ?? offer.freeWindow!.listedDailyKWh
    default:
      return null
  }
}

function excessPrice(offer: DailyOffer) {
  if (offer.family === 'zerohero') return offer.noonWindow?.excessAUDPerKWh
  if (offer.family === 'dodo' || offer.family === 'four4free')
    return offer.freeWindow?.excessAUDPerKWh
  return null
}

function middayAllocation(
  offer: DailyOffer,
  sample: Day,
  assumeDailyTier: boolean,
  localDate: string,
) {
  // The four identical midday hours begin at 11. Noon plans buy the
  // first hour at shoulder price and share only the last three.
  const noon = offer.family === 'zerohero' || offer.family === 'dodo'
  const before = noon ? hourlyHouse(sample) : 0n
  const room = noon ? (sample.room * 3n) / 4n : sample.room
  const listedTier = noon || offer.family === 'four4free'
  const limit = dailyLimit(offer, assumeDailyTier, localDate)

  const house = sample.midday - before
  const excess = limit === null ? 0n : positive(house - energy(limit))
  let excessCost = 0n
  if (excess > 0n) {
    const rate = excessPrice(offer)
    if (rate == null) return { hold: 'unknown-excess' } as const
    excessCost = excess * priceUnits(rate)!
  }

  const window = sharedWindow(
    listedTier || offer.family === 'free4',
    limit === null ? null : energy(limit),
    house - excess,
    min(sample.needed, room),
  )
  if (window.hold === 'missing-fair-use' && listedTier)
    return { hold: 'daily-tier-unconfirmed' } as const
  if (window.hold) return window
  return { ...window, before, excessCost, house: house - excess }
}

function purchaseRates(prices: PurchaseRates) {
  const quoted = 'oneTo6' in prices
  const peak = priceUnits(prices.peak)!
  const night = priceUnits(quoted ? prices.oneTo6 : prices.midnightTo6)!
  const midday = priceUnits(prices.midday)!
  const shoulder = quoted ? midday : priceUnits(prices.shoulder)!
  return { quoted, peak, night, midday, shoulder }
}

function peakOverlap(prices: PurchaseRates, sample: Day) {
  // Split both uniform four-hour loads and their inverter-limited targets.
  // Origin starts at 17, AGL continues until 01 the following morning.
  let eveningHours = 4n,
    overnightHours = 0n
  if ('peakWindow' in prices) {
    const from = Number(prices.peakWindow.from.slice(0, 2))
    const end = Number(prices.peakWindow.until.slice(0, 2))
    const until = end < from ? end + 24 : end
    const overlap = (start: number) =>
      BigInt(Math.max(0, Math.min(start + 4, until) - Math.max(start, from)))
    eveningHours = overlap(16)
    overnightHours = overlap(24)
  }
  const peakDemand = (eveningDemand * eveningHours + overnightDemand * overnightHours) / 4n
  const peakTarget = (sample.peakTarget * eveningHours + sample.nightTarget * overnightHours) / 4n
  const otherDemand = overnightDemand + eveningDemand - peakDemand
  return { peakDemand, peakTarget, otherDemand }
}

/**
 * Refill only when buying now beats the avoided purchase after both losses.
 * At equality, buy later. Cheaper energy can cover overnight use as well.
 */
function paidRefills(
  offer: DailyOffer,
  sample: Day,
  rates: ReturnType<typeof purchaseRates>,
  freeCharge: bigint,
  peakTarget: bigint,
) {
  const { quoted, peak, night, shoulder, midday } = rates
  let remaining = sample.needed - freeCharge
  let storedInput = sample.solarCharge + freeCharge
  let paidCharge = 0n
  let paidCost = 0n

  const topUp = (rate: bigint, room: bigint) => {
    if (!sample.paid || !worthStoring(rate, peak)) return
    const coversNight = worthStoring(rate, night)
    const bothTargets = sample.peakTarget + sample.nightTarget
    const load = coversNight ? bothTargets : peakTarget
    const add = min(room, min(remaining, positive(inputFor(load) - storedInput)))
    paidCharge += add
    paidCost += add * rate
    storedInput += add
    remaining -= add
  }
  // The quote buys 10–15 after solar and the home. The 15–16 hour is peak.
  if (quoted) topUp(midday, sample.tenTo11Room + sample.room)
  const middayCharge = paidCharge
  // Dodo can also use 11–12 after household imports and PV.
  if (offer.family === 'dodo') topUp(shoulder, sample.shoulderRoom + sample.room / 4n)

  // Free 4 uses the cheaper refill first. Night wins a tie.
  const free4 = offer.family === 'free4'
  if (free4 && shoulder < night) topUp(shoulder, sample.shoulderRoom)
  topUp(night, sample.nightRoom)
  if (free4 && shoulder >= night) topUp(shoulder, sample.shoulderRoom)
  return { storedInput, paidCharge, paidCost, middayCharge }
}

/**
 * Price general use on one representative day at the local decision date.
 * A hold leaves purchases unknown. Preserve exact energy and price units
 * until seasonal aggregation so that a marginal refill can change the pick.
 */
export function day(offer: DailyOffer, sample: Day, assumeDailyTier: boolean, localDate: string) {
  if (!offer.purchases) {
    const delivered = outputFor(sample.solarCharge)
    if (canPriceWithoutImports(offer, sample, delivered))
      return { freeHouse: 0n, freeCharge: 0n, paidCharge: 0n, delivered, purchases: 0n }
    return { hold: 'import-terms' } as const
  }
  const allocation = middayAllocation(offer, sample, assumeDailyTier, localDate)
  if (allocation.hold) return { hold: allocation.hold } as const
  const { freeHouse, freeCharge, before, house, excessCost } = allocation
  const { peakDemand, peakTarget, otherDemand } = peakOverlap(offer.purchases, sample)
  const rates = purchaseRates(offer.purchases)
  const { storedInput, paidCharge, paidCost, middayCharge } = paidRefills(
    offer,
    sample,
    rates,
    freeCharge,
    peakTarget,
  )
  const { peak, night, shoulder, midday } = rates
  const delivered = outputFor(storedInput)
  const peakGrid = peakDemand - min(delivered, peakTarget)
  const otherGrid = otherDemand - positive(delivered - peakTarget)
  const purchases =
    (peakGrid * peak +
      otherGrid * night +
      paidCost +
      before * shoulder +
      excessCost +
      house * midday) *
    purchaseFactor(offer)
  return {
    freeHouse,
    freeCharge,
    paidCharge,
    delivered,
    purchases,
    timedUsage: { peakDemand, peakGrid, middayCharge },
  }
}
