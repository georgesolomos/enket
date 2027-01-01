import { z } from 'zod'
import type { Period, Schedule } from '../national/schedule.ts'

// A structural rejection is expected during whole-market processing.
export class PurchaseScheduleError extends Error {}

const days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const
const window = z.object({
  days: z.array(z.enum(days)).min(1),
  startTime: z.string().regex(/^(?:[01]\d|2[0-3]):00$/),
  endTime: z.string().regex(/^(?:[01]\d|2[0-3]):59$/),
})
// This adapter covers one positive, untiered price per kWh. Free
// periods require separate allowance evidence and cannot enter here.
const purchaseRate = z.object({
  unitPrice: z
    .string()
    .regex(/^\d+(?:\.\d{1,18})?$/)
    .refine((p) => Number(p) > 0),
  measureUnit: z.literal('KWH'),
  volume: z.never().optional(),
})

const tariff = z.object({
  dailySupplyCharge: z.string().optional(),
  startDate: z.string(),
  endDate: z.string(),
  rateBlockUType: z.literal('timeOfUseRates'),
  demandCharges: z.never().optional(),
  timeOfUseRates: z
    .array(
      z.object({
        rates: z.tuple([purchaseRate]),
        timeOfUse: z.array(window).min(1),
      }),
    )
    .min(1),
})

// The review covers whole calendar months. Reject a gap, including leap day.
const months = Array.from({ length: 12 }, (_, i) => ({
  from: new Date(Date.UTC(2000, i, 1)).toISOString().slice(5, 10),
  through: new Date(Date.UTC(2000, i + 1, 0)).toISOString().slice(5, 10),
}))
function checkYear(periods: z.infer<typeof tariff>[]) {
  const seen = new Set<number>()
  for (const p of periods) {
    const start = months.findIndex((m) => m.from === p.startDate)
    const end = months.findIndex((m) => m.through === p.endDate)
    if (start < 0 || end < 0 || p.dailySupplyCharge !== periods[0]!.dailySupplyCharge)
      throw new PurchaseScheduleError('Check seasonal boundaries and supply')
    for (let i = start; i <= end + (end < start ? 12 : 0); i++) {
      if (seen.has(i % 12)) throw new PurchaseScheduleError('Overlapping tariff months')
      seen.add(i % 12)
    }
  }
  if (seen.size !== 12) throw new PurchaseScheduleError('Missing tariff month')
}
const hour = (h: number) => String(h).padStart(2, '0') + ':00'
function dailyPeriods(prices: string[], group: Period['days'], ordinary: string) {
  const periods: Period[] = []
  let start = 0
  for (let i = 1; i <= 24; i++) {
    if (prices[i] === prices[start]) continue
    if (prices[start] !== ordinary)
      periods.push({ from: hour(start), until: hour(i), days: group, price: prices[start]! })
    start = i
  }
  return periods
}

/** Map one reviewed full-year general circuit. Require explicit per-kWh prices
 * for every hour. A wrap belongs to the named day on both sides of midnight. */
export function timedPurchases(contract: unknown): Schedule['buy'] {
  const { tariffPeriod } = z
    .object({
      pricingModel: z.literal('TIME_OF_USE'),
      controlledLoad: z.never().optional(),
      tariffPeriod: z.array(tariff).min(1).max(12),
    })
    .parse(contract)
  checkYear(tariffPeriod)
  // Monday at midnight is just the encoding default. Every hour has
  // to be present before exceptions can be expressed relative to it.
  const ordinary = weekFor(tariffPeriod[0]!)[0]![0]!
  const periods = tariffPeriod.flatMap((p) => {
    const bands = weeklyPeriods(p, ordinary)
    if (tariffPeriod.length === 1) return bands
    return bands.map((b) => ({ ...b, season: { from: p.startDate, through: p.endDate } }))
  })
  return { default: ordinary, periods }
}

function weekFor(period: z.infer<typeof tariff>) {
  const week = days.map(() => Array<string>(24).fill(''))
  for (const block of period.timeOfUseRates)
    for (const w of block.timeOfUse) fillHours(week, w, block.rates[0].unitPrice)
  if (week.some((day) => day.includes(''))) throw new PurchaseScheduleError('Missing purchase hour')
  return week
}
function weeklyPeriods(period: z.infer<typeof tariff>, ordinary: string) {
  const week = weekFor(period)
  const same = (a: string[], b: string[]) => a.every((price, i) => price === b[i])
  // The schedule format groups Monday to Friday and Saturday to Sunday.
  const weekday = week[0]!
  const weekend = week[5]!
  if (week.some((day, i) => !same(day, i < 5 ? weekday : weekend)))
    throw new PurchaseScheduleError('Check day-specific hours')
  return same(weekday, weekend)
    ? dailyPeriods(weekday, 'daily', ordinary)
    : [
        ...dailyPeriods(weekday, 'weekdays', ordinary),
        ...dailyPeriods(weekend, 'weekends', ordinary),
      ]
}

function fillHours(week: string[][], w: z.infer<typeof window>, price: string) {
  const from = Number(w.startTime.slice(0, 2))
  const through = Number(w.endTime.slice(0, 2))
  const end = through + (from > through ? 24 : 0)
  for (const day of w.days) {
    const hours = week[days.indexOf(day)]!
    for (let i = from; i <= end; i++) {
      if (hours[i % 24]) throw new PurchaseScheduleError('Overlapping purchase hours')
      hours[i % 24] = price
    }
  }
}

// EnergyPlanTariffPeriodV2, CDR detail v3 (checked 1 January 2027).
// Require one consistent convention across the entire contract. For
// touching boundaries the only gap-free, non-overlapping reading is
// [start, end). Check that interpretation against the offer separately.
const boundary = window.extend({
  endTime: z.string().regex(/^(?:(?:[01]\d|2[0-3]):(?:00|59)|24:00)$/),
})
const candidate = tariff.extend({
  singleRate: z.never().optional(),
  timeOfUseRates: z
    .array(
      z.object({
        rates: z.tuple([
          purchaseRate.extend({ measureUnit: z.literal('KWH').default('KWH') }).strict(),
        ]),
        timeOfUse: z.array(boundary).min(1),
      }),
    )
    .min(1),
})

/**
 * Read a private v3 general tariff, applying the omitted kWh default
 * only on a copy. Reject mixed end minutes, ambiguous full days, and
 * incomplete weeks. An inferred exclusive boundary still needs review.
 */
export function timedDraft(periods: unknown) {
  const tariffPeriod = z.array(candidate).min(1).max(12).parse(periods)
  const windows = tariffPeriod.flatMap((p) => p.timeOfUseRates.flatMap((r) => r.timeOfUse))
  const exclusive = windows[0]!.endTime.endsWith(':00')
  for (const w of windows) {
    if (w.endTime.endsWith(':00') !== exclusive || w.endTime === w.startTime)
      throw new PurchaseScheduleError('Ambiguous hour boundary')
    if (exclusive) {
      const end = Number(w.endTime.slice(0, 2))
      w.endTime = String((end + 23) % 24).padStart(2, '0') + ':59'
    }
  }
  const buy = timedPurchases({ pricingModel: 'TIME_OF_USE', tariffPeriod })
  return { buy, exclusive }
}
