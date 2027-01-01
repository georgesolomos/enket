import { z } from 'zod'
import { normalise } from '../offer.ts'
import { controlledRates } from './controlled.ts'
import { accessTerms, discounts, feeTerms } from './conditions.ts'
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

function costs(detail: Detail, holds: Set<string>, checks: string[]) {
  const c = detail.electricityContract
  const fees = feeTerms(c['fees'])
  if (fees.hold) holds.add('additional fees unresolved')
  if (fees.annual) checks.push('annual membership includes GST')
  const discount = discounts(c['discounts'], c['benefitPeriod'])
  if (!discount) holds.add('discount basis or timing unresolved')
  if (discount?.extra || c['incentives'] !== undefined)
    checks.push('incentives and extra conditional credits excluded')
  if (c['fees'] !== undefined) checks.push('electronic bills and fee-free payment')
  if (c['greenPowerCharges'] !== undefined) checks.push('no optional GreenPower')
  let metering: string | null = null
  if (detail['meteringCharges'] !== undefined) {
    const m = meter.safeParse(detail['meteringCharges']).data?.[0]
    if (m && m.minimumValue === m.maximumValue) metering = m.minimumValue
    else holds.add('meter charge depends on installation')
  }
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
  return { daily, changes, metering, membership: fees.annual, discount }
}
function demandCheck(detail: Detail, holds: Set<string>) {
  for (const p of detail.electricityContract.tariffPeriod) {
    if (p['demandCharges'] === undefined && p.rateBlockUType !== 'demandCharges') continue
    const rates = demand.safeParse(p['demandCharges']).data
    if (!rates || rates.some((r) => /[1-9]/.test(r.amount)))
      holds.add('confirm peak demand units, hours, and billing period')
  }
}

/** Private, source-bound components for an indicative year. Preserve
 * unresolved costs, access conditions, and independent price tracks.
 * No result authorises switching, stored exports, or publication. */
export function compilePlan(detail: Detail, offer = normalise(detail)) {
  const c = detail.electricityContract
  const { checks, requires, enrolment } = accessTerms(detail)
  const holds = new Set<string>()
  const { imports, exports, vpp } = offer.interpretation
  const purchase = purchaseTrack(
    c.tariffPeriod.filter((p) => p.rateBlockUType !== 'demandCharges'),
    c['pricingModel'],
    c['timeZone'],
  )
  const credit = exportTrack(c['solarFeedInTariff'])
  const buyGap = imports.basis === 'published' ? purchase.gap : imports.basis
  let sellGap: string | null = exports.basis === 'published' ? credit.gap : exports.basis
  if (buyGap) holds.add('purchase ' + buyGap)
  if (
    offer.blockers.some(
      (b) =>
        b.affects === 'imports' && /free period|hourly cap|free hours conflict/i.test(b.reason),
    )
  )
    holds.add('conflicting free period or hourly cap')
  demandCheck(detail, holds)
  const charges = costs(detail, holds, checks)
  const circuits = controlledRates(c['controlledLoad'])
  if (
    !!circuits !== String(c['pricingModel']).endsWith('_CONT_LOAD') ||
    (!circuits && c['controlledLoad'] !== undefined)
  )
    holds.add('circuit structure unresolved')
  const control =
    /control (?:of )?your battery|remotely (?:operate|control)|dispatch your battery/i.test(
      JSON.stringify(c),
    )
  if (control || vpp.participation === 'assumed-required')
    holds.add('confirm control and reward terms')
  if (
    purchase.value &&
    credit.value?.sell.periods.length &&
    purchase.value.clock !== (c['timeZone'] ?? 'AEST')
  )
    sellGap = 'different purchase and sale clocks'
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
  return {
    purchase: buyGap ? null : purchase.value,
    buyGap,
    credit: sellGap ? null : credit.value,
    sellGap,
    charges,
    circuits,
    checks,
    requires,
    enrolment,
    vpp: vpp.participation,
    control,
    holds: [...holds],
  }
}
