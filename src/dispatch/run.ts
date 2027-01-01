import { settle } from '../billing/bill.ts'
import { displayAUD, priceUnits, scale } from '../billing/money.ts'
import { compileSchedule, type Schedule } from '../billing/schedule.ts'
import { zero } from '../interpret/bands.ts'
import type { NormalisedOffer } from '../offer.ts'
import { permission } from '../opportunities/bounds.ts'
import { opportunityTerms, type OpportunityTerms } from '../opportunities/day.ts'
import { screenOffer } from '../opportunities/screen.ts'
import { profile, type Profile } from '../profile.ts'
import { simulate } from './flows.ts'
import {
  scenario,
  policy,
  scenarioRange,
  solarIssue,
  type Scenario,
  type Policy,
} from './scenario.ts'

/**
 * Reject battery states and policy targets outside the installed capacity, and solar
 * readings at a site without solar. A feasible starting state does not guarantee that the
 * trace can meet its final minimum.
 */
export function checkInputs(home: Profile, trace: Scenario, strategy: Policy) {
  const capacity = home.battery?.usableWh ?? 0
  const reserve = home.battery?.reserveWh ?? 0
  if (
    trace.initialBatteryWh < reserve ||
    trace.initialBatteryWh > capacity ||
    trace.terminalMinimumWh > capacity
  )
    throw Error('Battery state outside hardware limits')
  if (home.battery && strategy.kind !== 'self-consumption') {
    if (strategy.charge && strategy.charge.targetWh > capacity)
      throw Error('Charging target exceeds capacity')
    if (strategy.kind === 'selective-export' && strategy.keepWh > capacity)
      throw Error('Export floor exceeds capacity')
  }
  if (!home.site.solarPeakW && trace.solarWh.some((wh) => wh > 0))
    throw Error('Solar energy requires installed PV')
}

function operatingIssues(
  home: Profile,
  schedule: Schedule,
  terms: OpportunityTerms,
  strategy: Policy,
) {
  const issues: string[] = []
  if (home.site.importLimitW == null) issues.push('Confirm the grid import limit')
  if (home.site.totalInverterW == null) issues.push('Confirm the shared inverter rating')
  if (terms.billing.exportOption !== 'disabled' && home.site.exportLimitW === null)
    issues.push('Confirm the grid export limit')
  if (strategy.kind !== 'self-consumption' && strategy.charge) {
    const hold = permission(home, 'gridCharging', terms.charge)
    if (hold) issues.push(...hold.reasons)
  }
  if (strategy.kind === 'selective-export') {
    const hold = permission(home, 'batteryExport', terms.export)
    if (hold) issues.push(...hold.reasons)
    const activeExport = schedule.segments.some(({ exports }) => {
      if (!exports || exports.path !== terms.export.ratePath) return false
      return priceUnits(exports.unitPrice)! > 0n
    })
    if (!activeExport)
      issues.push('Select an authorised positive export rate active in this scenario')
  }
  return issues
}

function sum(values: number[]) {
  const total = values.reduce((n, v) => n + v, 0)
  if (!Number.isSafeInteger(total)) throw Error('Energy total exceeds safe whole Wh')
  return total
}

function dispatchIssues(
  schedule: Schedule,
  trace: Scenario,
  home: Profile,
  screen: ReturnType<typeof screenOffer>,
  terms: OpportunityTerms,
) {
  const option = terms.billing.exportOption
  const issues = schedule.blockers.map((b) => b.reason)
  const solarHold = solarIssue(trace, home.site.solarPeakW)
  if (solarHold) issues.push(solarHold)
  if (screen.dispatchHold) issues.push(screen.dispatchHold)
  if (
    option &&
    option !== 'disabled' &&
    screen.eligibility.benefits.some((b) => b.path === option.path && b.status === 'ineligible')
  )
    issues.push('Household excluded from selected feed-in scheme')
  return issues
}

function checkAllowances(schedule: Schedule, terms: OpportunityTerms, issues: string[]) {
  const free = schedule.segments.some((s) => s.imports && zero(s.imports.unitPrice))
  const paid = schedule.segments.some((s) => s.exports && priceUnits(s.exports.unitPrice)! > 0n)
  if (free && terms.charge.dailyWh === null) issues.push('Confirm the shared free allowance')
  if (paid && terms.export.dailyWh === null) issues.push('Confirm the shared paid export allowance')
  if (
    paid &&
    typeof terms.export.dailyWh === 'number' &&
    !schedule.segments.some((s) => s.exports?.path === terms.export.ratePath)
  )
    issues.push('Identify the export window sharing the daily volume')
  return { free, paid }
}

/**
 * Derive meter flows for one policy using only the current interval and
 * carried state. A known daily cap can constrain the physical trace
 * without establishing a bill. A different final charge needs a terminal value.
 */
export function dispatch(
  offer: NormalisedOffer,
  input: unknown,
  termsInput: OpportunityTerms,
  scenarioInput: Scenario,
  policyInput: Policy,
  at = scenarioInput.start,
) {
  const home = profile.parse(input)
  const terms = opportunityTerms.parse(termsInput)
  const trace = scenario.parse(scenarioInput)
  const strategy = policy.parse(policyInput)
  checkInputs(home, trace, strategy)
  const screen = screenOffer(offer, home, at, terms.requirements)
  const context = {
    scenarioId: trace.id,
    solarBasis: trace.solarBasis ?? null,
    policy: strategy,
    terms,
    screen,
    information: 'current-interval' as const,
  }
  if (screen.status !== 'shortlisted') return { ...context, status: screen.status }

  const schedule = compileSchedule(offer, scenarioRange(trace, home.site.timeZone), terms.billing)
  const issues = dispatchIssues(schedule, trace, home, screen, terms)
  const { free, paid } = checkAllowances(schedule, terms, issues)
  issues.push(...operatingIssues(home, schedule, terms, strategy))
  if (issues.length)
    return { ...context, status: 'unresolved' as const, issues, blockers: schedule.blockers }

  const simulation = simulate(home, schedule, terms, trace, strategy)
  if (simulation.status !== 'simulated') return { ...context, ...simulation }
  const {
    finish,
    intervals,
    trace: meter,
    freeGridChargeWh,
    freeHouseholdWh,
    selectedExport,
  } = simulation
  const result = {
    ...context,
    intervals,
    trace: meter,
    freeGridChargeWh,
    freeHouseholdWh,
    selectedExport: selectedExport && {
      ...selectedExport,
      wh: selectedExport.solarWh + selectedExport.batteryWh,
      creditAUD: null,
    },
    importedWh: sum(meter.importWh),
    exportedWh: sum(meter.exportWh),
    minimumBatteryWh: finish.minimumBatteryWh,
    finalBatteryWh: finish.finalBatteryWh,
  }
  if (!finish.meetsMinimum)
    return { ...result, status: 'infeasible' as const, reason: 'Terminal minimum not met' }

  const needsValue = finish.delta !== 0n && !trace.terminalValueAUDPerKWh
  if (needsValue)
    issues.push('End charge differs from start. Specify a common stored energy value to compare.')

  // A feasible trace can respect a volume cap without establishing
  // the price of the next tier. Preserve flows in that case.
  const cappedPurchases = free && terms.charge.dailyWh !== 'uncapped'
  const cappedSales = paid && terms.export.dailyWh !== 'uncapped'
  if (cappedPurchases || cappedSales) {
    issues.push('Daily caps constrain dispatch only. Tier settlement is unresolved.')
    return { ...result, status: 'unpriced' as const, issues }
  }

  const { bill, net, denominator } = settle(schedule, meter)
  if (net === null) {
    issues.push(...bill.blockers.map((b) => b.reason))
    return { ...result, status: 'unpriced' as const, issues }
  }
  // The bill already includes this export credit. Show it separately to explain the selected
  // band without adding it again.
  const band = result.selectedExport
  const settled = {
    ...result,
    bill,
    selectedExport: band && {
      ...band,
      creditAUD: displayAUD(BigInt(band.wh) * priceUnits(band.unitPrice)!, 1000n * scale, 12),
    },
  }
  // Settlement depends on grid flows. Only the cross-policy comparison
  // needs a price for the energy left in storage.
  if (needsValue) return { ...settled, status: 'unpriced' as const, issues }
  return {
    ...settled,
    status: 'modelled' as const,
    ...terminalComparison(trace, finish, net, denominator),
  }
}

/**
 * Value the change in stored energy at one common AUD/kWh rate before rounding the bill.
 * Extra charge earns a credit and depletion incurs a cost. For a nonzero change the caller
 * must first confirm a terminal value.
 */
export function terminalComparison(
  trace: Scenario,
  finish: { delta: bigint; scale: bigint },
  net: bigint,
  denominator: bigint,
) {
  const price = priceUnits(trace.terminalValueAUDPerKWh ?? '0')
  if (price === null) throw Error('Unsupported terminal price precision')
  if (finish.delta !== 0n && !trace.terminalValueAUDPerKWh) throw Error('Missing terminal price')
  const adjustment = -finish.delta * price
  const divisor = finish.scale * 1000n * scale
  return {
    terminalValueAUDPerKWh: trace.terminalValueAUDPerKWh ?? null,
    terminalAdjustmentAUD: displayAUD(adjustment, divisor, 12),
    comparisonAUD: displayAUD(net * divisor + adjustment * denominator, denominator * divisor, 2),
  }
}
