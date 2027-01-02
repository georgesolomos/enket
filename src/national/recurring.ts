import type { EveningStudy } from './incentives.ts'
import { inSeason } from '../rates.ts'
import { comparisonDays, dayMs, isWinter } from './usage.ts'
import { dispatch } from './dispatch.ts'
import type { Schedule } from './schedule.ts'
import { equipmentExclusions } from './access.ts'
import { aud, kWh, rate, energy, min } from './day.ts'
import { pricesFor } from './purchases.ts'
import type { Settings } from './request.ts'
import type { Recurring } from './terms.ts'
import { displayAUD } from '../billing/money.ts'

type Tariff = Pick<
  Recurring,
  | 'key'
  | 'imports'
  | 'importHold'
  | 'purchaseGST'
  | 'reward'
  | 'requires'
  | 'sale'
  | 'creditDates'
  | 'directAUDPerKWh'
  | 'directAllDay'
  | 'supplyAUD'
  | 'controlledLoad'
  | 'effectiveTo'
  | 'payment'
  | 'automatic'
> & { schedule?: Schedule | undefined; eveningStudy?: EveningStudy }

function discountPercent(r: Tariff, s: Settings) {
  if (!s.payment.payOnTime || !r.payment) return 0
  return r.payment.onTime + (s.payment.directDebit ? r.payment.debit : 0)
}
type Sample = ReturnType<typeof dispatch>[number]
// A timer may be needed on only a few days. Inspect exact flows before
// averaging, independently of eligibility and the owner's permissions.
function routineRequirements(samples: Sample[]) {
  const actions = []
  if (samples.some((x) => x.buys.freeCharge)) actions.push('free-refill')
  if (samples.some((x) => x.buys.paidCharge)) actions.push('paid-refill')
  if (samples.some((x) => x.exports.sold)) actions.push('stored-sale')
  if (samples.some((x) => x.buys.reward)) actions.push('avoid-evening-imports')
  return actions
}

type Circuit = NonNullable<Recurring['automatic']>['circuits'][number]
function dailyFees(r: Tariff, samples: Sample[], count: bigint, circuit?: Circuit) {
  if (r.supplyAUD === null) return null
  const extra = r.automatic
  let fixed = rate(r.supplyAUD) * count
  if (extra?.changes) {
    fixed = 0n
    for (const { activity, weight } of samples) {
      const terms = extra.changes.filter((c) => inSeason(c, activity.date.slice(5)))
      if (terms.length !== 1) return null
      fixed += rate(terms[0]!.price) * weight
    }
  }
  if (circuit?.supplyAUD) fixed += rate(circuit.supplyAUD) * count
  return fixed * kWh * (r.purchaseGST === 'included' ? 10n : 11n)
}
function otherCharges(r: Tariff, count: bigint, winter: boolean) {
  const { metering, membership, greenDaily } = r.automatic ?? {}
  // Annual GST-inclusive membership spread across the same 365 days.
  const annual = membership ? rate(membership) * kWh * 10n : 0n
  const meter = metering ? rate(metering) * kWh * 11n : 0n
  return (
    (meter + (greenDaily ? rate(greenDaily) * kWh * 10n : 0n)) * count +
    (winter ? annual - (annual * (365n - count)) / 365n : (annual * count) / 365n)
  )
}
function saving(r: Tariff, s: Settings, supply: bigint | null, usage: bigint | null) {
  if (supply === null || usage === null) return null
  const guarantee = r.automatic?.guaranteed
  const bill = guarantee?.bill ?? discountPercent(r, s)
  return (
    (BigInt(bill) * (supply + usage) +
      BigInt(guarantee?.usage ?? 0) * usage +
      BigInt(guarantee?.supply ?? 0) * supply) /
    100n
  )
}

// Metered exports share a volume across one calendar billing example.
// Quarters align with both season boundaries. The two ends of a rolling
// year use the same month's profile. Include stored sales only on a verified shared meter.
function averagedCredit(r: Tariff, samples: Sample[], months: 1 | 3) {
  const periods = r.schedule!.sell.periods
  const [p] = periods
  const tier = p?.allowance
  if (
    !p ||
    periods.length !== 1 ||
    !tier ||
    tier === 'uncapped' ||
    tier.excess === null ||
    p.price === null
  )
    return null
  const buckets = new Map<number, { exported: bigint; limit: bigint }>()
  let credit = 0n
  for (const { activity, weight } of samples) {
    const id = Math.floor(activity.month / months)
    const bucket = buckets.get(id) ?? { exported: 0n, limit: 0n }
    bucket.limit += energy(tier.firstKWh) * weight
    for (const x of activity.rows) {
      if (!x.direct && !x.sold) continue
      if (x.sell.source === p) bucket.exported += (x.direct + x.sold) * weight
      else if (x.sell.price !== null) credit += x.direct * rate(x.sell.price) * weight
      else return null
    }
    buckets.set(id, bucket)
  }
  for (const { exported, limit } of buckets.values()) {
    const first = min(exported, limit)
    credit += first * rate(p.price) + (exported - first) * rate(tier.excess)
  }
  return credit * 10n
}

// Half-hour kW from the modelled grid draw. An hourly load is level
// within the hour. Do not infer appliance spikes or use the separate meter.
function demandFee(r: Tariff, samples: Sample[]) {
  const peak = r.automatic?.peak
  if (!peak) return 0n
  const months = new Map<number, { days: bigint; maximum: bigint }>()
  for (const { activity, weight } of samples) {
    const m = months.get(activity.month) ?? { days: 0n, maximum: 0n }
    m.days += weight
    const intervals = new Map<number, bigint>()
    for (const row of activity.rows) {
      const start = r.schedule!.clock === 'LOCAL' ? row.from : (row.instant + 600) % 1440
      const duration = row.until - row.from
      for (let minute = start; minute < start + duration;) {
        const slot = Math.floor(minute / 30)
        const end = Math.min((slot + 1) * 30, start + duration)
        if (
          slot >= Number(peak.from.slice(0, 2)) * 2 &&
          slot < Number(peak.until.slice(0, 2)) * 2
        ) {
          const wh = ((row.house + row.charge) * BigInt(end - minute)) / BigInt(duration)
          intervals.set(slot, (intervals.get(slot) ?? 0n) + wh)
        }
        minute = end
      }
    }
    for (const qty of intervals.values()) if (qty * 2n > m.maximum) m.maximum = qty * 2n
    months.set(activity.month, m)
  }
  let total = 0n
  for (const m of months.values()) total += m.days * m.maximum * rate(peak.price) * 11n
  return total
}

function season(
  r: Tariff,
  s: Settings,
  period: 'summer' | 'winter',
  days: Sample[],
  circuit?: Circuit,
) {
  const samples = days.filter((x) => isWinter(x.activity.month) === (period === 'winter'))
  const holds = seasonHolds(r, s, samples)
  if (r.automatic && r.controlledLoad && !circuit) holds.add('controlled-load')
  const count = samples.reduce((n, row) => n + row.weight, 0n)

  // A missing amount on even one represented date holds its mean.
  const total = (get: (x: Sample) => bigint | null) => {
    if (!count) return null
    let sum = 0n
    for (const row of samples) {
      const value = get(row)
      if (value === null) return null
      sum += value * row.weight
    }
    return sum
  }
  const mean = (v: bigint | null) => (!count || v === null ? null : aud(v, count))
  const flow = (get: (x: Sample) => bigint | null) => {
    const v = total(get)
    return v === null ? null : displayAUD(v, count * kWh, 12)
  }

  const grossUsage = total((x) => x.buys.cost ?? null)
  const daily = dailyFees(r, samples, count, circuit)
  if (daily === null) holds.add('missing-supply')
  if (circuit?.supplyAUD === null) holds.add('missing-circuit-supply')
  const fixed = circuit?.supplyAUD === null ? null : daily
  const demand = demandFee(r, samples)
  const supply =
    fixed === null ? null : fixed + otherCharges(r, count, period === 'winter') + demand
  const gross = grossUsage === null || supply === null ? null : grossUsage + supply
  let discount = saving(r, s, fixed, grossUsage)
  if (discount !== null && r.schedule?.rebate) {
    const rebate = total((x) =>
      x.activity.rows.reduce(
        (sum, y) => sum + (y.rebate ? (y.house + y.charge) * rate(y.rebate) * 10n : 0n),
        0n,
      ),
    )
    if (rebate !== null) discount += rebate
  }
  const reward = total((x) => x.buys.reward ?? null)
  let credit = total((x) => x.exports.credit)
  if (credit !== null && r.automatic?.averageMonths)
    credit = averagedCredit(r, samples, r.automatic.averageMonths)
  if (credit === null && !holds.size) holds.add('export-price')
  const beforeExports =
    gross === null || discount === null || reward === null ? null : gross - discount - reward
  const net =
    holds.size || beforeExports === null || credit === null ? null : beforeExports - credit

  const result = {
    effort: routineRequirements(samples),
    ...(r.automatic && {
      fixedAUD: mean(supply),
      demandAUD: mean(demand),
      circuit: circuit ?? null,
      dedicatedKWh: flow((x) => x.activity.rows.reduce((n, y) => n + y.dedicated, 0n)),
    }),
    overnightKWh: flow((x) => x.buys.night ?? null),
    peakKWh: flow((x) => x.buys.peak ?? null),
    middayKWh: flow((x) => x.day.midday),
    shoulderKWh: flow((x) => x.buys.shoulder ?? null),
    excessHouseKWh: flow((x) => x.buys.excess ?? null),
    freeHouseKWh: flow((x) => x.buys.freeHouse ?? null),
    freeChargeKWh: flow((x) => x.buys.freeCharge ?? null),
    paidChargeKWh: flow((x) => x.buys.paidCharge ?? null),
    deliveredKWh: flow((x) => x.buys.delivered ?? null),
    solarChargeKWh: flow((x) => x.day.solarCharge),
    directSolarKWh: flow((x) => x.exports.direct),
    storedSolarKWh: flow((x) => x.exports.sold),
    storedSaleInputKWh: flow((x) => x.exports.storedInput),
    clippedKWh: flow((x) => x.day.sun.clipped),
    curtailedKWh: flow((x) => x.exports.curtailed),
    purchasesAUD: mean(grossUsage),
    lowImportRewardAUD: mean(reward),
    paymentDiscountAUD: mean(discount),
    creditAUD: mean(credit),
    netAUD:
      net === null
        ? { status: 'held' as const, reasons: [...holds] }
        : { status: 'indicative' as const, value: aud(net, count) },
  }
  const charges = { supply, purchases: grossUsage, gross, discount, exports: credit, reward }
  return { net, beforeExports, result, samples, holds, charges }
}

type Charges = ReturnType<typeof season>['charges']

// Only a supported year has two complete sets of charges. Sum before
// serialisation so the displayed daily averages never drive the bill.
function annualBreakdown(summer: Charges, winter: Charges) {
  function sum(key: keyof Charges) {
    const a = summer[key]
    const b = winter[key]
    if (a === null || b === null) throw Error('Incomplete charges for a priced year')
    return aud(a + b)
  }
  return {
    supply: sum('supply'),
    purchases: sum('purchases'),
    gross: sum('gross'),
    discount: sum('discount'),
    exports: sum('exports'),
    reward: sum('reward'),
  }
}

/** Weight 365 local dates from the decision date, including leap days.
 * Website estimates count no income for an omitted feed-in tariff.
 * Use the listed rates regardless of review age. The offer must
 * cover the year and any credits must cover the days they are used.
 * Keep exact totals for differences, ordering, and crossovers. Equipment
 * exclusions hold both seasonal nets while preserving individual actions.
 * Private evening studies require hourly local usage and a reviewed
 * base price. They cannot clear an eligibility or price hold. */
export function recurringCosts(tariff: Tariff, home: Settings, date: string, at: number) {
  const through = new Date(Date.parse(date) + (comparisonDays - 1) * dayMs)
    .toISOString()
    .slice(0, 10)
  // Partial reviews repeat every local day. Compress only when a dated
  // credit cannot change in the middle of a run.
  const dates = tariff.creditDates
  const stable = !dates || dates === 'revision' || (dates.from <= date && dates.through >= through)
  const circuit = tariff.automatic?.circuits.find(
    (c) => (!c.from || c.from <= date) && (!c.through || c.through >= through),
  )
  const schedule = pricesFor(tariff)
  let mode: 'all' | 'repeating' | 'matched' = !tariff.schedule && stable ? 'repeating' : 'all'
  if (tariff.automatic && stable && !tariff.automatic.changes) {
    const periods = [...schedule.buy.periods, ...schedule.sell.periods]
    if (
      !periods.some(
        (p) =>
          p.allowance &&
          (p.from > p.until ||
            (schedule.clock !== 'LOCAL' && (p.from < '04:00' || p.until > '21:00'))),
      )
    )
      mode = 'matched'
  }
  const days = dispatch(home, schedule, date, tariff, mode, circuit)
  // Website estimate, 2 January 2027. Value only unpriced direct
  // exports at zero after dispatch. Never invent a rate or battery sale.
  let assumedZeroFeedIn = false
  if (home.estimateAtListedRates && tariff.automatic?.missingFeedInTariff) {
    for (const day of days) {
      if (day.exports.credit !== null || !day.exports.direct) continue
      day.exports.credit = 0n
      assumedZeroFeedIn = true
    }
  }
  const summer = season(tariff, home, 'summer', days, circuit)
  const winter = season(tariff, home, 'winter', days, circuit)

  // Eligibility for a full year is stricter than pricing each season.
  const holds = new Set([...summer.holds, ...winter.holds])
  if (tariff.controlledLoad && !circuit) holds.add('controlled-load')
  if (tariff.effectiveTo && Date.parse(tariff.effectiveTo) < at + comparisonDays * dayMs)
    holds.add('offer-end')
  const annual =
    holds.size || summer.net === null || winter.net === null ? null : summer.net + winter.net
  const annualBreakdownAUD =
    annual === null ? null : annualBreakdown(summer.charges, winter.charges)
  // Preserve supported metered energy across a held year. Do not
  // annualise an expiring price, missing circuit, or disputed purchase.
  const purchases = [summer.charges.purchases, winter.charges.purchases] as const
  const eligible =
    tariff.automatic &&
    annual === null &&
    [...holds].every((reason) =>
      [
        'missing-supply',
        'missing-circuit-supply',
        'meter charge depends on installation',
        'additional fees unresolved',
        'confirm peak demand units, hours, and billing period',
        'retailer-end',
        'export-price',
        'discount basis or timing unresolved',
      ].includes(reason),
    )
  const usageOnlyAUD =
    eligible && purchases[0] !== null && purchases[1] !== null
      ? aud(purchases[0] + purchases[1])
      : undefined
  return {
    summer,
    winter,
    annual,
    annualBreakdownAUD,
    assumedZeroFeedIn,
    usageOnlyAUD,
    holds,
    period: { from: date, through },
  }
}

function seasonHolds(r: Tariff, s: Settings, samples: Sample[]) {
  const holds = new Set<string>(r.automatic?.holds)
  if (equipmentExclusions(r, s).length) holds.add('equipment')
  if (!samples.length) holds.add('missing-solar-yield')
  if (r.supplyAUD === null) holds.add('missing-supply')
  if (r.importHold)
    holds.add(
      r.importHold === 'subscription' ? 'monthly-allowance-and-retailer-control' : r.importHold,
    )
  for (const { buys, exports, activity } of samples) {
    for (const reason of buys.holds)
      if (reason !== 'import-terms' || !r.importHold) holds.add(reason)
    if (exports.credit === null) {
      const expired =
        r.creditDates && r.creditDates !== 'revision' && activity.date > r.creditDates.through
      holds.add(expired ? 'retailer-end' : 'export-price')
    }
  }
  return holds
}
