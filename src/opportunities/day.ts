import { z } from 'zod'
import {
  billingTerms,
  compileSchedule,
  matchesRevision,
  type BillingRange,
  type Schedule,
} from '../billing/schedule.ts'
import { minuteMs } from '../billing/clock.ts'
import { displayAUD, priceUnits, scale } from '../billing/money.ts'
import { zero } from '../interpret/bands.ts'
import type { NormalisedOffer } from '../offer.ts'
import { profile, type Profile } from '../profile.ts'
import {
  action,
  chargeBound,
  exportBound,
  permission,
  scenario,
  unavailable,
  unresolved,
  type ScenarioDay,
} from './bounds.ts'
import { requirements, screenOffer } from './screen.ts'

export const opportunityTerms = z.strictObject({
  billing: billingTerms,
  requirements,
  charge: action,
  export: action.extend({ ratePath: z.string().min(1).nullable() }),
})
export type OpportunityTerms = z.infer<typeof opportunityTerms>

function windows(schedule: Schedule, side: 'imports' | 'exports', path?: string | null) {
  const selected = schedule.segments.flatMap((s) => {
    const price = s[side]
    if (!price) return []
    const selected = side === 'imports' ? zero(price.unitPrice) : price.path === path
    if (!selected) return []
    return [
      { start: s.start, end: s.end, startMinute: s.startMinute, endMinute: s.endMinute, ...price },
    ]
  })
  const minutes = selected.reduce(
    (n, s) => n + (Date.parse(s.end) - Date.parse(s.start)) / minuteMs,
    0,
  )
  return { windows: selected, minutes }
}

function physicalOnly<T extends { status: 'bounded' }>(
  { status: _status, ...physicalCeiling }: T,
  reason: string,
) {
  return { status: 'physical-only' as const, reasons: [reason], physicalCeiling }
}

/**
 * Reject starting energy, inverter headroom or household imports that exceed known site
 * limits. A missing limit stays unknown for the later feasibility check.
 */
export function checkDayInputs(home: Profile, day: ScenarioDay) {
  const { battery, site } = home
  if (
    site.importLimitW != null &&
    day.charge.houseImportW !== null &&
    day.charge.houseImportW > site.importLimitW
  )
    throw Error('Household imports exceed the connection limit')
  for (const state of [day.charge, day.export]) {
    if (battery && state.startWh !== null && state.startWh > battery.usableWh)
      throw Error('Battery state exceeds usable capacity')
    if (
      site.totalInverterW != null &&
      state.inverterAvailableW !== null &&
      state.inverterAvailableW > site.totalInverterW
    )
      throw Error('Available inverter power exceeds the site rating')
  }
}

/**
 * Compare charging and export opportunities on one complete contract day. They use
 * independent starting states, so a refill in one example cannot fund a sale in the other.
 * The schedule must match the revision and site time zone.
 */
export function assessDay(
  offer: NormalisedOffer,
  input: unknown,
  range: BillingRange,
  assumptionsInput: OpportunityTerms,
  scenarioInput: ScenarioDay,
  at = range.start,
) {
  const home = profile.parse(input)
  const terms = opportunityTerms.parse(assumptionsInput)
  const day = scenario.parse(scenarioInput)
  if (!matchesRevision(offer, terms.billing))
    throw Error('Opportunity assumptions belong to a different revision')
  if (range.timeZone !== home.site.timeZone) throw Error('Schedule must use the site time zone')
  const screen = screenOffer(offer, home, at, terms.requirements)
  const context = {
    screen,
    terms,
    day,
    range,
    battery: home.battery,
    site: home.site,
    clock: offer.interpretation.clock,
  }
  if (screen.status !== 'shortlisted') return { ...context, alternatives: null }
  const schedule = compileSchedule(offer, range, terms.billing)
  const blockers = schedule.blockers
  if (!schedule.segments.length) return { ...context, blockers, alternatives: null }
  if (schedule.days.length !== 1 || blockers.some((b) => b.code === 'partial-contract-day'))
    throw Error('Provide exactly one complete contract day')
  checkDayInputs(home, day)
  const { battery, site } = home

  const free = windows(schedule, 'imports')
  const paid = windows(schedule, 'exports', terms.export.ratePath)
  const hold = (side: 'imports' | 'exports') => {
    const issues = blockers.filter((b) => b.affects === side)
    return issues.length ? unresolved(...issues.map((b) => b.reason)) : null
  }

  function charging() {
    const stop = hold('imports')
    if (stop) return stop
    if (!free.minutes) return unavailable('No free imports on this date')
    const denied = permission(home, 'gridCharging', terms.charge)
    if (denied) return denied
    const bound = chargeBound(site, battery!, day.charge, terms.charge.dailyWh, free.minutes)
    if (bound.status === 'bounded' && screen.dispatchHold)
      return physicalOnly(bound, screen.dispatchHold)
    return bound
  }
  function exporting() {
    const option = terms.billing.exportOption
    if (option === 'disabled') return unavailable('Exports disabled')
    const stop = permission(home, 'batteryExport', terms.export) ?? hold('exports')
    if (stop) return stop
    if (
      screen.eligibility.benefits.some((b) => b.path === option?.path && b.status === 'ineligible')
    )
      return unavailable('Household excluded from this feed-in scheme')
    const price = paid.windows[0]
    if (!price) return unresolved('Confirm an active export rate path')
    const units = priceUnits(price.unitPrice)!
    if (units <= 0n) return unavailable('No positive credit at the selected rate')
    const bound = exportBound(site, battery!, day.export, terms.export.dailyWh, paid.minutes)
    if (bound.status !== 'bounded') return bound
    if (screen.dispatchHold) return physicalOnly(bound, screen.dispatchHold)
    return { ...bound, grossCreditAUD: displayAUD(BigInt(bound.wh) * units, 1000n * scale, 12) }
  }
  return {
    ...context,
    blockers,
    date: schedule.days[0]!.date,
    alternatives: {
      charge: { ...free, ...charging() },
      export: { ...paid, ...exporting() },
    },
  }
}

export type DayAssessment = ReturnType<typeof assessDay>
