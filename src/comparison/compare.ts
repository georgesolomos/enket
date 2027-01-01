import { z } from 'zod'
import { clockSpans, iso, minuteMs } from '../billing/clock.ts'
import { matchesRevision, type BillingRange } from '../billing/schedule.ts'
import { dispatch } from '../dispatch/run.ts'
import {
  scenario,
  scenarioRange,
  policy,
  type Policy,
  type Scenario,
} from '../dispatch/scenario.ts'
import type { NormalisedOffer } from '../offer.ts'
import { scenario as dayScenario, type ScenarioDay } from '../opportunities/bounds.ts'
import { assessDay, opportunityTerms, type OpportunityTerms } from '../opportunities/day.ts'
import { screenOffer } from '../opportunities/screen.ts'
import { profile, type Profile } from '../profile.ts'
import { evidence, hold, screening } from './evidence.ts'

const digest = z.string().regex(/^[0-9a-f]{64}$/)
export const capture = z.object({
  snapshot: digest,
  endpoint: z.string().min(1),
  sha256: digest,
  fetchedAt: z.iso.datetime(),
  reviewId: digest,
  reviewState: z.enum(['pending', 'stale', 'expired', 'approved']),
  reviewExpiresAt: z.iso.datetime().nullable(),
})

/** Captures provide evidence only. Trusted scenario code can supply operating terms. */
export type Candidate = { offer: NormalisedOffer } & (
  | { capture: z.infer<typeof capture>; terms?: never }
  | { terms?: OpportunityTerms; capture?: never }
)

/** One decision instant, profile, trace and policy. The optional day is a separate estimate. */
export type ComparisonInput = {
  at: string
  profile: unknown
  scenario: Scenario
  policy: Policy
  day?: ScenarioDay | undefined
}

// Moving a partial trace to the next midnight would compare a different day. Require the
// independent day example to start with the trace.
function firstDay(range: BillingRange, clock: string | null) {
  if (clock !== 'LOCAL' && clock !== 'AEST') return null
  const start = Date.parse(range.start) / minuteMs
  const end = Date.parse(range.end) / minuteMs
  for (const span of clockSpans(start, end, clock, range.timeZone)) {
    if (span.midnight + span.startMinute === start && !span.startsDay) return null
    if (span.endsDay) return { ...range, end: iso(span.midnight + span.endMinute) }
  }
  return null
}

// The reserve checkpoint in README.md is always 20:00 at the home,
// including when the contract itself stays on AEST.
const eveningHour = 20
export const eveningLocalTime = `${eveningHour}:00` as const

// Use the household clock even on a fixed-AEST tariff. A checkpoint
// inside an interval cannot be inferred from its closing state.
function evening(
  intervals: { wholeBatteryWh: number }[],
  home: Profile,
  trace: Scenario,
  range: BillingRange,
) {
  if (!home.battery) return null
  const start = Date.parse(range.start) / minuteMs
  const end = Date.parse(range.end) / minuteMs
  const samples = []
  const minute = eveningHour * 60
  for (const span of clockSpans(start, end, 'LOCAL', range.timeZone)) {
    if (minute < span.startMinute || minute >= span.endMinute) continue
    const at = span.midnight + minute
    const i = (at - start) / trace.intervalMinutes
    let stored = null
    if (Number.isInteger(i))
      stored = i === 0 ? trace.initialBatteryWh : intervals[i - 1]!.wholeBatteryWh
    samples.push({
      date: span.date,
      at: iso(at),
      aboveReserveWh: stored === null ? null : stored - home.battery.reserveWh,
    })
  }
  return { localTime: eveningLocalTime, reserveWh: home.battery.reserveWh, samples }
}

function outcome(
  run: ReturnType<typeof dispatch>,
  home: Profile,
  trace: Scenario,
  range: BillingRange,
) {
  const { status } = run
  switch (status) {
    case 'excluded':
    case 'needs-confirmation':
      return { status }
    case 'unresolved':
      return {
        status,
        issues: 'issues' in run ? run.issues : [run.reason],
        blockers: 'blockers' in run ? run.blockers.map(hold) : [],
      }
    case 'infeasible':
      return 'interval' in run
        ? { status, reason: run.reason, interval: run.interval, shortfallWh: run.shortfallWh }
        : { status, reason: run.reason, finalBatteryWh: run.finalBatteryWh }
    case 'unpriced':
    case 'modelled': {
      const { importedWh, exportedWh, freeGridChargeWh, minimumBatteryWh, finalBatteryWh } = run
      const flows = {
        importedWh,
        exportedWh,
        freeGridChargeWh,
        freeHouseholdWh: run.freeHouseholdWh,
        selectedExport: run.selectedExport,
        minimumBatteryWh,
        finalBatteryWh,
        evening: evening(run.intervals, home, trace, range),
      }
      if (!('bill' in run)) return { status: run.status, ...flows, issues: run.issues }
      const { supplyAUD, importAUD, exportCreditAUD, totalAUD } = run.bill
      const bill = { supplyAUD, importAUD, exportCreditAUD, totalAUD }
      const settled = { ...flows, bill }
      if (run.status === 'unpriced') return { status: run.status, ...settled, issues: run.issues }
      return {
        status: run.status,
        ...settled,
        terminalAdjustmentAUD: run.terminalAdjustmentAUD,
        comparisonAUD: run.comparisonAUD,
      }
    }
  }
}

/**
 * Apply the same trace and policy to each candidate in caller order.
 * Captured facts without trusted operating assumptions stay inspectable.
 * Retain unpriced and excluded results alongside comparable bills.
 */
export function compareScenario(input: ComparisonInput, candidates: readonly Candidate[]) {
  const at = z.iso.datetime({ offset: true }).parse(input.at)
  const home = profile.parse(input.profile)
  const trace = scenario.parse(input.scenario)
  const strategy = policy.parse(input.policy)
  const day = input.day === undefined ? null : dayScenario.parse(input.day)
  const range = scenarioRange(trace, home.site.timeZone)

  const rows = candidates.map((candidate) => {
    const { offer } = candidate
    const source = candidate.capture === undefined ? null : capture.parse(candidate.capture)
    const facts = evidence(offer)
    const terms = !source && candidate.terms ? opportunityTerms.parse(candidate.terms) : null
    if (!terms || !matchesRevision(offer, terms.billing)) {
      // Unknown requirements grant no permission. Discard stale assumptions
      // before checking consent, including assumptions about retailer control.
      const screen = screenOffer(offer, home, at, {
        retailerControl: null,
        requiredOperation: null,
      })
      return {
        source,
        evidence: facts,
        screen: screening(screen),
        assumptions: null,
        day: null,
        result: {
          status:
            screen.status === 'excluded' ? ('excluded' as const) : ('needs-confirmation' as const),
          code: terms ? ('revision-mismatch' as const) : ('missing-terms' as const),
        },
      }
    }

    const run = dispatch(offer, home, terms, trace, strategy, at)
    const dayRange =
      day && run.screen.status === 'shortlisted' ? firstDay(range, facts.clock) : null
    const estimate = dayRange && day ? assessDay(offer, home, dayRange, terms, day, at) : null
    return {
      source,
      evidence: facts,
      screen: screening(run.screen),
      assumptions: terms,
      day: estimate?.alternatives
        ? {
            range: estimate.range,
            date: estimate.date,
            ...estimate.alternatives,
          }
        : null,
      result: outcome(run, home, trace, range),
    }
  })
  return {
    at,
    range,
    scenarioId: trace.id,
    solarBasis: trace.solarBasis ?? null,
    intervalMinutes: trace.intervalMinutes,
    initialBatteryWh: trace.initialBatteryWh,
    terminalMinimumWh: trace.terminalMinimumWh,
    terminalValueAUDPerKWh: trace.terminalValueAUDPerKWh ?? null,
    policy: strategy,
    day,
    rows,
  }
}
