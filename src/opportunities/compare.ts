import { z } from 'zod'
import { displayAUD, priceUnits, scale } from '../billing/money.ts'
import { durationWh, ratio, unresolved } from './bounds.ts'
import type { DayAssessment } from './day.ts'

const price = z.string().regex(/^-?\d+(?:\.\d{1,18})?$/)
const demand = z.strictObject({
  shortfallWh: z.int().nonnegative().nullable(),
  durationMinutes: z.int().positive().max(1440),
  inverterAvailableW: z.int().nonnegative().nullable(),
  candidateAUDPerKWh: price,
  alternativeAUDPerKWh: price,
  extraDailyAUD: price,
  // Compare identical household imports in the free window, or isolate later demand.
  alternativeWindowAUDPerKWh: price.or(z.literal('exclude')),
})
export type Demand = z.infer<typeof demand>
// Work in watt-minutes to retain fractional Wh of direct consumption.
// One kWh is 60,000 watt-minutes, with prices on the billing scale.
const denominator = 60n * 1000n * scale

function outcome(margin: bigint) {
  if (margin < 0n) return 'behind'
  return margin === 0n ? 'tie' : 'ahead'
}

function windowSaving(
  result: DayAssessment,
  minutes: number,
  windowPrice: Demand['alternativeWindowAUDPerKWh'],
) {
  // Keep W × minutes here. Direct household consumption may span a fraction of a Wh.
  if (minutes === 0 || windowPrice === 'exclude') return 0n
  const { houseImportW } = result.day.charge
  const { dailyWh } = result.terms.charge
  if (houseImportW === null || dailyWh === null)
    return unresolved('Confirm household imports and allowance')
  const used = BigInt(houseImportW) * BigInt(minutes)
  if (dailyWh !== 'uncapped' && used > 60n * BigInt(dailyWh))
    return unresolved('Confirm the price for household imports beyond the free allowance')
  return used * priceUnits(windowPrice)!
}

/**
 * Compare the same later shortfall under two constant rates. The threshold
 * is the first whole Wh that covers the additional cost after direct savings.
 */
export function compareShortfall(result: DayAssessment, input: Demand) {
  const assumptions = demand.parse(input)
  const { shortfallWh, durationMinutes, inverterAvailableW } = assumptions
  if (result.screen.dispatchHold) return unresolved(result.screen.dispatchHold)
  if (!result.alternatives) return unresolved('Resolve the plan and schedule before comparing')
  const { charge } = result.alternatives
  if (result.blockers.some((b) => b.affects === 'imports'))
    return unresolved('Resolve the import schedule')
  if (shortfallWh === null) return unresolved('Confirm the later household shortfall')
  const candidate = priceUnits(assumptions.candidateAUDPerKWh)!
  const alternative = priceUnits(assumptions.alternativeAUDPerKWh)!
  if (candidate <= 0n) return unresolved('A positive avoided import rate is required')
  const windowPrice = assumptions.alternativeWindowAUDPerKWh
  const directSaving = windowSaving(result, charge.minutes, windowPrice)
  if (typeof directSaving !== 'bigint') return directSaving

  const extraUsage = BigInt(shortfallWh) * (candidate - alternative)
  const extraSupply = 1000n * priceUnits(assumptions.extraDailyAUD)!
  const difference = 60n * (extraUsage + extraSupply) - directSaving
  const perWh = 60n * candidate
  const threshold = difference <= 0n ? 0n : (difference + perWh - 1n) / perWh
  const possible = threshold <= BigInt(shortfallWh)

  let deliveredWh = 0
  if (shortfallWh && charge.status !== 'unavailable') {
    if (charge.status !== 'bounded') return unresolved(...charge.reasons)
    if (inverterAvailableW === null) return unresolved('Confirm later inverter headroom')
    if (result.site.totalInverterW != null && inverterAvailableW > result.site.totalInverterW)
      throw Error('Later inverter power exceeds the site rating')
    const watts = Math.min(result.battery!.maxDischargeW, inverterAvailableW)
    deliveredWh = Math.min(shortfallWh, charge.deliverableWh, durationWh(watts, durationMinutes))
  }
  const advantage = perWh * BigInt(deliveredWh) - difference
  return {
    status: 'compared' as const,
    assumptions,
    deliveredWh,
    directSavingAUD: windowPrice === 'exclude' ? null : displayAUD(directSaving, denominator, 12),
    // A null threshold means even eliminating the entire shortfall would leave the home
    // behind on daily cost.
    requiredWh: possible ? Number(threshold) : null,
    outcome: outcome(advantage),
    advantageAtBoundAUD: displayAUD(advantage, denominator, 12),
  }
}

/**
 * Find the break-even refill rate in AUD/kWh after both storage losses. A positive margin
 * still requires time, capacity and permission to refill.
 */
export function compareRefill(result: DayAssessment, refillAUDPerKWh: string) {
  const pricePaid = priceUnits(price.parse(refillAUDPerKWh))!
  if (result.screen.dispatchHold) return unresolved(result.screen.dispatchHold)
  const sale = result.alternatives?.export
  if (sale?.status !== 'bounded' || !sale.wh || !result.battery)
    return unresolved('A positive, available battery export is required')

  // The break-even price values only the output that survives both losses.
  const charge = ratio(result.battery.chargeEfficiency)
  const discharge = ratio(result.battery.dischargeEfficiency)
  const salePrice = priceUnits(sale.windows[0]!.unitPrice)!
  const retainedValue = salePrice * charge.n * discharge.n
  const denominator = charge.d * discharge.d
  const margin = retainedValue - pricePaid * denominator
  return {
    status: 'compared' as const,
    refillAUDPerKWh,
    breakEvenRefillAUDPerKWh: displayAUD(retainedValue, scale * denominator, 12),
    outcome: outcome(margin),
  }
}
