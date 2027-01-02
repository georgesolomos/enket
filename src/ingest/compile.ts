import { tangoMeter } from '../national/terms.ts'
import { flowEstimate, flowPurchase } from './flow-estimate.ts'
import { z } from 'zod'
import { normalise } from '../offer.ts'
import { monthlyPeak } from './peak.ts'
import { controlledRates, overnightRate } from './controlled.ts'
import { bundledFees, accessTerms, discounts, feeTerms, daytimeRebate } from './conditions.ts'
import { purchaseTrack, exportTrack } from './tracks.ts'
import type { Detail } from './source.ts'

const amount = z.string().regex(/^\d{1,12}(?:\.\d{1,18})?$/)
const supplies = z
  .array(
    z.object({
      dailySupplyChargeType: z.literal('SINGLE'),
      dailySupplyCharge: amount,
      bandedDailySupplyCharges: z.never().optional(),
      startDate: z.string(),
      endDate: z.string(),
    }),
  )
  .min(1)
const demand = z.array(z.object({ amount })).min(1)
const meter = z.tuple([
  z.object({ period: z.literal('P1D'), minimumValue: amount, maximumValue: amount }),
])

// Owner decision, 2 January 2027. A notice with no stated fee does
// not prevent an estimate. Retain explicit amounts, including prices
// in prose, and fail closed on unrecognised fields or invalid values.
const noticeText = z
  .string()
  .refine((text) => !/(?:\$|\bAUD\s*\d|\d\s*(?:¢|c\b|cents?\b|dollars?\b)|\d+\.\d+)/i.test(text))
const zero = z.string().regex(/^0+(?:\.0+)?$/)
const notices = z.array(
  z.strictObject({
    minimumValue: zero.optional(),
    maximumValue: zero.optional(),
    period: z.string().optional(),
    description: noticeText.optional(),
    displayName: noticeText.optional(),
  }),
)

function meterCharge(detail: Detail, holds: Set<string>, checks: string[]) {
  const charges = detail['meteringCharges']
  if (charges === undefined) return null
  const daily = meter.safeParse(charges).data?.[0]
  if (daily && daily.minimumValue === daily.maximumValue) return daily.minimumValue
  const unpriced = notices.safeParse(charges)
  if (!unpriced.success) holds.add('meter charge depends on installation')
  else if (unpriced.data.length)
    checks.push('No separate metering fee included. Check whether your installation costs extra.')
  return null
}

function dailySupply(c: Contract, holds: Set<string>) {
  const supply = supplies.safeParse(
    c.tariffPeriod.filter((p) => p.rateBlockUType !== 'demandCharges'),
  ).data
  if (
    c.tariffPeriod.some(
      (p) => p.rateBlockUType === 'demandCharges' && p['dailySupplyCharge'] !== undefined,
    )
  )
    holds.add('check additional demand supply')
  if (!supply) holds.add('missing-supply')
  const seasonal = supply?.some((s) => s.dailySupplyCharge !== supply[0]!.dailySupplyCharge)
  const daily = supply?.[0]?.dailySupplyCharge ?? null
  const changes = seasonal
    ? supply!.map((p) => ({ from: p.startDate, through: p.endDate, price: p.dailySupplyCharge }))
    : null
  return { daily, changes }
}
// January Victorian Tango residential plans. Exclude only this
// conditional charge, once, and keep every other fee in the reader.
function installationFees(detail: Detail, fees: unknown, checks: string[]) {
  if (detail.brand !== 'tango' || !detail.planId.endsWith('@VEC') || !Array.isArray(fees))
    return fees
  const matching = fees.filter(
    (f) =>
      f?.type === 'OTHER' &&
      f.term === 'FIXED' &&
      f.amount === '2.75' &&
      f.description ===
        'COMMS Type 3-4 metering charge (if applicable) per meter per day. Additional fees may apply for the recovery of amounts connected with meter service provision and the installation of a new meter at your Supply Address.',
  )
  if (matching.length !== 1) return fees
  checks.push(tangoMeter)
  return fees.filter((f) => f !== matching[0])
}

function costs(detail: Detail, holds: Set<string>, checks: string[]) {
  const c = detail.electricityContract
  const { remaining, greenDaily, unresolvedGreen } = bundledFees(c, detail.brand)
  const fees = feeTerms(
    installationFees(detail, remaining, checks),
    detail.brand === 'engie' ? c['incentives'] : undefined,
  )
  if (fees.waiver)
    checks.push(
      'Includes $5 a year for My NRMA after the free first year. Check eligibility and renewal.',
    )
  if (unresolvedGreen) {
    holds.add('additional fees unresolved')
    checks.push('Confirm the bundled GreenPower fee and billing period before comparing totals.')
  }
  if (greenDaily) checks.push('Includes 14.28¢ a day for 100% GreenPower (including GST).')
  if (fees.hold) holds.add('additional fees unresolved')
  if (fees.annual) checks.push('annual membership includes GST')
  const discount = discounts(c['discounts'], c['benefitPeriod'])
  const rebate = daytimeRebate(c['discounts'])
  if (!discount && !rebate) holds.add('discount basis or timing unresolved')
  if (discount?.extra || c['incentives'] !== undefined)
    checks.push('incentives and extra conditional credits excluded')
  if (c['fees'] !== undefined) checks.push('electronic bills and fee-free payment')
  if (!greenDaily && !unresolvedGreen && c['greenPowerCharges'] !== undefined)
    checks.push('no optional GreenPower')
  const metering = meterCharge(detail, holds, checks)
  const { daily, changes } = dailySupply(c, holds)
  return { daily, changes, metering, greenDaily, membership: fees.annual, discount, rebate }
}
function demandCheck(detail: Detail, holds: Set<string>) {
  for (const p of detail.electricityContract.tariffPeriod) {
    if (p['demandCharges'] === undefined && p.rateBlockUType !== 'demandCharges') continue
    const rates = demand.safeParse(p['demandCharges']).data
    if (!rates || rates.some((r) => /[1-9]/.test(r.amount)))
      holds.add('confirm peak demand units, hours, and billing period')
  }
}

function describedTier(credit: ReturnType<typeof exportTrack>, words: string) {
  // Some timed cards put both the volume and the billing reset only
  // in the descriptions. Require the exact hours, first price, daily
  // volume, and an explicit excess link to the off-peak rate.
  const band = credit.value?.sell.periods[0]
  if (
    band &&
    !band.allowance &&
    /daily export limit of 10 kWh is reached during Peak hours between 6pm to 9pm all days/i.test(
      words,
    )
  ) {
    const tail = credit.value!.sell.default
    if (
      !tail ||
      band.from !== '18:00' ||
      band.until !== '21:00' ||
      band.price !== '0.11' ||
      !/above the Peak hour daily export, and all export during Off-Peak hours/i.test(words)
    )
      return false
    band.allowance = { firstKWh: 10, excess: tail }
  }
  return true
}
const missingAverage = () => ({
  credit: { value: null, gap: 'billing period' },
  averageMonths: undefined,
  qualification: undefined,
})

// Explicit daily language can identify split first and subsequent
// entries even on annual rate cards. An average is a different contract
// from a hard daily reset. Keep the source fields and chosen example.
function solarRates(c: Detail['electricityContract']) {
  const raw = c['solarFeedInTariff']
  const words = JSON.stringify([raw, c['incentives']])
  const average = /averag.{0,70}bill|bill.{0,70}averag/i.test(words)
  const daily =
    /first.{0,40}kwh.{0,30}(?:per day|\/day|daily exports)|daily export limit/i.test(words) &&
    /thereafter|remaining|export over|excess|above|additional|subsequent|after the first/i.test(
      words,
    )
  const credit = exportTrack(raw, daily)
  let averageMonths: 1 | 3 | undefined
  let qualification: string | undefined
  if (average && !describedTier(credit, words)) return missingAverage()
  const tier = credit.value?.sell.periods.find((p) => p.allowance)
  if (average && tier) {
    const bills = c['billFrequency']
    if (Array.isArray(bills) && bills.includes('P1M')) averageMonths = 1
    else if (Array.isArray(bills) && bills.includes('P3M')) averageMonths = 3
    if (
      !averageMonths ||
      credit.value?.sell.periods.length !== 1 ||
      tier.days !== 'daily' ||
      tier.season
    )
      return missingAverage()
    qualification =
      averageMonths === 1
        ? 'export allowance averaged over each calendar month'
        : 'export allowance averaged over each calendar quarter'
  } else if (daily && tier) qualification = 'confirm daily export threshold and reset'
  return { credit, averageMonths, qualification }
}

type Contract = Detail['electricityContract']
type Purchase = ReturnType<typeof purchaseTrack>
type Charges = ReturnType<typeof costs>
function generalModel(model: unknown) {
  if (model === 'SINGLE_RATE' || model === 'SINGLE_RATE_CONT_LOAD') return 'SINGLE_RATE' as const
  if (model === 'TIME_OF_USE' || model === 'TIME_OF_USE_CONT_LOAD') return 'TIME_OF_USE' as const
  return undefined
}

// January Dodo standing offers. Match the revision before applying
// the AER 2026–27 local daily reset to the named 24 kWh step.
const sharerRevisions = new Map([
  ['DOD1109070SRE2@EME', '2026-10-05T14:05:19.491Z'],
  ['DOD1109081SRE1@EME', '2026-06-30T14:07:34.062Z'],
  ['DOD1124948SRE2@EME', '2026-10-05T14:05:19.629Z'],
  ['DOD1212805SRE1@EME', '2026-10-20T02:35:48.968Z'],
  ['DOD1212807SRE1@EME', '2026-10-20T02:40:03.076Z'],
])
function general(detail: Detail, checks: string[]) {
  const c = detail.electricityContract
  const sharer =
    detail.brand === 'dodo' &&
    detail['type'] === 'STANDING' &&
    detail.displayName === 'Solar Sharer Offer' &&
    sharerRevisions.get(detail.planId) === detail.lastUpdated
  const ordinary = c.tariffPeriod.filter((p) => p.rateBlockUType !== 'demandCharges')
  let purchase = purchaseTrack(ordinary, c['pricingModel'], c['timeZone'])
  if (purchase.gap === 'tier reset') {
    purchase = purchaseTrack(
      ordinary,
      c['pricingModel'],
      c['timeZone'],
      JSON.stringify(c['incentives'] ?? []),
      sharer,
    )
    if (purchase.value) checks.push('daily reset from the stated free usage limit')
  }
  return purchase
}
function checkRebate(charges: Charges, purchase: Purchase, holds: Set<string>, checks: string[]) {
  if (charges.rebate) {
    const p = purchase.value?.buy
    const minimum = Number(charges.rebate.price) / 1.1
    if (
      !p ||
      Number(p.default) < minimum ||
      p.periods.some((b) => Number(b.price) < minimum || b.allowance !== undefined)
    ) {
      charges.rebate = undefined
      holds.add('check daytime rebate against purchase rates')
    } else checks.push('daytime usage rebate on the contract clock')
  }
}
function meteredCircuits(c: Contract, holds: Set<string>) {
  const overnight = overnightRate(c['controlledLoad'], c['timeZone'])
  const circuits = overnight ? [overnight] : controlledRates(c['controlledLoad'])
  if (
    !!circuits !== String(c['pricingModel']).endsWith('_CONT_LOAD') ||
    (!circuits && c['controlledLoad'] !== undefined)
  )
    holds.add('circuit structure unresolved')

  return circuits
}
// January 2027 ZEROHERO listings put the conditions in description
// (EME) or eligibility (Victoria). These warnings confer no rights.
// See audit/market/incentives.md and VPP terms 240603, clauses 3–4.
function batteryConditions(detail: Detail, checks: string[]) {
  const c = detail.electricityContract
  if (
    detail.brand.toLowerCase() !== 'globird' ||
    !/\bZEROHERO\b/i.test(detail.displayName) ||
    !String(c['terms']).includes(
      'all other requirements of the Virtual Power Plant Terms and Conditions',
    )
  )
    return false

  checks.push('VPP terms allow remote battery control even if you set your own timers')
  const incentives = JSON.stringify(c['incentives'] ?? [])
  if (
    incentives.includes(
      '$1/Day when imports are 0.03 kWh/hour or less, between 6pm-9pm (Local Time).',
    )
  )
    checks.push(
      'Excluded $1 daily reward. Confirm whether exactly 0.03 kWh in any hour from 6 pm to 9 pm local time qualifies',
    )
  const premium =
    /"(8|10) cents\/kWh applies to the first 15 kWh of exports between 6pm-9pm \(Local Time\) everyday, and is inclusive of any other Feed-in tariff as applicable in Energy Plan\."/.exec(
      incentives,
    )
  if (premium)
    checks.push(
      'Excluded ' +
        premium[1] +
        '¢/kWh total for the first 15 kWh exported daily from 6 pm to 9 pm local time. Confirm stored exports',
    )
  if (incentives.includes('Critical Peak-'))
    checks.push('Excluded event credits. Check event notices and meter requirements')
  return true
}

function explain(
  c: Contract,
  checks: string[],
  purchase: Purchase,
  credit: ReturnType<typeof solarRates>['credit'],
  sellGap: string | null,
) {
  if (sellGap) checks.push('export credit unresolved')
  else checks.push('direct exports only, no government scheme')
  if (
    JSON.stringify(c['solarFeedInTariff'] ?? []).includes('timeVaryingTariffs') &&
    credit.value &&
    !credit.value.sell.periods.length
  )
    checks.push('confirm flat export option')
  if (purchase.value?.buy.periods.some((p) => p.allowance === null))
    checks.push('confirm free allowance and excess rate')
  if (purchase.value?.buy.periods.some((p) => p.allowance))
    checks.push('confirm daily allowance and battery access')
  if (!c['timeZone']) checks.push('AEST default')
}
function creditGap(
  c: Contract,
  purchase: Purchase,
  credit: ReturnType<typeof solarRates>['credit'],
  basis: string,
) {
  if (
    purchase.value &&
    credit.value?.sell.periods.length &&
    purchase.value.clock !== (c['timeZone'] ?? 'AEST')
  )
    return 'different purchase and sale clocks'
  return basis === 'published' ? credit.gap : basis
}
// January 2027 Victorian cards encode a nominal microdollar. Only
// accept a matching explicit zero, clock, tranche, and excess rate.
function freeIncentive(d: Detail, p: NonNullable<Purchase['value']>) {
  if (
    d.brand !== 'globird' ||
    !d.planId.endsWith('MR@VEC') ||
    p.clock !== 'LOCAL' ||
    d['type'] !== 'MARKET'
  )
    return false
  const lunch = d.displayName.includes('FREELUNCH')
  if (!lunch && !d.displayName.includes('FOUR4FREE')) return false
  const text = lunch
    ? '$0.00 for the first 24kwh/day between 11am-2pm (Local Time), excluding controlled load.'
    : '$0.00 for the first 30 kWh/day between 11am-3pm (Local Time), excluding controlled load.'
  const terms = d.electricityContract['incentives']
  if (!Array.isArray(terms) || !terms.some((t) => t?.eligibility === text)) return false
  const bands = p.buy.periods.filter((b) => b.price === '0.000001')
  const band = bands[0],
    tier = band?.allowance
  if (
    bands.length !== 1 ||
    !band ||
    band.season ||
    band.pool !== undefined ||
    band.days !== 'daily' ||
    band.from !== '11:00' ||
    band.until !== (lunch ? '14:00' : '15:00') ||
    !tier ||
    tier === 'uncapped' ||
    tier.firstKWh !== (lunch ? 24 : 30) ||
    !tier.excess ||
    Number(tier.excess) <= 0
  )
    return false
  band.price = '0'
  return true
}

/** Private, source-bound components for an indicative year. Preserve
 * unresolved costs, access conditions, and independent price tracks.
 * No result authorises switching, stored exports, or publication. */
export function compilePlan(detail: Detail, offer = normalise(detail)) {
  const c = detail.electricityContract
  const { checks, requires, enrolment, signUp, overnight } = accessTerms(detail)
  const holds = new Set<string>()
  const { imports, exports, vpp } = offer.interpretation
  const ordinary = general(detail, checks)
  const purchase = ordinary.gap === 'tier reset' ? (flowPurchase(detail) ?? ordinary) : ordinary
  const { credit, averageMonths, qualification } = solarRates(c)
  if (qualification) checks.push(qualification)
  const sellGap = creditGap(c, purchase, credit, exports.basis)
  // An empty list and an omitted list give no tariff. Preserve malformed
  // entries, market-linked pricing, and conflicting wording as unresolved.
  const feed = c['solarFeedInTariff']
  const missingFeedInTariff =
    (feed === undefined || (Array.isArray(feed) && !feed.length)) &&
    exports.source === '/electricityContract/solarFeedInTariff' &&
    exports.basis === 'unresolved'
  if (
    offer.blockers.some(
      (b) =>
        b.affects === 'imports' && /free period|hourly cap|free hours conflict/i.test(b.reason),
    )
  )
    holds.add('conflicting free period or hourly cap')
  if (
    holds.has('conflicting free period or hourly cap') &&
    purchase.value &&
    freeIncentive(detail, purchase.value)
  ) {
    holds.delete('conflicting free period or hourly cap')
    checks.push('Free general usage up to the listed daily limit. Controlled load is separate.')
  }
  const peak = monthlyPeak(c)
  if (!peak) demandCheck(detail, holds)
  else checks.push('monthly maximum half-hour demand, check interval peaks')

  const charges = costs(detail, holds, checks)
  const flow =
    (imports.basis === 'adjusted' || imports.basis === 'unresolved') &&
    flowEstimate(detail, purchase.value, checks, holds)
  const buyGap = flow ? null : imports.basis === 'published' ? ordinary.gap : imports.basis
  if (buyGap) holds.add('purchase ' + buyGap)
  checkRebate(charges, purchase, holds, checks)
  const circuits = meteredCircuits(c, holds)
  const control =
    batteryConditions(detail, checks) ||
    /control (?:of )?your battery|remotely (?:operate|control)|dispatch your battery/i.test(
      JSON.stringify(c),
    )
  if (control || vpp.participation === 'assumed-required')
    holds.add('confirm control and reward terms')
  explain(c, checks, purchase, credit, sellGap)
  return {
    pricingModel: generalModel(c['pricingModel']),
    ...(flow && { flow }),
    peak,
    averageMonths: sellGap ? undefined : averageMonths,
    purchase: buyGap ? null : purchase.value,
    buyGap,
    credit: sellGap ? null : credit.value,
    sellGap,
    missingFeedInTariff,
    charges,
    circuits,
    ...(Array.isArray(c['controlledLoad']) &&
      c['controlledLoad'].length === 1 && { singleCircuit: true }),
    checks,
    requires,
    enrolment,
    signUp,
    overnight,
    vpp: vpp.participation,
    control,
    holds: [...holds],
  }
}
