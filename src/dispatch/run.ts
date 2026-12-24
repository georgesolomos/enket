import { settle } from '../billing/bill.ts'
import { minuteMs } from '../billing/clock.ts'
import { displayAUD, priceUnits, scale } from '../billing/money.ts'
import { compileSchedule, type Schedule } from '../billing/schedule.ts'
import { zero } from '../interpret/bands.ts'
import type { NormalisedOffer } from '../offer.ts'
import { permission } from '../opportunities/bounds.ts'
import { opportunityTerms, type OpportunityTerms } from '../opportunities/day.ts'
import { screenOffer } from '../opportunities/screen.ts'
import { profile, type Profile } from '../profile.ts'
import { simulate } from './flows.ts'
import { scenario, policy, solarIssue, type Scenario, type Policy } from './scenario.ts'

function checkInputs(home: Profile, trace: Scenario, strategy: Policy) {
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
    if (
      !schedule.segments.some(
        (s) =>
          s.exports &&
          s.exports.path === terms.export.ratePath &&
          priceUnits(s.exports.unitPrice)! > 0n,
      )
    )
      issues.push('Select an authorised positive export rate active in this scenario')
  }
  return issues
}

function sum(values: number[]) {
  const total = values.reduce((n, v) => n + v, 0)
  if (!Number.isSafeInteger(total)) throw Error('Energy total exceeds safe whole Wh')
  return total
}

// Each call derives its own meter flows. Policies see only the current
// interval, the current tariff and the state carried from preceding intervals.
export function dispatch(
  offer: NormalisedOffer,
  input: unknown,
  termsInput: OpportunityTerms,
  scenarioInput: Scenario,
  policyInput: Policy,
) {
  const home = profile.parse(input)
  const terms = opportunityTerms.parse(termsInput)
  const trace = scenario.parse(scenarioInput)
  const strategy = policy.parse(policyInput)
  checkInputs(home, trace, strategy)
  const screen = screenOffer(offer, home, trace.start, terms.requirements)
  const context = {
    scenarioId: trace.id,
    solarBasis: trace.solarBasis ?? null,
    policy: strategy,
    terms,
    screen,
    information: 'current-interval' as const,
  }
  if (screen.status !== 'shortlisted') return { ...context, status: screen.status }
  const end = new Date(
    Date.parse(trace.start) + trace.loadWh.length * trace.intervalMinutes * minuteMs,
  ).toISOString()
  const schedule = compileSchedule(
    offer,
    { start: trace.start, end, timeZone: home.site.timeZone },
    terms.billing,
  )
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
  issues.push(...operatingIssues(home, schedule, terms, strategy))
  if (issues.length)
    return { ...context, status: 'unresolved' as const, issues, blockers: schedule.blockers }

  const simulation = simulate(home, schedule, terms, trace, strategy)
  if (simulation.status !== 'simulated') return { ...context, ...simulation }
  const { finish, intervals, trace: meter, freeGridChargeWh } = simulation
  const result = {
    ...context,
    intervals,
    trace: meter,
    freeGridChargeWh,
    importedWh: sum(meter.importWh),
    exportedWh: sum(meter.exportWh),
    minimumBatteryWh: finish.minimumBatteryWh,
    finalBatteryWh: finish.finalBatteryWh,
  }
  if (!finish.meetsMinimum)
    return { ...result, status: 'infeasible' as const, reason: 'Terminal minimum not met' }
  if (finish.delta !== 0n && !trace.terminalValueAUDPerKWh)
    issues.push('End charge differs from start. Specify a common stored energy value to compare.')
  if (
    (free && terms.charge.dailyWh !== 'uncapped') ||
    (paid && terms.export.dailyWh !== 'uncapped')
  )
    issues.push('Daily caps constrain dispatch only. Tier settlement is unresolved.')
  if (issues.length) return { ...result, status: 'unpriced' as const, issues }

  const { bill, net, denominator } = settle(schedule, meter)
  if (net === null)
    return { ...result, status: 'unpriced' as const, issues: bill.blockers.map((b) => b.reason) }
  // Compare at the same stated value per stored kWh. Credit extra energy and
  // charge for depleted energy. Never round the bill before this adjustment.
  const adjustment = -finish.delta * priceUnits(trace.terminalValueAUDPerKWh ?? '0')!
  const divisor = finish.scale * 1000n * scale
  return {
    ...result,
    status: 'modelled' as const,
    bill,
    terminalValueAUDPerKWh: trace.terminalValueAUDPerKWh ?? null,
    terminalAdjustmentAUD: displayAUD(adjustment, divisor, 12),
    comparisonAUD: displayAUD(net * divisor + adjustment * denominator, denominator * divisor, 2),
  }
}
