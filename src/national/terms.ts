import { schedule } from './schedule.ts'
import { z } from 'zod'
import { inSeason } from '../rates.ts'
import { priceUnits } from '../billing/money.ts'

export const instant = z.iso.datetime({ offset: true })
export const digest = z.string().regex(/^[0-9a-f]{64}$/)
export const postcode = z.string().regex(/^\d{4}$/)
export const label = z
  .string()
  .min(1)
  .max(150)
  .refine((s) => s.trim() === s && !/[\r\n]/.test(s))
const price = z.string().regex(/^\d+(?:\.\d{1,18})?$/)
const positive = price.regex(/[1-9]/)
const percent = z.int().min(0).max(100)
const daily = z.int().positive().max(10000)
const participation = z.enum(['not-indicated', 'required', 'assumed-required', 'optional'])
const identity = {
  key: digest,
  sha256: digest,
  endpoint: label,
  planId: label,
  name: label,
  postcode,
  distributor: label,
  lastUpdated: instant.nullable(),
  offerType: z.enum(['MARKET', 'STANDING', 'REGULATED', 'manual']),
  effectiveFrom: instant,
  effectiveTo: instant.nullable(),
  observedAt: instant,
  failed: z.boolean(),
  reviewedAt: instant,
  // Retain earlier review metadata in the committed bytes. Only effectiveTo ends an offer.
  expiresAt: instant.nullable().optional(),
  checks: z.array(label).min(1),
  enrolment: z.enum(['conditional', 'closed', 'disputed']),
  vpp: participation,
  retailerControl: participation,
  requires: z.array(z.enum(['battery', 'solar', 'no-solar', 'grid-charging', 'stored-sales'])),
  controlledLoad: z.boolean(),
}
// Repeating local example. Midday covers 11–15, evening 16–20,
// overnight 00–04. Shoulder covers 11–12 before a noon window.
// Optional paid refills use the night price for two hours after the overnight load.
const imports = z
  .strictObject({
    unit: z.literal('KWH'),
    midday: price,
    peak: price,
    night: positive,
    shoulder: price,
    window: z
      .strictObject({
        from: z.enum(['11:00', '12:00']),
        until: z.literal('15:00'),
        dailyKWh: daily.nullable(),
        excessAUDPerKWh: price.nullable(),
      })
      .nullable(),
  })
  .refine((r) => (priceUnits(r.midday) === 0n) === (r.window !== null))
const recurring = z
  .strictObject({
    ...identity,
    kind: z.literal('recurring'),
    clock: z.enum(['LOCAL', 'AEST']),
    schedule: schedule.optional(),
    supplyAUD: price.nullable(),
    purchaseGST: z.enum(['included', 'add-10-percent']),
    imports: imports.nullable(),
    importHold: z.enum(['adjusted-imports', 'import-terms', 'subscription']).nullable(),
    directAUDPerKWh: price.nullable(),
    directAllDay: z.literal(true).optional(),
    creditDates: z
      .strictObject({ from: z.iso.date(), through: z.iso.date() })
      .refine((d) => d.from <= d.through)
      .or(z.literal('revision'))
      .nullable(),
    sale: z
      .strictObject({
        from: z.literal('18:00'),
        until: z.literal('21:00'),
        firstKWh: daily,
        first: price,
        tail: price,
      })
      .refine((t) => priceUnits(t.first)! >= priceUnits(t.tail)!)
      .nullable(),
    reward: z.strictObject({ noEveningImportsAUD: positive, examplePercent: percent }).nullable(),
    payment: z
      .strictObject({ onTime: percent, debit: percent })
      .refine((p) => p.onTime + p.debit <= 100)
      .nullable(),
  })
  .refine((r) => {
    if (!r.schedule) return r.clock === 'LOCAL' && (r.imports === null) === (r.importHold !== null)
    return (
      r.clock === r.schedule.clock &&
      r.imports === null &&
      r.importHold === null &&
      !r.directAllDay &&
      r.directAUDPerKWh === null &&
      r.sale === null
    )
  })
const strategy = z
  .strictObject({
    ...identity,
    kind: z.literal('strategy'),
    clock: z.enum(['LOCAL', 'AEST']).nullable(),
    timing: z.enum(['no-time-discount', 'time-of-use']),
    // GST inclusive, local 09–15, 15–21 and 21–09. No inference from retailer or zone.
    rates: z
      .strictObject({
        dailyAUD: positive,
        middayAUDPerKWh: positive,
        eveningAUDPerKWh: positive,
        nightAUDPerKWh: positive,
      })
      .nullable(),
  })
  .refine((r) => {
    if (!r.rates) return r.timing === 'no-time-discount' && r.checks.includes('missing-import-unit')
    const { middayAUDPerKWh, eveningAUDPerKWh, nightAUDPerKWh } = r.rates
    const flat =
      priceUnits(middayAUDPerKWh) === priceUnits(eveningAUDPerKWh) &&
      priceUnits(eveningAUDPerKWh) === priceUnits(nightAUDPerKWh)
    return r.clock === 'LOCAL' && flat === (r.timing === 'no-time-discount')
  })
// The reviewed AEST listing changes by calendar month, independently of
// daylight saving and the local benefit. See audit/discovery/regional.md.
export const middayPowerSaverPeriod = Object.freeze({ from: '2026-10-01', through: '2027-06-30' })
function listedSeason(from: string, through: string, start: '10:00' | '11:00') {
  return z.strictObject({
    from: z.literal(from),
    through: z.literal(through),
    start: z.literal(start),
  })
}
const seasonalStarts = z.tuple([
  listedSeason('01-01', '04-30', '10:00'),
  listedSeason('05-01', '09-30', '11:00'),
  listedSeason('10-01', '12-31', '10:00'),
])
const dated = z
  .strictObject({
    ...identity,
    kind: z.literal('dated'),
    basis: z.enum(['solar-sharer', 'midday-power-saver', 'disputed', 'listed']),
    clock: z.enum(['LOCAL', 'AEST']),
    from: z.enum(['10:00', '11:00', '12:00']).or(seasonalStarts),
    until: z.enum(['14:00', '15:00']),
    retailerDailyKWh: daily.nullable(),
    unit: z.enum(['KWH', 'missing']),
    listedPrice: price,
  })
  .refine((r) => {
    if (Array.isArray(r.from) !== (r.basis === 'midday-power-saver')) return false
    if (r.basis === 'disputed') return r.retailerDailyKWh === null
    if (priceUnits(r.listedPrice) !== 0n) return false
    if (r.basis === 'listed') return r.unit === 'KWH'
    if (r.offerType !== 'STANDING') return false
    if (r.basis === 'midday-power-saver') return r.until === '14:00' && r.clock === 'AEST'
    return r.unit === 'KWH'
  })
// One inspected pair of hourly general-use components. No inference
// about the rest of the day, controlled circuit, demand charges or tax.
const shift = z.strictObject({
  ...identity,
  kind: z.literal('shift'),
  date: z.iso.date(),
  clock: z.enum(['LOCAL', 'AEST']),
  unit: z.enum(['missing', 'KWH']),
  noon: price,
  evening: price,
  demandCharge: z.boolean(),
})
export type Shift = z.infer<typeof shift>
export const revision = z
  .discriminatedUnion('kind', [recurring, dated, strategy, shift])
  .refine(
    (r) =>
      (r.lastUpdated === null) === (r.offerType === 'manual') &&
      (!r.lastUpdated || Date.parse(r.lastUpdated) <= Date.parse(r.observedAt)) &&
      Date.parse(r.observedAt) <= Date.parse(r.reviewedAt) &&
      (!r.effectiveTo || Date.parse(r.effectiveFrom) < Date.parse(r.effectiveTo)) &&
      !(r.requires.includes('solar') && r.requires.includes('no-solar')),
  )
export type Revision = z.infer<typeof revision>
export type Recurring = z.infer<typeof recurring>
export type Strategy = z.infer<typeof strategy>
export type Dated = z.infer<typeof dated>

/** Listed wall time on the contract date, before any conversion or local
 * guarantee. An unsupported Victorian calendar cannot supply a start. */
export function listedStart(r: Dated, date: string) {
  if (r.basis !== 'midday-power-saver') return typeof r.from === 'string' ? r.from : null
  const seasons = seasonalStarts.safeParse(r.from).data
  return seasons?.find((season) => inSeason(season, date.slice(5)))?.start ?? null
}
