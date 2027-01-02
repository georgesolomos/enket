import { schedule } from './schedule.ts'
import { z } from 'zod'
import { inSeason } from '../rates.ts'
import { priceUnits } from '../billing/money.ts'

// Regional-8 wire format. Preserve leading postcode zeroes and require
// lowercase SHA-256 hex. Labels are bounded, single-line display text.
export const instant = z.iso.datetime({ offset: true })
export const digest = z.string().regex(/^[0-9a-f]{64}$/)
export const postcode = z.string().regex(/^\d{4}$/)
export const label = z
  .string()
  .min(1)
  .max(150)
  .refine((s) => s.trim() === s && !/[\r\n]/.test(s))

// Match billing/money.ts exactly. A positive decimal must contain at
// least one nonzero digit, even if it rounds to zero cents.
const price = z.string().regex(/^\d+(?:\.\d{1,18})?$/)
const positive = price.regex(/[1-9]/)
const percent = z.int().min(0).max(100)
// Catalogue validation ceiling in whole kWh per day. A missing allowance
// stays unknown and never defaults to this ceiling.
const dailyAllowanceKWh = z.int().positive().max(10_000)
const participation = z.enum(['not-indicated', 'required', 'assumed-required', 'optional'])

const signUp = z.enum([
  'Seniors Card',
  'solar and battery',
  'VPP consent',
  'electric vehicle',
  'qualifying solar purchase',
  'membership',
  'new customers only',
  'special sign-up channel',
  'home business',
  'moving house',
  'other sign-up conditions',
])
export type SignUp = z.infer<typeof signUp>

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
  signUp: z.array(signUp).min(1).optional(),
  enrolment: z.enum(['conditional', 'closed', 'disputed']),
  vpp: participation,
  retailerControl: participation,
  requires: z.array(z.enum(['battery', 'solar', 'no-solar', 'grid-charging', 'stored-sales'])),
  controlledLoad: z.boolean(),
}

// Repeating local example. Midday covers 11–15, evening 16–20,
// and overnight 00–04. Shoulder covers 11–12 before a noon window.
// Optional paid refills use the night price for two hours after the overnight load.
const freeWindow = z.strictObject({
  from: z.enum(['11:00', '12:00']),
  until: z.literal('15:00'),
  dailyKWh: dailyAllowanceKWh.nullable(),
  excessAUDPerKWh: price.nullable(),
})

const imports = z
  .strictObject({
    unit: z.literal('KWH'),
    midday: price,
    peak: price,
    night: positive,
    shoulder: price,
    window: freeWindow.nullable(),
  })
  .refine(({ midday, window }) => {
    const freeMidday = priceUnits(midday) === 0n
    return freeMidday === (window !== null)
  })

// A direct credit follows either the revision or its own inclusive dates.
const creditDates = z
  .strictObject({ from: z.iso.date(), through: z.iso.date() })
  .refine((d) => d.from <= d.through)
  .or(z.literal('revision'))

// The sampled 18:00–21:00 stored sale pays a first tier, then no more
// than that rate. Both prices already fit the exact decimal scale.
const storedSale = z
  .strictObject({
    from: z.literal('18:00'),
    until: z.literal('21:00'),
    firstKWh: dailyAllowanceKWh,
    first: price,
    tail: price,
  })
  .refine((t) => priceUnits(t.first)! >= priceUnits(t.tail)!)

// This illustration pays for avoiding evening imports.
const reward = z.strictObject({
  noEveningImportsAUD: positive,
  examplePercent: percent,
  hourly: z.literal('under-0.03-local-18-21').optional(),
})

// Both payment discounts apply to the same base. Together they cannot
// exceed the entire charge.
const payment = z
  .strictObject({ onTime: percent, debit: percent })
  .refine((p) => p.onTime + p.debit <= 100)

// Public catalogue check for a reviewed estimate. Keep the full wording
// available to older readers that display unfamiliar checks verbatim.
export const circuitEstimate =
  'Estimate uses the one daily charge on the fact sheet. Confirm any extra circuit or meter fee. An extra 10¢/day adds $36.50/year before discounts.'

export const listedCircuitEstimate =
  'Estimate uses the one listed daily charge. Confirm any extra circuit or meter fee. An extra 10¢/day adds $36.50/year before discounts.'

/** Return the applicable fee warning for a sheet or tariff estimate.
 * An explicit zero increment needs neither warning. */
export function circuitWarning(checks: readonly string[]) {
  return checks.find((check) => check === circuitEstimate || check === listedCircuitEstimate)
}

// Owner-approved scenarios for the January 2027 comparison.
// Retain these notices on the affected plan and exact bill.
export const tangoMeter =
  'Excludes Tango’s Type 3–4 communications charge. If it applies, add $2.75 per meter per day ($1,003.75 per year).'
export const sumoIncome =
  'No export income assumed. Sumo’s zero rate ended on 31 December 2026. Check the current rate.'

const circuit = z
  .strictObject({
    index: z.int().nonnegative(),
    unitPrice: price,
    supplyAUD: price.nullable(),
    from: z.iso.date().nullable(),
    through: z.iso.date().nullable(),
  })
  .refine((c) => !c.from || !c.through || c.from <= c.through)
const monthDay = z.string().refine((s) => z.iso.date().safeParse('2000-' + s).success)
const automatic = z.strictObject({
  peak: z
    .strictObject({ from: z.enum(['16:00', '17:00']), until: z.enum(['20:00', '21:00']), price })
    .optional(),
  holds: z.array(label),
  missingFeedInTariff: z.literal(true).optional(),
  averageMonths: z.union([z.literal(1), z.literal(3)]).optional(),
  circuits: z.array(circuit),
  guaranteed: z
    .strictObject({ bill: percent, usage: percent, supply: percent })
    .refine((p) => p.bill + p.usage + p.supply <= 100)
    .nullable(),
  changes: z
    .array(z.strictObject({ from: monthDay, through: monthDay, price }))
    .min(1)
    .nullable(),
  metering: price.nullable(),
  membership: price.nullable(),
  greenDaily: positive.optional(),
})

const recurring = z
  .strictObject({
    ...identity,
    kind: z.literal('recurring'),
    clock: z.enum(['LOCAL', 'AEST']),
    // The listed general tariff survives compression of equal hourly prices.
    pricingModel: z.enum(['SINGLE_RATE', 'TIME_OF_USE']).optional(),
    schedule: schedule.optional(),
    automatic: automatic.optional(),
    supplyAUD: price.nullable(),
    purchaseGST: z.enum(['included', 'add-10-percent']),
    imports: imports.nullable(),
    importHold: z.enum(['adjusted-imports', 'import-terms', 'subscription']).nullable(),
    directAUDPerKWh: price.nullable(),
    directAllDay: z.literal(true).optional(),
    creditDates: creditDates.nullable(),
    sale: storedSale.nullable(),
    reward: reward.nullable(),
    payment: payment.nullable(),
  })
  .refine((r) => {
    if (r.reward?.hourly && r.schedule?.clock !== 'LOCAL') return false
    if (
      r.schedule?.rebate &&
      (!r.automatic ||
        r.automatic.guaranteed ||
        r.payment ||
        r.schedule.buy.periods.some((p) => p.allowance !== undefined))
    )
      return false
    if (
      r.automatic?.missingFeedInTariff &&
      (r.creditDates ||
        r.schedule?.sell.default !== null ||
        r.schedule.sell.periods.length ||
        r.schedule.stored)
    )
      return false
    if (r.automatic?.averageMonths) {
      const periods = r.schedule?.sell.periods
      const band = periods?.[0]
      if (
        periods?.length !== 1 ||
        !band?.allowance ||
        band.allowance === 'uncapped' ||
        band.days !== 'daily' ||
        band.season ||
        band.allowance.excess === null ||
        band.allowance.second ||
        band.price === null
      )
        return false
    }
    if (
      r.automatic &&
      (!r.schedule ||
        (r.schedule.stored &&
          r.automatic.averageMonths !== undefined &&
          r.schedule.sharedExportTier !== 'direct-first') ||
        r.purchaseGST !== 'add-10-percent' ||
        (r.automatic.guaranteed && r.payment) ||
        (!r.controlledLoad && r.automatic.circuits.length))
    )
      return false
    // The sampled model needs exactly one of import prices or a hold.
    if (!r.schedule) {
      if (r.clock !== 'LOCAL') return false
      return r.imports ? r.importHold === null : r.importHold !== null
    }

    // A schedule owns both sides of the meter. Reject a second price source.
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
    // GST inclusive, local 09–15, 15–21, and 21–09. No inference from retailer or zone.
    rates: z
      .strictObject({
        dailyAUD: positive,
        middayAUDPerKWh: positive,
        eveningAUDPerKWh: positive,
        nightAUDPerKWh: positive,
        // Inside the fixed local 21–09 example, including GST.
        nightOption: z
          .discriminatedUnion('kind', [
            z.strictObject({ kind: z.literal('23–06'), price: positive }),
            z.strictObject({
              kind: z.literal('included'),
              firstKWh: dailyAllowanceKWh,
              dailyFeeAUD: positive,
            }),
          ])
          .optional(),
      })
      .nullable(),
  })
  .refine((r) => {
    if (!r.rates) {
      return r.timing === 'no-time-discount' && r.checks.includes('missing-import-unit')
    }
    // Preserve the order of failures when both a decimal and the clock
    // are invalid. Price conversion runs before the clock check.
    const { middayAUDPerKWh, eveningAUDPerKWh, nightAUDPerKWh } = r.rates
    const flat =
      !r.rates.nightOption &&
      priceUnits(middayAUDPerKWh) === priceUnits(eveningAUDPerKWh) &&
      priceUnits(eveningAUDPerKWh) === priceUnits(nightAUDPerKWh)
    const expectsFlat = r.timing === 'no-time-discount'
    return r.clock === 'LOCAL' && flat === expectsFlat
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

// Calendar months in AEST. The winter change moves only the start.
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
    retailerDailyKWh: dailyAllowanceKWh.nullable(),
    unit: z.enum(['KWH', 'missing']),
    listedPrice: price,
  })
  .refine((r) => {
    if (Array.isArray(r.from) !== (r.basis === 'midday-power-saver')) return false
    // A disputed listing can show the source price but cannot promise a tier.
    if (r.basis === 'disputed') return r.retailerDailyKWh === null
    if (priceUnits(r.listedPrice) !== 0n) return false
    if (r.basis === 'listed') return r.unit === 'KWH'
    if (r.offerType !== 'STANDING') return false
    if (r.basis === 'midday-power-saver') {
      return r.until === '14:00' && r.clock === 'AEST'
    }
    return r.unit === 'KWH'
  })

// One inspected pair of hourly general-use components. No inference
// about the rest of the day, controlled circuit, demand charges, or tax.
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
  .refine((revision) => {
    const { lastUpdated, observedAt, reviewedAt, effectiveFrom, effectiveTo } = revision

    // Manual evidence alone has no feed timestamp. Collection and review
    // may coincide, but an offer must have a nonempty effective interval.
    const manual = revision.offerType === 'manual'
    if (manual !== (lastUpdated === null)) return false
    const collected = Date.parse(observedAt)
    const sourceExisted = !lastUpdated || Date.parse(lastUpdated) <= collected
    const reviewedAfterCollection = collected <= Date.parse(reviewedAt)
    if (!sourceExisted || !reviewedAfterCollection) return false

    if (effectiveTo) {
      const endsLater = Date.parse(effectiveFrom) < Date.parse(effectiveTo)
      if (!endsLater) return false
    }

    const { requires } = revision
    return !(requires.includes('solar') && requires.includes('no-solar'))
  })

export type Revision = z.infer<typeof revision>
export type Recurring = z.infer<typeof recurring>
export type Strategy = z.infer<typeof strategy>
export type Dated = z.infer<typeof dated>

/** Listed wall time on the contract date, before any conversion or local
 * guarantee. An unsupported Victorian calendar cannot supply a start. */
export function listedStart(r: Dated, date: string) {
  const { basis, from } = r
  if (basis !== 'midday-power-saver') return typeof from === 'string' ? from : null

  const seasons = seasonalStarts.safeParse(from).data
  const monthDay = date.slice(5)
  return seasons?.find((season) => inSeason(season, monthDay))?.start ?? null
}

/**
 * Catalogue brand for the 1 January 2027 retail feeds. The source endpoint
 * and plan ID remain unchanged for exact bill matching. Indigo appears on
 * two feeds, each shared with a different sister brand.
 */
export function retailBrand({ endpoint, planId }: Pick<Revision, 'endpoint' | 'planId'>) {
  if (endpoint === 'energy-locals' && /^IND\d/.test(planId)) return 'indigo'
  if (endpoint === 'next-business' && /^IPR\d/.test(planId)) return 'indigo'
  if (endpoint === 'radian') return 'io-energy'
  return endpoint
}
