import { controlledRates } from './controlled.ts'
import { z } from 'zod'
import type { Recurring } from '../national/terms.ts'
import type { Detail } from './source.ts'
import { purchaseTrack } from './tracks.ts'

type Purchase = NonNullable<ReturnType<typeof purchaseTrack>['value']>
const hourly = /up to 8kWh\/hr, capped (?:at 32kWh over 4 hrs|32kWh\/4hrs)/i
// Victorian cards omit the reset period. Only retry the exact 4Free
// shape with explicit hourly limits. splitHours verifies the resulting track.
const freeBlock = z.looseObject({
  timeOfUseRates: z.array(z.looseObject({ displayName: z.string(), period: z.never().optional() })),
})
/** Resolve Victorian 4Free imports for a daily 32 kWh block. Keep
 * the source unchanged and require the separate hourly check below. */
export function flowPurchase(d: Detail) {
  const c = d.electricityContract
  if (
    d.brand !== 'flow-power' ||
    !d.planId.endsWith('MR@VEC') ||
    !d.displayName.startsWith('4Free') ||
    !hourly.test(String(c['variation']))
  )
    return
  const block = z.tuple([freeBlock]).safeParse(c.tariffPeriod).data?.[0]
  if (!block) return
  for (const rate of block.timeOfUseRates)
    if (rate.displayName === '4Free window') Object.assign(rate, { period: 'P1D' })
  return purchaseTrack([block], c['pricingModel'], c['timeZone'])
}

// Flow quotes one representative paid price per household profile.
// Four distinct period objects give dispatch four independent 8 kWh pools.
function splitHours({ buy }: Purchase, variation: string) {
  const [band] = buy.periods
  const tier = band?.allowance
  if (
    !band ||
    buy.periods.length !== 1 ||
    band.days !== 'daily' ||
    band.season ||
    band.pool !== undefined ||
    band.from !== '11:00' ||
    band.until !== '15:00' ||
    Number(band.price) !== 0 ||
    band.price === null ||
    !tier ||
    tier === 'uncapped' ||
    tier.firstKWh !== 32 ||
    tier.excess !== buy.default ||
    !hourly.test(variation)
  )
    return false
  buy.periods = [11, 12, 13, 14].map((hour) => ({
    ...band,
    from: hour + ':00',
    until: hour + 1 + ':00',
    allowance: { firstKWh: 8, excess: tier.excess },
  }))
  return true
}

// The Victorian single controlled rate remains payable throughout
// the day. Only the general circuit can use the hourly allowance.
function separate4Free(d: Detail) {
  const c = d.electricityContract
  const rates = controlledRates(c['controlledLoad'])
  return (
    d.planId.endsWith('MR@VEC') &&
    d.displayName.startsWith('4Free') &&
    c['pricingModel'] === 'TIME_OF_USE_CONT_LOAD' &&
    rates?.length === 1 &&
    !!rates[0]?.rate
  )
}

/** Estimate Flow market imports from the profile's AUD/kWh schedule before
 * GST. Never stack a second monthly adjustment. Metering follows
 * the shared fee rule. See audit/market/estimates.md. */
export function flowEstimate(
  d: Detail,
  purchase: Purchase | null,
  checks: string[],
  holds: Set<string>,
) {
  const c = d.electricityContract
  const variation = String(c['variation'])
  if (
    d.brand !== 'flow-power' ||
    !/^FP1[0-9]+MRE[0-9]+@EME$|^FLO[0-9]+MR@VEC$/.test(d.planId) ||
    !purchase ||
    purchase.clock !== 'LOCAL' ||
    (c['controlledLoad'] !== undefined && !separate4Free(d)) ||
    !/^(Flow Home|Happy Hour(?: Plus)?|4Free)( Battery.*Variable Prices \(estimate\))?$/.test(
      d.displayName,
    ) ||
    !/^Usage rates (are not|aren’t) fixed\./.test(variation) ||
    !Number(purchase.buy.default)
  )
    return false
  if (d.displayName.startsWith('4Free')) {
    if (!splitHours(purchase, variation)) return false
    holds.delete('conflicting free period or hourly cap')
    if (c['controlledLoad'] !== undefined)
      checks.push('4Free applies to general usage only. Check the separate circuit rate.')
    checks.push('4Free includes up to 8 kWh each hour from 11 am to 3 pm, at most 32 kWh daily')
  } else if (purchase.buy.periods.length || holds.has('conflicting free period or hourly cap'))
    return false
  checks.push(
    'Uses Flow’s listed usage estimate all year. Your monthly adjustment depends on when you buy power and wholesale prices.',
  )
  return true
}

/** Share the published daily evening tier between solar and battery sales
 * for matching local Flow schedules. No grid resale or remote control. */
export function flowExports(row: Recurring) {
  if (row.name.startsWith('Happy Hour Plus')) {
    for (const need of ['solar', 'battery'] as const)
      if (!row.requires.includes(need)) row.requires.push(need)
    row.checks.push(
      'Happy Hour Plus trial sign-up ends 28 February 2027. Joining permits a two-way network tariff where available. Check July rates.',
    )
    if (Date.parse(row.reviewedAt) >= Date.parse('2027-03-01T00:00:00+10:00'))
      row.enrolment = 'closed'
  }
  const s = row.schedule
  if (
    row.endpoint !== 'flow-power' ||
    row.offerType !== 'MARKET' ||
    row.vpp !== 'not-indicated' ||
    row.retailerControl !== 'not-indicated' ||
    !s ||
    s.clock !== 'LOCAL' ||
    s.stored ||
    s.sell.default !== '0.00' ||
    s.sell.periods.length !== 1 ||
    row.automatic?.averageMonths
  )
    return
  const [p] = s.sell.periods
  const tier = p?.allowance
  if (
    !p ||
    p.days !== 'daily' ||
    p.season ||
    p.from !== '17:30' ||
    p.until !== '21:30' ||
    !tier ||
    tier === 'uncapped' ||
    tier.firstKWh !== 15 ||
    tier.second ||
    !tier.excess ||
    Number(tier.excess) <= 0 ||
    Number(p.price) < Number(tier.excess)
  )
    return
  s.sharedExportTier = true
  s.stored = { default: null, periods: [{ ...p }] }
  row.checks = row.checks.filter((c) => c !== 'direct exports only, no government scheme')
  row.checks.push(
    'Direct solar and stored solar share the first 15 kWh each evening. Check export limits and government scheme eligibility.',
  )
}
