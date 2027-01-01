import { solarSharerPeriod } from './solar-sharer.ts'
import { schedule, solarMaxDay } from './solarmax.ts'
import { refill } from './adjusted.ts'
import { solarSale } from './sales.ts'
import type { Offer } from './terms.ts'
import {
  inputFor,
  dodoAllowance,
  kWh,
  creditFor,
  supplyFor,
  day,
  days,
  lowImportReward,
  min,
  type Settings,
  household,
  hourlyHouse,
  type request as requestSchema,
} from './day.ts'

type Sample = ReturnType<typeof household>
type Request = ReturnType<typeof requestSchema.parse>
type Month = { sample: Sample; weight: bigint }

/**
 * Shared inputs for all offers in one comparison. The decision instant (ms)
 * determines the Adelaide date. Samples run from January through December.
 */
export type RecurringContext = {
  at: number
  date: string
  request: Request
  settings: Settings
  samples: Sample[]
}

type ExportRate =
  | { price: null; reason: string }
  | { price: string; reason: null; assumption?: string }

type Pricing = RecurringContext & {
  credit: ExportRate
  percent: number | null
  exclusions: string[]
}

function timedRate(
  retailer: Extract<Offer['retailer'], { basis: 'timed' }>,
  date: string,
): ExportRate {
  if ('applies' in retailer) {
    const dates = retailer.applies
    if (!dates || date < dates.from || date > dates.through)
      return { price: null, reason: 'retailer-applicability' }
  }
  const price = retailer.outsideAUDPerKWh
  if (price === null) return { price: null, reason: 'daytime-price' }
  if ('listedOutside' in retailer)
    return { price, assumption: 'all-other-hours-from-wording', reason: null }
  return { price, reason: null }
}

/**
 * Resolve the direct export rate in AUD/kWh on the local decision date.
 * Only the two reviewed standing families can use an undated listed price.
 * Dodo checks nameplate capacity even when the inverter runs below its rating.
 */
function directExportRate(offer: Offer, date: string, settings: Settings): ExportRate {
  const { retailer } = offer
  if (retailer.basis === 'timed') return timedRate(retailer, date)
  if (retailer.basis === 'unresolved') return { price: null, reason: retailer.reason }
  if (retailer.basis === 'listed') {
    const dates = retailer.applies
    const allowsUndated = offer.family === 'anytime' || offer.family === 'agl-standing'
    if (dates ? date < dates.from || date > dates.through : !allowsUndated)
      return { price: null, reason: 'retailer-applicability' }
  }
  if (retailer.audPerKWh === null) return { price: null, reason: 'missing-price' }
  if (offer.family === 'dodo') {
    const limits = offer.creditLimits
    if (!limits) return { price: null, reason: 'credit-limits-unconfirmed' }
    if (settings.solarKW > limits.panelsKW) return { price: null, reason: 'panel-limit' }
    if (settings.inverterKW > limits.inverterKW) return { price: null, reason: 'inverter-limit' }
  }
  return { price: retailer.audPerKWh, reason: null }
}

function paymentPercent(offer: Offer, payment: Request['payment']) {
  if (offer.family !== 'four4free' || !payment.payOnTime) return 0
  const { onTimePercent, additionalOnTimeDebitPercent } = offer.payment
  const extra = payment.directDebit ? additionalOnTimeDebitPercent : 0
  return onTimePercent === null || extra === null ? null : onTimePercent + extra
}

// Zero-based month indices. Use representative daylight and standard time
// offsets for the repeating days, keeping the same clock for sales and imports.
const seasons = {
  summer: { months: [9, 10, 11, 0, 1, 2], timerDate: '2027-01-15' },
  winter: { months: [3, 4, 5, 6, 7, 8], timerDate: '2027-07-15' },
} as const

type PurchasePlan = {
  timer: ReturnType<typeof schedule> | null
  priceDay: (sample: Sample) => ReturnType<typeof day | typeof refill | typeof solarMaxDay>
}

function purchasePlan(
  offer: Offer,
  timerDate: string,
  { request, date }: RecurringContext,
): PurchasePlan {
  if (offer.family === 'solarmax') {
    const timer = schedule(request.solarMaxClock, timerDate)
    return { timer, priceDay: (sample: Sample) => solarMaxDay(offer, sample, timer) }
  }
  if ('importBasis' in offer)
    return { timer: null, priceDay: (sample: Sample) => refill(offer, sample) }
  return {
    timer: null,
    priceDay: (sample: Sample) => day(offer, sample, request.zerohero.assumeDailyTier, date),
  }
}

/**
 * Weight each representative day by its days in the month. Unpriced adjusted
 * imports can still yield a physical refill. A missing day's energy balance
 * prevents reporting the seasonal mean even if other months were priced.
 */
function seasonalPurchases(
  offer: Offer,
  months: Month[],
  priceDay: PurchasePlan['priceDay'],
  { exclusions, request }: Pricing,
) {
  const holds = new Set(exclusions)
  const adjusted = 'importBasis' in offer
  if (adjusted) holds.add(offer.importBasis === 'adjusted' ? 'adjusted-imports' : 'import-terms')
  let missingFlows = exclusions.length > 0
  let purchases = 0n
  let reward: bigint | null = 0n
  const flows = {
    freeHouse: 0n,
    freeCharge: 0n,
    paidCharge: 0n,
    delivered: 0n,
    peakDemand: 0n,
    peakGrid: 0n,
    middayCharge: 0n,
    beforeNoonHouse: 0n,
  }

  for (const { sample, weight } of months) {
    if (offer.family === 'dodo') flows.beforeNoonHouse += hourlyHouse(sample) * weight
    const usage = priceDay(sample)
    if (usage.hold) {
      missingFlows = true
      holds.add(usage.hold)
      continue
    }
    flows.freeHouse += usage.freeHouse * weight
    flows.freeCharge += usage.freeCharge * weight
    flows.delivered += usage.delivered * weight
    if ('timedUsage' in usage) {
      flows.middayCharge += usage.timedUsage.middayCharge * weight
      flows.peakDemand += usage.timedUsage.peakDemand * weight
      flows.peakGrid += usage.timedUsage.peakGrid * weight
    }
    if ('purchases' in usage) {
      flows.paidCharge += usage.paidCharge * weight
      purchases += usage.purchases * weight
    }
    if (offer.family === 'zerohero' && reward !== null) {
      const served = min(usage.delivered, sample.peakTarget)
      const dailyReward = lowImportReward(served, offer.lowImport, request.zerohero.rewardPercent)
      if (dailyReward === null) {
        holds.add('low-import-reward')
        reward = null
      } else reward += dailyReward * weight
    }
  }
  return {
    ...flows,
    holds,
    missingFlows,
    reward: missingFlows ? null : reward,
    purchases: adjusted || missingFlows ? null : purchases,
  }
}

/**
 * A home exporting nothing earns zero even without a price. For positive
 * exports a missing AUD/kWh rate leaves only the energy quantity available.
 */
function directExportCredit(exported: bigint, rate: ExportRate) {
  if (exported === 0n) return 0n
  if (rate.price === null) return null
  return creditFor(exported, rate.price)
}

/**
 * Price sales independently of imports. An unknown evening sale can change
 * how much solar remains for direct export, so it holds both sale amounts.
 */
function seasonalSales(offer: Offer, months: Month[], { exclusions, request, credit }: Pricing) {
  const { retailer } = offer
  const saleHolds = new Set(exclusions)
  let direct = 0n
  let available = 0n
  let stored = 0n
  let evening = 0n
  for (const { sample, weight } of months) {
    if (retailer.basis !== 'timed') {
      direct += sample.direct * weight
      continue
    }
    available += sample.available * weight
    if (sample.offered > 0n && credit.reason === 'retailer-applicability') {
      saleHolds.add(credit.reason)
      continue
    }
    const sale = solarSale(retailer, sample, request.zerohero.eveningIncentive)
    if ('hold' in sale) {
      saleHolds.add(sale.hold)
      continue
    }
    direct += sale.direct * weight
    stored += sale.sold * weight
    evening += sale.credit * weight
  }

  const daytime = directExportCredit(direct, credit)
  const exports = saleHolds.size || daytime === null ? null : daytime + evening
  // Displaced credit values the solar input before round-trip losses.
  const showDisplaced = 'pricing' in retailer || offer.family === 'solarmax'
  const displaced =
    showDisplaced && !saleHolds.size ? directExportCredit(inputFor(stored), credit) : null
  return { saleHolds, direct, available, stored, evening, daytime, displaced, exports }
}

/**
 * Apply payment percentages to the same unrounded gross charges, including
 * paid refills. A credit or reward never reduces the discount base.
 */
function netCost(
  { purchases, reward }: ReturnType<typeof seasonalPurchases>,
  { exports }: ReturnType<typeof seasonalSales>,
  supply: bigint | null,
  percent: number | null,
) {
  if (purchases === null || supply === null || percent === null)
    return { discount: null, total: null }
  const gross = purchases + supply
  const discount = (gross * BigInt(percent)) / 100n
  if (exports === null || reward === null) return { discount, total: null }
  return { discount, total: gross - discount - exports - reward }
}

function season(offer: Offer, period: keyof typeof seasons, pricing: Pricing) {
  const { months, timerDate } = seasons[period]
  const { timer, priceDay } = purchasePlan(offer, timerDate, pricing)
  const count = months.reduce<number>((sum, month) => sum + days[month]!, 0)
  const excluded = pricing.exclusions.length > 0
  const examples: Month[] = []
  const activeMonths = excluded ? [] : months
  for (const month of activeMonths) {
    const sample =
      timer && timer.sharedSaleSlots !== 4
        ? household(pricing.settings, month, timer.sharedSaleSlots)
        : pricing.samples[month]!
    examples.push({ sample, weight: BigInt(days[month]!) })
  }

  const imports = seasonalPurchases(offer, examples, priceDay, pricing)
  const sales = seasonalSales(offer, examples, pricing)
  const supply = excluded ? null : supplyFor(offer, count)
  const { percent, credit } = pricing
  const net = netCost(imports, sales, supply, percent)

  // The order of these reasons determines which missing term the household sees first.
  const holds = new Set(imports.holds)
  if (offer.supplyAUD === null) holds.add('missing-supply')
  for (const reason of sales.saleHolds) holds.add(reason)
  if (sales.daytime === null && credit.reason !== null) holds.add(credit.reason)
  if (percent === null) holds.add('payment-terms')
  return { count, timer, excluded, examples, ...imports, supply, ...sales, ...net, holds }
}

// This comparison needs 365 days of offer coverage from the decision
// instant. Inclusive credit dates need only reach the start of day 365.
const dayMs = 86_400_000
const yearMs = 365 * dayMs
const lastDayOffset = yearMs - dayMs

/**
 * Listed credit dates include their final local day. Only homes exporting
 * solar depend on the rate lasting through day 365 of this comparison.
 */
function creditEndsEarly(retailer: Offer['retailer'], { date, samples, credit }: Pricing) {
  if (credit.price === null || !('applies' in retailer)) return false
  const dates = retailer.applies
  if (!dates || dates === 'revision') return false
  const lastDay = new Date(Date.parse(date) + lastDayOffset).toISOString().slice(0, 10)
  return dates.through < lastDay && samples.some((sample) => sample.direct > 0n)
}

// The frozen adapter emits 24 or null. Regional terms also admit smaller
// reviewed tiers. Check only months actually exposed after the uplift ends.
function needsExpiredAllowance(offer: Offer, { date, samples }: Pricing) {
  if (offer.family !== 'dodo') return false
  const window = dodoAllowance(offer, date)
  if (!window || window.retailerDailyKWh === null) return false
  if (window.retailerDailyKWh >= window.dailyKWh) return false

  const listed = BigInt(window.retailerDailyKWh) * kWh
  const last = Date.parse(date) + lastDayOffset
  const next = new Date(Date.parse(solarSharerPeriod.through) + dayMs)
  while (next.getTime() <= last) {
    const use = day(offer, samples[next.getUTCMonth()]!, true, date)
    if (!use.hold && use.freeHouse + use.freeCharge > listed) return true
    next.setUTCMonth(next.getUTCMonth() + 1)
  }
  return false
}

/**
 * Calculate unrounded totals for the two repeating seasons and a 365-day
 * comparison. Energy uses the integer kWh scale in day.ts and money uses
 * the scale consumed by aud(). A null total carries reasons in holds.
 *
 * Exclusions prevent household calculations. An annual-only hold, such as
 * unpriced controlled load, preserves the general-use seasonal examples.
 */
export function recurringCosts(
  offer: Offer,
  context: RecurringContext,
  exclusions: string[],
  annualHolds: string[],
) {
  const { request, at, date, settings } = context
  const percent = paymentPercent(offer, request.payment)
  const credit = directExportRate(offer, date, settings)
  const pricing = { ...context, credit, percent, exclusions }
  const summer = season(offer, 'summer', pricing)
  const winter = season(offer, 'winter', pricing)
  const holds = new Set([...summer.holds, ...winter.holds, ...annualHolds])
  if ('effectiveTo' in offer && offer.effectiveTo && Date.parse(offer.effectiveTo) < at + yearMs)
    holds.add('offer-end')
  if (creditEndsEarly(offer.retailer, pricing)) holds.add('retailer-end')
  if (!holds.size && needsExpiredAllowance(offer, pricing)) holds.add('solar-sharer-end')
  const annual =
    holds.size || summer.total === null || winter.total === null
      ? null
      : summer.total + winter.total
  return { summer, winter, annual, holds, percent, credit }
}
