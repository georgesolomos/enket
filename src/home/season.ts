import { schedule, solarMaxDay } from './solarmax.ts'
import { refill } from './adjusted.ts'
import { solarSale } from './sales.ts'
import type { Offer } from './catalogue.ts'
import {
  inputFor,
  creditFor,
  supplyFor,
  day,
  days,
  lowImportReward,
  min,
  type Settings,
  household,
  hourlyHouse,
  type request,
} from './day.ts'

function retailer(v: Offer, date: string, settings: Settings) {
  const r = v.retailer
  if (
    r.basis === 'timed' &&
    'applies' in r &&
    (!r.applies || date < r.applies.from || date > r.applies.through)
  )
    return { price: null, reason: 'retailer-applicability' }
  if (r.basis === 'timed')
    return {
      price: r.outsideAUDPerKWh,
      ...('listedOutside' in r && r.outsideAUDPerKWh !== null
        ? { assumption: 'all-other-hours-from-wording' }
        : {}),
      reason: r.outsideAUDPerKWh === null ? 'daytime-price' : null,
    }
  if (r.basis === 'unresolved') return { price: null, reason: r.reason }
  if (r.basis === 'listed') {
    const undated = v.family === 'anytime' || v.family === 'agl-standing'
    if (r.applies ? date < r.applies.from || date > r.applies.through : !undated)
      return { price: null, reason: 'retailer-applicability' }
    if (r.audPerKWh === null) return { price: null, reason: 'missing-price' }
  }
  if (v.family === 'dodo') {
    if (!v.creditLimits) return { price: null, reason: 'credit-limits-unconfirmed' }
    if (settings.solarKW > v.creditLimits.panelsKW) return { price: null, reason: 'panel-limit' }
    if (settings.inverterKW > v.creditLimits.inverterKW)
      return { price: null, reason: 'inverter-limit' }
  }
  return { price: r.audPerKWh, reason: null }
}

type Sample = ReturnType<typeof household>
type Request = ReturnType<typeof request.parse>

function paymentPercent(v: Offer, payment: Request['payment']) {
  if (v.family !== 'four4free' || !payment.payOnTime) return 0
  const { onTimePercent, additionalOnTimeDebitPercent } = v.payment
  const extra = payment.directDebit ? additionalOnTimeDebitPercent : 0
  return onTimePercent === null || extra === null ? null : onTimePercent + extra
}

function purchasesForDay(
  v: Offer,
  f: Sample,
  timer: ReturnType<typeof schedule> | null,
  assumeDailyTier: boolean,
  date: string,
): ReturnType<typeof day | typeof refill | typeof solarMaxDay> {
  if ('importBasis' in v) return refill(v, f)
  if (v.family === 'solarmax') return solarMaxDay(v, f, timer!)
  return day(v, f, assumeDailyTier, date)
}

export type RecurringContext = {
  at: number
  date: string
  q: Request
  settings: Settings
  samples: Sample[]
}
type Pricing = RecurringContext & {
  credit: ReturnType<typeof retailer>
  percent: number | null
  exclusions: string[]
}

function season(v: Offer, period: 'summer' | 'winter', pricing: Pricing) {
  const { samples, date, settings, credit, percent, exclusions, q } = pricing
  const benefits = q.zerohero
  const summer = period === 'summer'
  const months = summer ? [9, 10, 11, 0, 1, 2] : [3, 4, 5, 6, 7, 8]
  // Representative daylight and standard time offsets for repeating days.
  const timer =
    v.family === 'solarmax' ? schedule(q.solarMaxClock, summer ? '2027-01-15' : '2027-07-15') : null
  const shifted = timer && timer.sharedSaleSlots !== 4
  const count = months.reduce((sum, m) => sum + days[m]!, 0)
  const adjusted = 'importBasis' in v
  const seller = v.retailer
  const timed = seller.basis === 'timed'
  const hero = v.family === 'zerohero'
  const excluded = exclusions.length > 0
  const holds = new Set(exclusions)
  if (adjusted) holds.add(v.importBasis === 'adjusted' ? 'adjusted-imports' : 'import-terms')
  let peakDemand = 0n,
    peakGrid = 0n,
    middayCharge = 0n
  let beforeNoonHouse = 0n
  let freeHouse = 0n,
    freeCharge = 0n,
    paidCharge = 0n,
    delivered = 0n,
    purchases = 0n
  let direct = 0n,
    stored = 0n,
    evening = 0n,
    available = 0n
  let reward = 0n
  let missingReward = false
  let missingFlows = excluded
  const saleHolds = new Set(exclusions)
  for (const m of months) {
    if (excluded) break
    const f = shifted ? household(settings, m, timer.sharedSaleSlots) : samples[m]!
    const n = BigInt(days[m]!)
    if (timed) {
      available += f.available * n
      const sale =
        f.offered > 0n && credit.reason === 'retailer-applicability'
          ? { hold: credit.reason }
          : solarSale(seller, f, benefits.eveningIncentive)
      if ('hold' in sale) saleHolds.add(sale.hold)
      else {
        direct += sale.direct * n
        stored += sale.sold * n
        evening += sale.credit * n
      }
    } else direct += f.direct * n
    if (v.family === 'dodo') beforeNoonHouse += hourlyHouse(f) * n
    const d = purchasesForDay(v, f, timer, benefits.assumeDailyTier, date)
    if (d.hold) {
      missingFlows = true
      holds.add(d.hold)
      continue
    }
    if ('timedUsage' in d) {
      middayCharge += d.timedUsage.middayCharge * n
      peakDemand += d.timedUsage.peakDemand * n
      peakGrid += d.timedUsage.peakGrid * n
    }
    freeHouse += d.freeHouse * n
    freeCharge += d.freeCharge * n
    delivered += d.delivered * n
    if (hero) {
      const amount = lowImportReward(
        min(d.delivered, f.peakTarget),
        v.lowImport,
        benefits.rewardPercent,
      )
      if (amount === null) {
        missingReward = true
        holds.add('low-import-reward')
      } else reward += amount * n
    }
    if ('purchases' in d) {
      paidCharge += d.paidCharge * n
      purchases += d.purchases * n
    }
  }
  const supply = excluded ? null : supplyFor(v, count)
  if (v.supplyAUD === null) holds.add('missing-supply')
  for (const reason of saleHolds) holds.add(reason)
  const daytime =
    direct === 0n ? 0n : credit.price === null ? null : creditFor(direct, credit.price)
  if (daytime === null) holds.add(credit.reason!)
  const exports = saleHolds.size || daytime === null ? null : daytime + evening
  // Apply both conditional percentages to the same unrounded charges,
  // including paid refills. Credits and rewards never reduce that base.
  const gross = adjusted || missingFlows || supply === null ? null : purchases + supply
  if (percent === null) holds.add('payment-terms')
  const discount = gross === null || percent === null ? null : (gross * BigInt(percent)) / 100n
  const total =
    gross === null || discount === null || missingReward || exports === null
      ? null
      : gross - discount - exports - reward
  const displaced =
    saleHolds.size || !timed || !('pricing' in seller || timer)
      ? null
      : stored === 0n
        ? 0n
        : creditFor(inputFor(stored), credit.price!)
  return {
    count,
    timer,
    excluded,
    total,
    holds,
    saleHolds,
    missingFlows,
    peakDemand,
    peakGrid,
    middayCharge,
    beforeNoonHouse,
    freeHouse,
    freeCharge,
    paidCharge,
    delivered,
    direct,
    available,
    stored,
    evening,
    daytime,
    displaced,
    exports,
    reward: missingFlows || missingReward ? null : reward,
    discount,
    purchases: adjusted || missingFlows ? null : purchases,
    supply,
  }
}

export function recurringCosts(
  v: Offer,
  context: RecurringContext,
  exclusions: string[],
  annualHolds: string[],
) {
  const { q, at, date, settings, samples } = context
  const percent = paymentPercent(v, q.payment)
  const credit = retailer(v, date, settings)
  const pricing = { ...context, credit, percent, exclusions }
  const summer = season(v, 'summer', pricing)
  const winter = season(v, 'winter', pricing)
  const holds = new Set([...summer.holds, ...winter.holds, ...annualHolds])
  if ('effectiveTo' in v && v.effectiveTo && Date.parse(v.effectiveTo) < at + 365 * 86400000)
    holds.add('offer-end')
  const r = v.retailer
  if (
    (r.basis === 'listed' || (r.basis === 'timed' && 'applies' in r)) &&
    r.applies &&
    credit.price !== null &&
    samples.some((f) => f.direct > 0n) &&
    r.applies.through < new Date(Date.parse(date) + 364 * 86400000).toISOString().slice(0, 10)
  )
    holds.add('retailer-end')
  const annual = holds.size ? null : summer.total! + winter.total!
  return { summer, winter, annual, holds, percent, credit }
}
