import { compilePlan } from './compile.ts'
import { z } from 'zod'
import { missingUnit } from '../interpret/bands.ts'
import { normalise } from '../offer.ts'
import { track } from '../national/schedule.ts'
import type { Detail } from './source.ts'
import { PurchaseScheduleError, timedDraft } from './timed.ts'
import { controlledRates } from './controlled.ts'

type Offer = ReturnType<typeof normalise>
type Contract = Detail['electricityContract']
const amount = z.string().regex(/^\d{1,12}(?:\.\d{1,18})?$/)
const positive = amount.regex(/[1-9]/)
const rate = z.strictObject({
  unitPrice: positive,
  measureUnit: z.literal('KWH').optional(),
})
const period = z.object({
  dailySupplyChargeType: z.literal('SINGLE'),
  dailySupplyCharge: amount,
  bandedDailySupplyCharges: z.never().optional(),
  demandCharges: z.never().optional(),
  timeZone: z.never().optional(),
})
const single = period.extend({
  startDate: z.string(),
  endDate: z.string(),
  rateBlockUType: z.literal('singleRate'),
  timeOfUseRates: z.never().optional(),
  singleRate: z.object({
    rates: z.tuple([rate]),
    generalUnitPrice: z.never().optional(),
  }),
})

// CDR v3 EnergyPlanTariffPeriodV2, checked 1 January 2027. Only an
// omitted usage measure defaults to KWH. Preserve the wire observation.
// https://consumerdatastandardsaustralia.github.io/standards/#energyplantariffperiodv2
function flatPurchases(c: Contract) {
  const parsed = z.array(single).min(1).max(12).safeParse(c.tariffPeriod)
  if (!parsed.success) return null
  const prices = Array<string>(366).fill('')
  for (const p of parsed.data) {
    const start = dayNumber(p.startDate)
    const end = dayNumber(p.endDate)
    if (start === null || end === null) return null
    for (let i = start; i <= end + (end < start ? 366 : 0); i++) {
      if (prices[i % 366]) return null
      prices[i % 366] = p.singleRate.rates[0].unitPrice
    }
  }
  if (prices.includes('')) return null
  const ordinary = prices[0]!
  const periods = parsed.data.flatMap((p) => {
    const price = p.singleRate.rates[0].unitPrice
    if (price === ordinary) return []
    const season = { from: p.startDate, through: p.endDate }
    return [{ price, season, days: 'daily' as const, from: '00:00', until: '24:00' }]
  })
  return { default: ordinary, periods }
}

function dayNumber(date: string) {
  const value = '2000-' + date
  if (!z.iso.date().safeParse(value).success) return null
  return (Date.parse(value) - Date.UTC(2000, 0, 1)) / 86_400_000
}

function purchases(c: Contract, evidence: Set<string>) {
  if (c['pricingModel'] === 'SINGLE_RATE') return flatPurchases(c)
  if (c['pricingModel'] !== 'TIME_OF_USE') return null
  try {
    const { buy, exclusive } = timedDraft(c.tariffPeriod)
    if (exclusive) evidence.add('exclusive-end')
    return buy
  } catch (error) {
    if (error instanceof z.ZodError || error instanceof PurchaseScheduleError) return null
    throw error
  }
}

function importGaps(offer: Offer, engine: Set<string>, evidence: Set<string>) {
  const { imports, effort, freeImport } = offer.interpretation
  if (effort.some((e) => e.kind === 'demand')) engine.add('demand')
  if (imports.basis === 'adjusted' || imports.basis === 'wholesale') engine.add(imports.basis)
  if (imports.basis === 'unresolved') evidence.add('purchase-basis')
  if (freeImport.length) engine.add('free-window')
  for (const b of offer.blockers) {
    if (b.affects === 'supply') evidence.add('daily-supply')
    if (b.affects !== 'imports') continue
    if (b.code === 'tier') engine.add('purchase-tier')
    else if (b.reason !== missingUnit) evidence.add('purchase-conflict')
  }
}

function purchaseTerms(offer: Offer, c: Contract, engine: Set<string>, evidence: Set<string>) {
  importGaps(offer, engine, evidence)
  if (engine.size || evidence.size) return null
  const periods = z.array(period).min(1).safeParse(c.tariffPeriod)
  if (!periods.success) {
    evidence.add('supply-or-clock')
    return null
  }
  const supplyAUD = periods.data[0]!.dailySupplyCharge
  if (periods.data.some((p) => p.dailySupplyCharge !== supplyAUD)) {
    engine.add('seasonal-supply')
    return null
  }
  const buy = track.safeParse(purchases(c, evidence))
  if (!buy.success) {
    engine.add('purchase-calendar')
    return null
  }
  // A constant all-day price has no clock boundary to convert.
  const constant = c['pricingModel'] === 'SINGLE_RATE' && !buy.data.periods.length
  const clock = constant && c['timeZone'] === undefined ? 'LOCAL' : c['timeZone']
  if (clock !== 'LOCAL' && clock !== 'AEST') {
    evidence.add('clock')
    return null
  }
  return { supplyAUD, clock, buy: buy.data } as const
}

const credit = z.object({
  payerType: z.literal('RETAILER'),
  scheme: z.enum(['OTHER', 'CURRENT']),
  tariffUType: z.literal('singleTariff'),
  timeVaryingTariffs: z.never().optional(),
  singleTariff: z.object({
    rates: z.tuple([rate.extend({ unitPrice: amount })]),
  }),
  startDate: z.iso.date().optional(),
  endDate: z.iso.date().optional(),
})

function directCredit(offer: Offer, engine: Set<string>, evidence: Set<string>) {
  const { exports, timedExport } = offer.interpretation
  const value = offer.detail.electricityContract['solarFeedInTariff']
  if (timedExport.length) engine.add('timed-export')
  if (Array.isArray(value) && value.length > 1) engine.add('multiple-credits')
  if (exports.bands.some((b) => b.rates.length > 1 || b.rates.some((r) => r.volume !== undefined)))
    engine.add('export-tier')
  const result = z.tuple([credit]).safeParse(value)
  const conflict = offer.blockers.some(
    (b) => b.affects === 'exports' && b.code !== 'feed-in-entitlement' && b.reason !== missingUnit,
  )
  if (!result.success || conflict || exports.basis !== 'published') {
    evidence.add('direct-credit')
    return null
  }
  const [{ scheme, startDate: from, endDate: through, singleTariff }] = result.data
  if (scheme === 'CURRENT') evidence.add('current-scheme')
  if (Boolean(from) !== Boolean(through) || (from && through && from > through)) {
    evidence.add('credit-dates')
    return null
  }
  const dates = from && through ? { from, through } : ('revision' as const)
  const { unitPrice, measureUnit } = singleTariff.rates[0]
  return { dates, unitPrice, defaultKWh: measureUnit === undefined }
}

function readCircuits(offer: Offer, engine: Set<string>, evidence: Set<string>) {
  const c = offer.detail.electricityContract
  const model = c['pricingModel']
  const separate = typeof model === 'string' && model.endsWith('_CONT_LOAD')
  if (c['controlledLoad'] === undefined && !separate)
    return { purchase: purchaseTerms(offer, c, engine, evidence) }
  const pricingModel = separate ? model.slice(0, -'_CONT_LOAD'.length) : null
  const general = pricingModel
    ? purchaseTerms(offer, { ...c, pricingModel }, engine, evidence)
    : null
  engine.add('controlled-load')
  const controlled = controlledRates(c['controlledLoad'])
  if (!controlled || !separate) evidence.add('circuit-structure')
  if (controlled?.some((b) => !b.rate)) engine.add('controlled-rate')
  if (controlled?.some((b) => b.rate?.supplyAUD === null)) evidence.add('circuit-supply')
  if (controlled?.some((b) => b.rate?.from || b.rate?.through)) evidence.add('circuit-dates')
  if (controlled && controlled.length > 1) evidence.add('circuit-choice')
  return { purchase: null, general, controlled }
}

/**
 * Read a residential electricity v3 detail into private, unapproved terms.
 * Keep original AUD/day and AUD/kWh strings before purchase GST. An explicit
 * zero direct credit survives. Null means unresolved, never a free rate.
 * Report unsupported structures separately from evidence needing review.
 */
export function processPlan(detail: Detail) {
  if (detail.customerType !== 'RESIDENTIAL' || detail.fuelType !== 'ELECTRICITY')
    throw Error('Expected residential electricity')
  const offer = normalise(detail)
  const engine = new Set<string>()
  const evidence = new Set<string>()
  const circuits = readCircuits(offer, engine, evidence)
  const direct = directCredit(offer, engine, evidence)
  const c = detail.electricityContract
  if (c['discounts'] !== undefined) engine.add('discounts')
  if (c['incentives'] !== undefined) evidence.add('incentives')
  if (c['benefitPeriod'] !== undefined) evidence.add('benefit-period')
  if (detail['meteringCharges'] !== undefined) engine.add('metering-charges')
  if (offer.interpretation.vpp.participation !== 'not-indicated') engine.add('participation')
  if (c['fees'] !== undefined) evidence.add('fees')
  if (c['greenPowerCharges'] !== undefined) evidence.add('green-power')
  if (c['eligibility'] !== undefined) evidence.add('eligibility')
  const defaultKWh = offer.interpretation.imports.issues
    .filter((i) => i.reason === missingUnit)
    .map((i) => i.path)
  return {
    compiled: compilePlan(detail, offer),
    ...circuits,
    direct,
    defaultKWh,
    engine: [...engine],
    evidence: [...evidence],
  }
}
