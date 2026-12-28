import { subscriptionResult } from './subscription.ts'
import { datedResult } from './dated.ts'
import { schedule, solarMaxDay } from './solarmax.ts'
import { refill } from './adjusted.ts'
import { solarSale } from './sales.ts'
import {
  catalogue,
  release,
  type Catalogue,
  type Offer,
  type SeasonalVersion,
} from './catalogue.ts'
import {
  aud,
  creditFor,
  supplyFor,
  day,
  dodoAllowance,
  days,
  example,
  household,
  inputFor,
  lowImportReward,
  min,
  quantity,
  request,
  type HomeRequest,
} from './day.ts'

function retailer(v: Offer, date: string, settings: ReturnType<typeof example>) {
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

const held = (reasons: string[]) => ({ status: 'held' as const, reasons })
const indicative = (value: string) => ({ status: 'indicative' as const, value })
type Sample = ReturnType<typeof household>
type Settings = ReturnType<typeof request.parse>

function paymentPercent(v: Offer, payment: Settings['payment']) {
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

function season(
  v: Offer,
  samples: Sample[],
  period: 'summer' | 'winter',
  credit: ReturnType<typeof retailer>,
  exclusions: string[],
  q: Settings,
  percent: number | null,
  date: string,
) {
  const benefits = q.zerohero
  const summer = period === 'summer'
  const months = summer ? [9, 10, 11, 0, 1, 2] : [3, 4, 5, 6, 7, 8]
  // Representative daylight and standard time offsets for repeating days.
  const timer =
    v.family === 'solarmax' ? schedule(q.solarMaxClock, summer ? '2027-01-15' : '2027-07-15') : null
  const shifted = timer && timer.sharedSaleSlots !== 4 ? example(q) : null
  const count = months.reduce((sum, m) => sum + days[m]!, 0)
  const adjusted = 'importBasis' in v
  const seller = v.retailer
  const timed = seller.basis === 'timed'
  const singleWindow = 'pricing' in seller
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
    const f = shifted ? household(shifted, m, timer!.sharedSaleSlots) : samples[m]!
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
    if (v.family === 'dodo') beforeNoonHouse += (f.midday / 4n) * n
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
  const flow = (value: bigint) => (missingFlows ? null : quantity(value, count))
  return {
    total,
    summary: {
      days: count,
      ...(timer && v.family === 'solarmax'
        ? {
            adelaideWindows: {
              free: v.freeWindow ? timer.windows.free : null,
              evening: v.retailer.evening ? timer.windows.evening : null,
            },
          }
        : {}),
      ...(v.family === 'agl-rewards'
        ? {
            middayChargeKWh: flow(middayCharge),
            overnightChargeKWh: flow(paidCharge - middayCharge),
          }
        : {}),
      ...(v.family === 'origin' || v.family === 'agl-rewards'
        ? { peakDemandKWh: v.purchases ? flow(peakDemand) : null, peakGridKWh: flow(peakGrid) }
        : {}),
      ...(v.family === 'dodo' ? { beforeNoonHouseKWh: quantity(beforeNoonHouse, count) } : {}),
      freeHouseKWh: flow(freeHouse),
      freeChargeKWh: flow(freeCharge),
      paidChargeKWh: adjusted ? null : flow(paidCharge),
      deliveredKWh: flow(delivered),
      directSolarKWh: saleHolds.size ? null : quantity(direct, count),
      availableStoredSolarKWh: timed && !excluded ? quantity(available, count) : null,
      storedSolarKWh: timed && !saleHolds.size ? quantity(stored, count) : null,
      eveningCreditAUD: !timed
        ? null
        : saleHolds.size
          ? held([...saleHolds])
          : {
              ...indicative(aud(evening, count)),
              assumptions: hero
                ? [
                    'eligible-stored-solar',
                    benefits.eveningIncentive ? 'inclusive-incentive' : 'base-only',
                  ]
                : singleWindow
                  ? ['eligible-stored-solar', 'single-per-window']
                  : ['eligible-stored-solar', 'daily-tiers'],
            },
      ...(hero
        ? { lowImportRewardAUD: missingFlows || missingReward ? null : aud(reward, count) }
        : {}),
      ...(v.family === 'four4free'
        ? { paymentDiscountAUD: discount === null ? null : aud(discount, count) }
        : {}),
      purchasesAUD: adjusted || missingFlows ? null : aud(purchases, count),
      supplyAUD: supply === null ? null : aud(supply, count),
      ...(timer || singleWindow
        ? {
            daytimeCreditAUD: saleHolds.size || daytime === null ? null : aud(daytime, count),
            displacedCreditAUD: saleHolds.size
              ? null
              : stored === 0n
                ? '0'
                : aud(creditFor(inputFor(stored), credit.price!), count),
          }
        : {}),
      creditAUD: exports === null ? null : aud(exports, count),
      netAUD: total === null ? held([...holds]) : indicative(aud(total, count)),
    },
  }
}

function evaluate<T extends Offer>(
  v: T,
  samples: Sample[],
  at: number,
  date: string,
  q: Settings,
  settings: ReturnType<typeof example>,
) {
  const { home } = q
  const percent = paymentPercent(v, q.payment)
  const credit = retailer(v, date, settings)
  const adjusted = 'importBasis' in v
  const checks = ['meter', 'network-tariff', 'fees', 'export-origin', 'retailer-entitlement']
  const exclusions: string[] = []
  if ('requires' in v) {
    for (const item of v.requires) {
      if (item === 'solar' && !home.solar) exclusions.push('requires-solar')
      if (item === 'battery' && !home.battery) exclusions.push('requires-battery')
      if (item === 'ev') checks.push('requires-ev')
      if (item === 'existing-customer') checks.push('closed-to-new-customers')
    }
  }
  const summer = season(v, samples, 'summer', credit, exclusions, q, percent, date)
  const winter = season(v, samples, 'winter', credit, exclusions, q, percent, date)
  const holds = new Set<string>()
  for (const {
    summary: { netAUD },
  } of [summer, winter])
    if (netAUD.status === 'held') for (const reason of netAUD.reasons) holds.add(reason)
  if ('controlledLoad' in v && v.controlledLoad) holds.add('controlled-load')
  const checkAccess = (v.family === 'origin' || v.family === 'agl-rewards') && !home.solar
  if (checkAccess) holds.add('access-without-solar')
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
  if (adjusted)
    checks.push(
      'smart-meter',
      'direct-debit',
      'other-conditions',
      'stored-solar-rights',
      'daily-tiers',
      'market-adjustment',
    )
  if (v.family === 'zerohero')
    checks.push(
      'smart-meter',
      'new-customer',
      'retailer-control',
      'charging-pauses',
      'daily-vs-28-day',
      'stored-solar-rights',
      'evening-incentive',
      'low-import-reward',
      'reward-interactions',
    )
  if (v.family === 'four4free')
    checks.push(
      'smart-meter',
      'shared-free-window',
      'stored-solar-rights',
      'daily-vs-yearly',
      'daytime-export-gap',
      'on-time-direct-debit',
      'discount-stacking',
    )
  if (v.family === 'solarmax')
    checks.push(
      'smart-meter',
      'no-controlled-load',
      'clock-precedence',
      'contract-midnight',
      'shared-free-window',
      'overnight-access',
      'daily-tiers',
      'stored-solar-rights',
      'benefit-interactions',
      'gst-basis',
    )
  if (v.family === 'agl-rewards') {
    checks.push(
      'quote-at-address',
      'solar-battery',
      'digital-meter',
      'no-government-feed-in',
      'inverter-or-export-limit-per-phase',
      'stored-solar-rights',
    )
  }
  if (v.family === 'origin') {
    checks.push(
      'smart-meter',
      'net-metering',
      'no-premium-feed-in',
      'inverter-or-export-limit',
      'stored-solar-rights',
      'export-limits',
    )
  }
  if (checkAccess) checks.push('access-without-solar')
  if (v.family === 'origin' && v.controlledLoad && !v.circuit) checks.push('circuit-terms')
  if (v.family === 'dodo')
    checks.push(
      'smart-meter',
      'solar-sharer-opt-in',
      'shared-free-window',
      'small-solar-contract',
      'panel-limit',
      'inverter-limit',
    )
  if (v.family === 'flow-4free') checks.push('hourly-cap-wording', 'shared-free-window')
  if ('government' in v && v.government.length)
    checks.push('government-eligibility', 'scheme-combination')
  if ('controlledLoad' in v && v.controlledLoad) checks.push('controlled-load')
  if (v.family === 'free4') checks.push('fair-use')
  return {
    annual,
    winter: winter.total,
    result: {
      facts: v,
      ...(v.family === 'dodo' ? { solarSharer: dodoAllowance(v, date) } : {}),
      checks,
      eligibility: exclusions.length ? 'excluded' : 'needs-confirmation',
      exclusions,
      exportOrigin: r.basis === 'timed' ? 'stored-solar-and-direct' : 'direct-solar-only',
      ...(v.family === 'zerohero'
        ? { retailerControlPermission: 'unknown', rewardEligibility: 'unknown' }
        : {}),
      ...(v.family === 'four4free'
        ? { paymentDiscountPercent: percent, discountEligibility: 'unknown' }
        : {}),
      ...(v.family === 'agl-rewards' ? { assumedClock: 'LOCAL' } : {}),
      ...(v.family === 'solarmax'
        ? { assumedClock: q.solarMaxClock, resetAssumption: 'contract-midnight' }
        : {}),
      gridPermission: 'unknown',
      storedExportPermission: 'unknown',
      directSolarRate: credit,
      summer: summer.summary,
      winter: winter.summary,
      annualAUD: annual === null ? held([...holds]) : indicative(aud(annual)),
    },
  }
}

// Compare like circuits only. A general-use winter example can help inspect
// a controlled-load version without ever providing a whole-home annual pick.
function suggest(
  rows: ReturnType<typeof evaluate<SeasonalVersion>>[],
  circuit: 'yes' | 'no' | 'unsure',
) {
  const matches = rows.filter(
    (r) =>
      r.result.facts.family === 'free4' &&
      (circuit === 'unsure' || r.result.facts.controlledLoad === (circuit === 'yes')),
  )
  const general = matches.filter((r) => !r.result.facts.controlledLoad)
  const pool = general.length ? general : matches
  for (const period of ['annual', 'winter'] as const) {
    let best: bigint | null = null
    const keys: string[] = []
    for (const row of pool) {
      const cost = row[period]
      if (cost === null || (best !== null && cost > best)) continue
      if (best === null || cost < best) keys.length = 0
      keys.push(row.result.facts.key)
      best = cost
    }
    if (keys.length) return { period, keys }
  }
  return { period: 'review' as const, keys: [] }
}

export function compareHome(source: Catalogue, input: HomeRequest) {
  const c = catalogue.parse(source)
  const q = request.parse(input)
  const at = Date.parse(q.at)
  const parts = new Intl.DateTimeFormat('en-AU', {
    timeZone: 'Australia/Adelaide',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(at)
  const date = ['year', 'month', 'day'].map((k) => parts.find((p) => p.type === k)!.value).join('-')
  const settings = example(q)
  const supported = c.postcode === q.home.postcode
  const samples = days.map((_, m) => household(settings, m))
  const current = c.versions.filter(
    (v) =>
      supported &&
      Date.parse(v.effectiveFrom) <= at &&
      (!v.effectiveTo || at < Date.parse(v.effectiveTo)),
  )
  const rows: ReturnType<typeof evaluate<SeasonalVersion>>[] = []
  const results = current.map((v) => {
    if (v.family === 'managed-subscription') return subscriptionResult(v, q)
    if (
      v.family === 'radian' ||
      v.family === 'daily-24kWh' ||
      v.family === 'evmax' ||
      v.family === 'seasonal-timer'
    )
      return datedResult(v, q, settings)
    const row = evaluate(v, samples, at, date, q, settings)
    rows.push(row)
    return row.result
  })
  return {
    version: release.version,
    catalogueId: c.catalogueId,
    rulesId: c.rulesId,
    at: q.at,
    coverage: supported ? 'pilot' : 'unsupported',
    assumptions: {
      ...settings,
      payment: q.payment,
      zerohero: { ...q.zerohero, rewardBasis: 'no-evening-imports' },
      localHours: !current.some(
        (v) =>
          v.family === 'evmax' ||
          v.family === 'seasonal-timer' ||
          v.family === 'managed-subscription' ||
          (v.family === 'solarmax' && q.solarMaxClock === 'AEST') ||
          (v.family === 'daily-24kWh' && v.freeWindow.clock === 'AEST'),
      ),
      solarMaxClock: q.solarMaxClock,
      archivedPurchaseUpliftPercent: 10,
      constantFixedRates: true,
      feesExcluded: true,
      conditionalStoredSales:
        q.home.solar &&
        q.home.battery &&
        settings.strategy !== 'set-and-forget' &&
        settings.storedSales !== 'decline',
      conditionalGridCharging: q.home.battery && q.gridCharging !== 'decline',
    },
    versions: Object.fromEntries(results.map((r) => [r.facts.key, r])),
    quote: supported && c.quote ? evaluate(c.quote, samples, at, date, q, settings).result : null,
    free4: suggest(rows, q.circuit),
  }
}
