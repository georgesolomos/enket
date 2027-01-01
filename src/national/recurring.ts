import { comparisonDays, dayMs, isWinter } from './usage.ts'
import { dispatch } from './dispatch.ts'
import type { Schedule } from './schedule.ts'
import { equipmentExclusions } from './access.ts'
import { aud, kWh, rate } from './day.ts'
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
> & { schedule?: Schedule | undefined }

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

function season(r: Tariff, s: Settings, period: 'summer' | 'winter', days: Sample[]) {
  const samples = days.filter((x) => isWinter(x.activity.month) === (period === 'winter'))
  const holds = seasonHolds(r, s, samples)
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
  const mean = (v: bigint | null) => (v === null ? null : aud(v, count))
  const flow = (get: (x: Sample) => bigint | null) => {
    const v = total(get)
    return v === null ? null : displayAUD(v, count * kWh, 12)
  }

  const grossUsage = total((x) => x.buys.cost ?? null)
  const supply =
    r.supplyAUD === null
      ? null
      : rate(r.supplyAUD) * kWh * count * (r.purchaseGST === 'included' ? 10n : 11n)
  const gross = grossUsage === null || supply === null ? null : grossUsage + supply
  const discount = gross === null ? null : (gross * BigInt(discountPercent(r, s))) / 100n
  const reward = total((x) => x.buys.reward ?? null)
  const credit = total((x) => x.exports.credit)
  const beforeExports =
    gross === null || discount === null || reward === null ? null : gross - discount - reward
  const net =
    holds.size || beforeExports === null || credit === null ? null : beforeExports - credit

  const result = {
    effort: routineRequirements(samples),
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
 * Use the listed rates regardless of review age. The offer must
 * cover the year and any credits must cover the days they are used.
 * Keep exact totals for differences, ordering, and crossovers. Equipment
 * exclusions hold both seasonal nets while preserving individual actions. */
export function recurringCosts(tariff: Tariff, home: Settings, date: string, at: number) {
  const through = new Date(Date.parse(date) + (comparisonDays - 1) * dayMs)
    .toISOString()
    .slice(0, 10)
  // Partial reviews repeat every local day. Compress only when a dated
  // credit cannot change in the middle of a run.
  const dates = tariff.creditDates
  const stable = !dates || dates === 'revision' || (dates.from <= date && dates.through >= through)
  const mode = !tariff.schedule && stable ? 'repeating' : 'all'
  const days = dispatch(home, pricesFor(tariff), date, tariff, mode)
  const summer = season(tariff, home, 'summer', days)
  const winter = season(tariff, home, 'winter', days)

  // Eligibility for a full year is stricter than pricing each season.
  const holds = new Set([...summer.holds, ...winter.holds])
  if (tariff.controlledLoad) holds.add('controlled-load')
  if (tariff.effectiveTo && Date.parse(tariff.effectiveTo) < at + comparisonDays * dayMs)
    holds.add('offer-end')
  const annual =
    holds.size || summer.net === null || winter.net === null ? null : summer.net + winter.net
  const annualBreakdownAUD =
    annual === null ? null : annualBreakdown(summer.charges, winter.charges)
  return { summer, winter, annual, annualBreakdownAUD, holds, period: { from: date, through } }
}

function seasonHolds(r: Tariff, s: Settings, samples: Sample[]) {
  const holds = new Set<string>()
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
