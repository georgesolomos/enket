import { dispatch } from './dispatch.ts'
import type { Schedule } from './schedule.ts'
import { equipmentExclusions } from './access.ts'
import { aud, balance, kWh, rate } from './day.ts'
import { offered, sales } from './sales.ts'
import { purchases } from './purchases.ts'
import type { Settings } from './request.ts'
import type { Recurring } from './terms.ts'
import { displayAUD } from '../billing/money.ts'

// Walk civil month boundaries in UTC labels, independent of DST and host zone.
// A rolling 365 days can include 29 February and omit a day of another month.
function illustration(from: string) {
  const start = Date.parse(from)
  const end = start + 365 * 86400000
  const days = Array<number>(12).fill(0)
  for (let cursor = start; cursor < end; ) {
    const next = new Date(cursor)
    const month = next.getUTCMonth()
    const until = Math.min(end, next.setUTCMonth(month + 1, 1))
    days[month] = days[month]! + (until - cursor) / 86400000
    cursor = until
  }
  const through = new Date(end - 86400000).toISOString().slice(0, 10)
  return { days, from, through }
}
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
  | 'supplyAUD'
  | 'controlledLoad'
  | 'expiresAt'
  | 'effectiveTo'
  | 'payment'
> & { schedule?: Schedule | undefined }
type Year = ReturnType<typeof illustration>
function discountPercent(r: Tariff, s: Settings) {
  if (!s.payment.payOnTime || !r.payment) return 0
  return r.payment.onTime + (s.payment.directDebit ? r.payment.debit : 0)
}
function sample(r: Tariff, s: Settings, month: number, year: Year) {
  const day = balance(s, month)
  if (!day) return null
  const buys = purchases(r, day, s)
  const exports = sales(r, day, offered(day, s), year.from)
  const weight = BigInt(year.days[month]!)
  return { day, buys, exports, weight }
}
type Sample = NonNullable<ReturnType<typeof sample>> | ReturnType<typeof dispatch>[number]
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

function season(
  r: Tariff,
  s: Settings,
  months: number[],
  year: Year,
  days: ReturnType<typeof dispatch> | undefined,
) {
  const samples: Sample[] =
    days?.filter((x) => months.includes(x.activity.month)) ??
    months.map((m) => sample(r, s, m, year)).filter((x) => x !== null)
  const holds = seasonHolds(r, s, samples)
  const count = samples.reduce((n, row) => n + row.weight, 0n)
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
  return { net, beforeExports, result, samples, holds }
}

/** Weight 365 local dates from the decision date, including leap days.
 * Keep each review and offer valid for 365 days from the decision instant.
 * Keep exact totals
 * internal for differences, ordering and crossovers. Equipment exclusions
 * hold both seasonal nets while retaining individual actions and components. */
export function recurringCosts(r: Tariff, s: Settings, date: string, at: number) {
  const year = illustration(date)
  const days = r.schedule ? dispatch(s, r.schedule, date, r) : undefined
  const summer = season(r, s, [9, 10, 11, 0, 1, 2], year, days)
  const winter = season(r, s, [3, 4, 5, 6, 7, 8], year, days)
  const holds = new Set([...summer.holds, ...winter.holds])
  if (r.controlledLoad) holds.add('controlled-load')
  if (r.expiresAt && Date.parse(r.expiresAt) < at + 365 * 86400000) holds.add('review-end')
  if (r.effectiveTo && Date.parse(r.effectiveTo) < at + 365 * 86400000) holds.add('offer-end')
  if (
    r.creditDates &&
    r.creditDates !== 'revision' &&
    r.creditDates.through < year.through &&
    [...summer.samples, ...winter.samples].some((x) => x.exports.direct || x.exports.sold)
  )
    holds.add('retailer-end')
  const annual =
    holds.size || summer.net === null || winter.net === null ? null : summer.net + winter.net
  return { summer, winter, annual, holds, period: { from: date, through: year.through } }
}

function seasonHolds(r: Tariff, s: Settings, samples: Sample[]) {
  const holds = new Set<string>()
  if (equipmentExclusions(r, s).length) holds.add('equipment')
  if (!samples.length) holds.add('missing-solar-yield')
  if (r.supplyAUD === null) holds.add('missing-supply')
  for (const { buys, exports } of samples) {
    if ('hold' in buys) holds.add(buys.hold)
    if ('holds' in buys) for (const reason of buys.holds) holds.add(reason)
    if (exports.credit === null) holds.add('export-price')
  }
  return holds
}
