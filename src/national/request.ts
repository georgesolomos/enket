import { schedule, type Schedule } from './schedule.ts'
import { z } from 'zod'
import { digest, instant, label, postcode } from './terms.ts'
import { demandScale, regionalUse } from './demand.ts'
import { solarForHome, exampleUse } from './usage.ts'
import type { Site } from './regions.ts'

// First-visit examples from README.md. Capacity applies only to equipment
// the household owns. The shared inverter and export limit are editable.
const exampleBatteryKWh = 32
const exampleSolarKW = 10
const exampleInverterKW = 10
const exampleExportLimitKW = 10

// Household controls accept hundredths of kW or kWh, except that reserve
// retains individual Wh. Solar edits scale the original seasonal profile.
const quantity = z.number().min(0).max(100).multipleOf(0.01)
const solarPercent = z.int().min(0).max(150).default(100)
const willingness = z.enum(['ask', 'allow', 'decline']).default('ask')
const home = z
  .strictObject({
    postcode,
    solar: z.boolean(),
    battery: z.boolean(),
    solarKW: quantity.positive().optional(),
    usableKWh: quantity.positive().optional(),
    inverterKW: quantity.default(exampleInverterKW),
    reserveKWh: z.number().min(0).max(100).multipleOf(0.001).optional(),
    importLimitKW: quantity.optional(),
    exportLimitKW: quantity.default(exampleExportLimitKW),
    // Resolve each blank after supply confirmation. Zero is an explicit edit.
    // Mean daily kWh over Oct–Mar or Apr–Sep. Solar is bounded again
    // after resolving the panel size and the reviewed monthly yields.
    summerDailyKWh: quantity.optional(),
    winterDailyKWh: quantity.optional(),
    summerSolarKWh: z.number().min(0).max(2400).multipleOf(0.1).optional(),
    winterSolarKWh: z.number().min(0).max(2400).multipleOf(0.1).optional(),
    heatingKW: quantity.optional(),
    summerMiddayKWh: quantity.optional(),
    eveningKWh: quantity.optional(),
    overnightKWh: quantity.optional(),
    summerSolarPercent: solarPercent,
    winterSolarPercent: solarPercent,
    solarYieldKWhPerKW: quantity.max(24).optional(),
    // 'only' excludes paid refills without changing the household's sale strategy.
    freeCharging: willingness.unwrap().or(z.literal('only')).default('ask'),
  })
  .refine((h) => h.summerSolarKWh === undefined || h.summerSolarPercent === 100)
  .refine((h) => h.winterSolarKWh === undefined || h.winterSolarPercent === 100)
  .refine(({ reserveKWh, battery, usableKWh }) => {
    if (reserveKWh === undefined) return true
    const installedKWh = battery ? (usableKWh ?? exampleBatteryKWh) : 0
    return reserveKWh <= installedKWh
  })

// The bill editor accepts up to four whole and eight fractional digits.
// A valid catalogue period can still be too precise for the editor.
const dollars = z.string().regex(/^\d{1,4}(?:\.\d{1,8})?$/)
const purchase = dollars.regex(/[1-9]/)
const percent = z.int().min(0).max(100)
const periods = z.strictObject({
  buy: schedule.shape.buy.shape.periods,
  sell: schedule.shape.sell.shape.periods,
})
type Overrides = z.infer<typeof periods>
/** Upgrade the original daily evening exception without inferring an export credit. */
export function householdPeriods(m: {
  periods?: Overrides | undefined
  peakAUDPerKWh?: string | undefined
}): Overrides {
  if (m.periods) return m.periods
  return {
    buy: m.peakAUDPerKWh
      ? [{ days: 'daily', from: '16:00', until: '20:00', price: m.peakAUDPerKWh }]
      : [],
    sell: [],
  }
}
/** A bill describes direct solar only. It grants no stored export permission. */
export function householdSchedule(m: NonNullable<Query['manual']>): Schedule {
  const { buy, sell } = householdPeriods(m)
  return {
    clock: 'LOCAL',
    buy: { default: m.usageAUDPerKWh, periods: buy },
    sell: { default: m.directAUDPerKWh ?? null, periods: sell },
  }
}
// Household rates cover complete, repeating local periods only. The
// editor requires an excess price whenever a finite allowance is entered.
function completeBillPeriod(row: Overrides['buy'][number]) {
  if (row.season || row.houseOnly || row.until === '24:00') return false
  if (!dollars.safeParse(row.price).success) return false
  const { allowance } = row
  if (allowance === null) return false
  if (allowance === undefined || allowance === 'uncapped') return true
  return dollars.safeParse(allowance.excess).success
}

const manual = z
  .strictObject({
    periods: periods.optional(),
    name: label,
    postcode,
    distributor: label,
    supplyAUD: dollars,
    usageAUDPerKWh: purchase,
    peakAUDPerKWh: purchase.optional(),
    directAUDPerKWh: dollars.optional(),
  })
  .superRefine((m, ctx) => {
    if (!m.periods) return
    if (m.peakAUDPerKWh !== undefined)
      ctx.addIssue({ code: 'custom', path: ['peakAUDPerKWh'], message: 'Use only one schedule' })
    const { buy, sell } = m.periods
    const parsed = schedule.safeParse({
      clock: 'LOCAL',
      buy: { default: m.usageAUDPerKWh, periods: buy },
      sell: { default: m.directAUDPerKWh ?? null, periods: sell },
    })
    if (!parsed.success)
      for (const issue of parsed.error.issues) {
        const [side, , ...path] = issue.path
        ctx.addIssue({ code: 'custom', path: ['periods', side!, ...path], message: issue.message })
      }
    for (const side of ['buy', 'sell'] as const)
      for (const [i, row] of m.periods[side].entries()) {
        if (!completeBillPeriod(row))
          ctx.addIssue({
            code: 'custom',
            path: ['periods', side, i],
            message: 'Enter a complete bill period',
          })
      }
  })
export const request = z
  .strictObject({
    at: instant,
    home,
    gridCharging: willingness,
    storedSales: willingness,
    vpp: willingness,
    retailerControl: willingness,
    strategy: z.enum(['balanced', 'set-and-forget', 'maximise-earnings']).default('balanced'),
    // The website compares today's prices. Historical studies require
    // explicit coverage of every priced day unless they opt in.
    estimateAtListedRates: z.boolean().optional(),
    includeOffers: z
      .strictObject({ seniors: z.boolean(), ev: z.boolean() })
      .default({ seniors: false, ev: false }),
    payment: z
      .strictObject({ payOnTime: z.boolean(), directDebit: z.boolean() })
      .default({ payOnTime: true, directDebit: true }),
    circuit: z.enum(['yes', 'no', 'unsure']).default('unsure'),
    // Default annual AUD gap for calling a pair close. Equality is outside.
    closeThresholdAUD: z
      .number()
      .nonnegative()
      .max(Number.MAX_SAFE_INTEGER / 100)
      .refine((amount) => /^\d+(?:\.\d{1,2})?$/.test(String(amount)))
      .default(50),
    manual: manual.optional(),
    usage: z.enum(['any', 'single', 'timed']).default('any'),
    saleSharePercent: percent.optional(),
    rewardPercent: z.record(digest, percent).default({}),
    current: digest.optional(),
    hiddenRetailers: z.array(label).default([]),
    starredKeys: z.array(digest).default([]),
    keptKeys: z.array(digest).default([]),
    lookup: z.strictObject({ endpoint: z.string().optional(), planId: z.string() }).optional(),
    search: z.string().default(''),
    shortlistOnly: z.boolean().default(false),
    noVppOnly: z.boolean().default(false),
    freeHoursOnly: z.boolean().default(false),
    eveningBoostOnly: z.boolean().default(false),
    descending: z.boolean().optional(),
    sort: z.enum(['name', 'retailer', 'annual', 'summer', 'winter']).default('retailer'),
    exportPair: z
      .tuple([digest, digest])
      .refine(([a, b]) => a !== b)
      .optional(),
  })
  .refine((q) => !(q.manual && q.current))
export type HomeRequest = z.input<typeof request>
export type Query = z.output<typeof request>
/** Protect 10% of usable kWh by default. An explicit floor, including zero, wins. */
export function reserveFor(usableKWh: number) {
  return Math.round(usableKWh * 100) / 1000
}

function householdUse(home: Query['home'], usageRegion: Site['usageRegion']) {
  const example = usageRegion && regionalUse(usageRegion)
  // The winter input is average kW over 11–15. Summer takes the full kWh.
  const winterKW = example ? example.winterMiddayKWh / 4 : exampleUse.heatingKW
  const summerKWh = example?.summerMiddayKWh ?? exampleUse.summerMiddayKWh
  const base = {
    ...(usageRegion && { usageRegion }),
    summerMiddayKWh: home.summerMiddayKWh ?? summerKWh,
    heatingKW: home.heatingKW ?? winterKW,
    eveningKWh: home.eveningKWh ?? (example ?? exampleUse).eveningKWh,
    overnightKWh: home.overnightKWh ?? (example ?? exampleUse).overnightKWh,
  }
  if (home.summerDailyKWh === undefined && home.winterDailyKWh === undefined)
    return { ...base, dailyScale: undefined }
  const use = { ...base, winterMiddayKWh: base.heatingKW * 4 }
  return {
    ...base,
    dailyScale: {
      summer: demandScale(usageRegion, use, false, home.summerDailyKWh),
      winter: demandScale(usageRegion, use, true, home.winterDailyKWh),
    },
  }
}

/** Resolve missing usage amounts from the reviewed site independently of
 * ownership. Apply sizes only to installed equipment. A missing solar yield
 * still holds solar-dependent examples. */
export function assumptions(q: Query, site: Site | undefined) {
  const { home, strategy, gridCharging, storedSales, vpp, retailerControl, payment } = q

  const usableKWh = home.battery ? (home.usableKWh ?? exampleBatteryKWh) : 0
  const solarKW = home.solar ? (home.solarKW ?? exampleSolarKW) : 0
  let solarYield = site?.solarYield ?? null
  if (home.solarYieldKWhPerKW !== undefined)
    solarYield = Array<number>(12).fill(home.solarYieldKWhPerKW)
  if (!solarKW) solarYield = Array<number>(12).fill(0)
  return {
    ...home,
    ...householdUse(home, site?.usageRegion),
    usableKWh,
    solarKW,
    reserveKWh: home.reserveKWh ?? reserveFor(usableKWh),
    solarYield: solarForHome(solarYield, solarKW, home),
    solarCity: solarKW ? site?.solarCity : undefined,
    zone: site?.zone ?? null,
    efficiencyEachWay: 0.95,
    saleSharePercent: q.saleSharePercent,
    rewardPercent: q.rewardPercent,
    ...(q.estimateAtListedRates && { estimateAtListedRates: true }),
    includeOffers: q.includeOffers,
    strategy: home.battery ? strategy : null,
    gridCharging,
    storedSales,
    vpp,
    retailerControl,
    payment,
  }
}
// Internal cost check only. The request schema has no weather or appliance input.
export type Settings = ReturnType<typeof assumptions> & {
  eveningVariation?: 'mild' | 'busy'
}
