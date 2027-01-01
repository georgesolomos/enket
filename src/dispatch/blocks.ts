import { z } from 'zod'
import { blockCalendar, blockTerms, settleBlocksExact, type BlockTerms } from '../billing/blocks.ts'
import { iso, minuteMs } from '../billing/clock.ts'
import { priceUnits } from '../billing/money.ts'
import { billingRange, type BillingRange } from '../billing/schedule.ts'
import { action, permission } from '../opportunities/bounds.ts'
import { profile, type Profile } from '../profile.ts'
import { createPlant } from './flows.ts'
import { checkInputs, terminalComparison } from './run.ts'
import { blockPolicy, scenario, scenarioRange, solarIssue, type Scenario } from './scenario.ts'

const authorisation = action.omit({ dailyWh: true })
const contract = z.strictObject({
  pricing: blockTerms,
  gridCharging: authorisation,
  batteryExport: authorisation,
})
export type BlockContract = z.infer<typeof contract>

export type BlockPolicy = z.infer<typeof blockPolicy>

const study = z.strictObject({
  profile,
  contract,
  scenario,
  policies: blockPolicy.array().min(1),
})

// The meter consumes Wh in order. A later price is unreachable if the controller declines the
// next Wh in the current tier.
function allowance(block: BlockTerms['imports'], accepts: (price: bigint) => boolean) {
  const first = accepts(priceUnits(block.firstAUDPerKWh)!)
  const tail = accepts(priceUnits(block.tailAUDPerKWh)!)
  const outside = accepts(priceUnits(block.outsideAUDPerKWh)!)
  return (inside: boolean, left: number) => {
    if (!inside) return outside ? Infinity : 0
    if (left && !first) return 0
    return tail ? Infinity : left
  }
}

type Context = {
  home: Profile
  terms: BlockContract
  trace: Scenario
  range: BillingRange
  calendar: ReturnType<typeof blockCalendar>
  issues: string[]
}

function policyAccess(context: Context, strategy: BlockPolicy) {
  const { home, terms } = context
  const charge = strategy.kind === 'self-consumption' ? null : strategy.charge
  const sale = strategy.kind === 'selective-export' ? strategy : null
  const issues = [...context.issues]
  if (charge) issues.push(...(permission(home, 'gridCharging', terms.gridCharging)?.reasons ?? []))
  if (sale) issues.push(...(permission(home, 'batteryExport', terms.batteryExport)?.reasons ?? []))
  return { charge, sale, issues }
}

/**
 * Track physical Wh against both daily limits. The household and battery
 * draw on the same balances until the next contract day.
 */
function simulateBlocks(
  context: Context,
  charge: ReturnType<typeof policyAccess>['charge'],
  sale: ReturnType<typeof policyAccess>['sale'],
) {
  const { home, terms, trace, calendar } = context
  const { imports, exports } = terms.pricing
  const maxBuyPrice = charge && priceUnits(charge.maxAUDPerKWh)
  const minSalePrice = sale && priceUnits(sale.minAUDPerKWh)
  const buy = allowance(imports, (price) => maxBuyPrice !== null && price <= maxBuyPrice)
  const prioritySale = allowance(exports, (price) => minSalePrice !== null && price >= minSalePrice)
  const passive = allowance(exports, (price) => price > 0n)
  const plant = createPlant(home, trace)
  const intervals = []
  const readings = []
  const step = trace.intervalMinutes
  const start = Date.parse(trace.start) / minuteMs
  const balances: { importLeft: number; exportLeft: number }[] = []
  for (const { from, to } of calendar.days) {
    let importLeft = imports.dailyWh
    let exportLeft = exports.dailyWh
    for (let offset = from; offset < to; offset += step) {
      const i = offset / step
      const minute = calendar.minutes[offset]!
      const buying = !!calendar.buying[minute]
      const selling = !!calendar.selling[minute]
      // A selected sale displaces charging. Other solar can still earn
      // the passive export credit after the battery takes its share.
      const priorityWh = selling ? prioritySale(true, exportLeft) : 0
      const cheapWh = priorityWh ? 0 : buy(buying, importLeft)
      const result = plant.step(trace.loadWh[i]!, trace.solarWh[i]!, {
        keep: priorityWh && sale ? sale.keepWh : null,
        target: cheapWh && charge ? charge.targetWh : null,
        cheapWh,
        priorityWh,
        sellWh: passive(selling, exportLeft),
      })
      if (result.status === 'infeasible') return { ...result, interval: i }
      const { gridToLoad, gridToBattery, solarToGrid, batteryToGrid } = result.flow
      if (buying) importLeft = Math.max(0, importLeft - gridToLoad - gridToBattery)
      if (selling) exportLeft = Math.max(0, exportLeft - solarToGrid - batteryToGrid)
      intervals.push(result.flow)
      readings.push({
        start: iso(start + offset),
        gridToLoad,
        gridToBattery,
        solarToGrid,
        batteryToGrid,
      })
    }
    balances.push({ importLeft, exportLeft })
  }
  const finish = plant.finish()
  const physical = {
    intervals,
    minimumBatteryWh: finish.minimumBatteryWh,
    finalBatteryWh: finish.finalBatteryWh,
  }
  if (!finish.meetsMinimum)
    return { ...physical, status: 'infeasible' as const, reason: 'Terminal minimum not met' }

  return { status: 'simulated' as const, physical, readings, balances, finish }
}

function run(context: Context, strategy: BlockPolicy) {
  const { trace, range, terms } = context
  const { charge, sale, issues } = policyAccess(context, strategy)
  if (issues.length) return { status: 'unresolved' as const, issues }
  const simulation = simulateBlocks(context, charge, sale)
  if (simulation.status !== 'simulated') return simulation
  const { physical, readings, balances, finish } = simulation

  // Passing the controller’s tier allocations into settlement would hide disagreements about
  // which Wh used the allowance.
  const { settlement, net, denominator } = settleBlocksExact(range, terms.pricing, {
    intervalMinutes: trace.intervalMinutes,
    readings,
  })
  if (
    net === null ||
    settlement.days.some(
      (day, i) =>
        day.imports.unusedWh !== balances[i]!.importLeft ||
        day.exports.unusedWh !== balances[i]!.exportLeft,
    )
  )
    throw Error('Controller and settlement disagree on daily blocks')
  const settled = { ...physical, settlement }
  if (finish.delta !== 0n && !trace.terminalValueAUDPerKWh)
    return {
      ...settled,
      status: 'unpriced' as const,
      issues: ['End charge differs from start. Specify a common stored energy value to compare.'],
    }
  return {
    ...settled,
    status: 'modelled' as const,
    ...terminalComparison(trace, finish, net, denominator),
  }
}

/**
 * Run each policy against the same hypothetical block prices, load and terminal
 * conditions. Reprice the resulting meter flows independently so a controller allocation
 * error cannot masquerade as a saving.
 */
export function compareBlockPolicies(input: z.input<typeof study>) {
  const { profile: home, contract, scenario: trace, policies } = study.parse(input)
  const range = billingRange.parse(scenarioRange(trace, home.site.timeZone))
  const step = trace.intervalMinutes
  const calendar = blockCalendar(range, contract.pricing, step)
  const issues: string[] = []
  if (home.site.importLimitW == null) issues.push('Confirm the grid import limit')
  if (home.site.exportLimitW == null) issues.push('Confirm the grid export limit')
  if (home.site.totalInverterW == null) issues.push('Confirm the shared inverter rating')
  const solarHold = solarIssue(trace, home.site.solarPeakW)
  if (solarHold) issues.push(solarHold)
  // Even a zero reading could change if the controller saw a price change mid-interval.
  // Require tariff boundaries to align with the simulation steps.
  const { minutes, buying, selling } = calendar
  for (let i = 1; i < minutes.length; i++) {
    if (i % step === 0) continue
    const a = minutes[i - 1]!,
      b = minutes[i]!
    if (buying[a] !== buying[b] || selling[a] !== selling[b]) {
      issues.push(
        'Use finer intervals aligned to the schedule boundary at ' +
          iso(Date.parse(trace.start) / minuteMs + i),
      )
      break
    }
  }
  const context = { home, terms: contract, trace, range, calendar, issues }
  const runs = policies.map((policy) => {
    checkInputs(home, trace, policy)
    return { policy, ...run(context, policy) }
  })
  return {
    scenarioId: trace.id,
    solarBasis: trace.solarBasis ?? null,
    initialBatteryWh: trace.initialBatteryWh,
    terminalMinimumWh: trace.terminalMinimumWh,
    information: 'current-interval' as const,
    contract,
    runs,
  }
}
