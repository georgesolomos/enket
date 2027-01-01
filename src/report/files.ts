import { z } from 'zod'
import { minutesPerDay } from '../billing/clock.ts'
import { maxTraceMinutes } from '../billing/schedule.ts'
import { priceUnits } from '../billing/money.ts'
import { capture, type Candidate } from '../comparison/compare.ts'
import {
  compareScenarios,
  difference,
  focus,
  incompatibleInputs,
  summarise,
  type ScenarioSet,
} from '../comparison/scenarios.ts'
import { checkInputs } from '../dispatch/run.ts'
import { policy, scenario, scenarioRange } from '../dispatch/scenario.ts'
import { scenario as dayInput } from '../opportunities/bounds.ts'
import { checkDayInputs, opportunityTerms } from '../opportunities/day.ts'
import { profile } from '../profile.ts'
import {
  maxLabelLength,
  maxPriceLength,
  amount,
  evidence,
  instant,
  label,
  revision,
  screen,
} from './evidence.ts'
import { count, day, focus as focusField, range, run, summary } from './results.ts'

/** Private file budgets from README.md. A five-minute year with three
 * offers and three policies fits. Interval and day budgets limit total
 * work across the whole selection, even when the input file is small. */
export const limits = {
  profileBytes: 64 * 1024,
  reportBytes: 8 * 1024 * 1024,
  csvBytes: 16 * 1024 * 1024,
  offers: 100,
  policies: 16,
  cases: 32,
  runs: 4096,
  intervals: 2_000_000,
  days: 40_000,
} as const

// Profile parsing elsewhere can pick a subset. A file must not hide additional fields.
const household = profile.strict().extend({
  site: profile.shape.site.strict(),
  battery: profile.shape.battery.unwrap().strict().nullable(),
  operatingPreferences: profile.shape.operatingPreferences.unwrap().strict().optional(),
})
const reference = z.strictObject({ offerIndex: count, policyIndex: count })
const fileScenario = scenario.safeExtend({
  provenance: scenario.shape.provenance.max(maxLabelLength),
  label: scenario.shape.label.max(maxLabelLength),
  id: scenario.shape.id.max(maxLabelLength),
})
const fileDay = dayInput.extend({ label: dayInput.shape.label.max(maxLabelLength) })
const study = z.strictObject({
  at: instant,
  profile: household,
  cases: z
    .array(z.strictObject({ scenario: fileScenario, day: fileDay.optional() }))
    .min(1)
    .max(limits.cases),
  policies: z.array(policy).min(1).max(limits.policies),
  reference: reference.optional(),
})
const identity = revision.extend({
  endpoint: capture.shape.endpoint.nullable(),
  sha256: capture.shape.sha256.nullable(),
})
const context = z.strictObject({
  range,
  scenarioId: label,
  solarBasis: scenario.shape.solarBasis.unwrap().nullable(),
  intervalMinutes: count,
  initialBatteryWh: count,
  terminalMinimumWh: count,
  terminalValueAUDPerKWh: amount.nullable(),
  day: fileDay.nullable(),
})
const row = z.strictObject({
  evidence,
  source: capture.strict().nullable(),
  screen,
  assumptions: opportunityTerms.nullable(),
  days: z.array(z.strictObject({ scenarioId: label, day: day.nullable() })).max(limits.cases),
  policies: z
    .array(
      z.strictObject({
        policy,
        runs: z.array(run).max(limits.cases),
        summary,
        focus: z.array(focusField).max(5),
      }),
    )
    .max(limits.policies),
})
const report = z.strictObject({
  format: z.literal('enket.report'),
  version: z.literal(1),
  engineVersion: z.literal('1'),
  adapterVersion: z.literal('1'),
  generatedAt: z.iso.datetime(),
  input: study,
  selection: z.array(identity).min(1).max(limits.offers),
  comparison: z.strictObject({
    at: instant,
    information: z.literal('current-interval'),
    reference: reference.nullable(),
    cases: z.array(context).max(limits.cases),
    offers: z.array(row).max(limits.offers),
  }),
})
/** Private v1 inputs and calculated results. A snapshot cannot grant operating permission. */
export type Report = z.infer<typeof report>
type Study = Report['input']
type Selection = Report['selection']

function checkBytes(json: string, max: number) {
  if (json.length > max || new TextEncoder().encode(json).byteLength > max)
    throw Error('File exceeds byte limit')
}
// Reject oversized collections before accumulating per-element validation
// errors. Only the two meter-independent input series can be large.
const maxNesting = 24
const maxCollectionSize = 4096

function checkCollections(value: unknown, depth = 0, key = '') {
  if (depth > maxNesting) throw Error('Excessive nesting')
  if (Array.isArray(value)) {
    if (key === 'loadWh' || key === 'solarWh') {
      if (value.length > maxTraceMinutes || value.some((n) => !Number.isSafeInteger(n) || n < 0))
        throw Error('Invalid energy series')
      return
    }
    if (value.length > maxCollectionSize) throw Error('Collection too large')
    for (const item of value) checkCollections(item, depth + 1)
    return
  }

  if (!value || typeof value !== 'object') return
  let count = 0
  for (const name in value) {
    if (!Object.hasOwn(value, name)) continue
    if (++count > maxCollectionSize) throw Error('Collection too large')
    checkCollections((value as Record<string, unknown>)[name], depth + 1, name)
  }
}
function read(json: string, max: number): unknown {
  checkBytes(json, max)
  const data: unknown = JSON.parse(json)
  checkCollections(data)
  return data
}
function unique(values: readonly string[], name: string) {
  if (new Set(values).size !== values.length) throw Error('Duplicate ' + name)
}
function checkProfile(home: Study['profile']) {
  checkBytes(JSON.stringify(home), limits.profileBytes)
  unique(home.priorities, 'priority')
  unique(home.operatingPreferences?.willingness ?? [], 'operation')
  return home
}
/**
 * Validate a private profile within the file size and collection limits.
 */
export function importProfile(json: string) {
  return checkProfile(household.parse(read(json, limits.profileBytes)))
}
/**
 * Serialise a validated household profile for private local use.
 */
export function exportProfile(value: unknown) {
  return JSON.stringify(checkProfile(household.parse(value)))
}

function selection(candidates: readonly Candidate[]): Selection {
  return candidates.map(({ offer, capture }) =>
    identity.parse({
      ...revision.strip().parse(offer.interpretation),
      endpoint: capture?.endpoint ?? null,
      sha256: capture?.sha256 ?? null,
    }),
  )
}

// Equal numeric prices describe the same policy even when the
// original strings have different numbers of decimal places.
function policyKey(policy: Study['policies'][number]) {
  if (policy.kind === 'self-consumption') return policy.kind
  const { charge } = policy
  if (charge && charge.maxAUDPerKWh.length > maxPriceLength) throw Error('Price too long')
  return JSON.stringify([
    policy.kind,
    charge?.targetWh,
    charge && String(priceUnits(charge.maxAUDPerKWh)),
    policy.kind === 'selective-export' && policy.keepWh,
  ])
}

// Bound both the dispatch loop and schedule compilation before running either.
function checkWork(input: Study, selected: Selection) {
  const { profile: home, cases, policies, reference } = input
  checkProfile(home)
  if (!selected.length || selected.length > limits.offers) throw Error('Invalid offer count')
  if (reference && (!selected[reference.offerIndex] || !policies[reference.policyIndex]))
    throw Error('Invalid reference')
  unique(
    selected.map(({ endpoint, brand, planId, lastUpdated }) =>
      JSON.stringify([endpoint, brand, planId, lastUpdated]),
    ),
    'offer revision',
  )
  unique(
    cases.map((c) => c.scenario.id),
    'scenario ID',
  )
  unique(policies.map(policyKey), 'policy')

  let intervals = 0
  let days = 0
  for (const { scenario: s } of cases) {
    intervals += s.loadWh.length
    days += Math.ceil((s.loadWh.length * s.intervalMinutes) / minutesPerDay)
    if ((s.terminalValueAUDPerKWh?.length ?? 0) > maxPriceLength) throw Error('Price too long')
  }
  const multiplier = selected.length * policies.length
  if (
    multiplier * cases.length > limits.runs ||
    multiplier * intervals > limits.intervals ||
    multiplier * days > limits.days
  )
    throw Error('Simulation work limit exceeded')
  for (const { scenario: s, day } of cases) {
    if (day) checkDayInputs(home, day)
    for (const p of policies) checkInputs(home, s, p)
  }
}

// Both values pass through the same schema first, so key order is stable for this comparison.
function same(actual: unknown, expected: unknown, field: string) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw Error('Inconsistent ' + field)
}
function rateIndex(pricing: Report['comparison']['offers'][number]['evidence']['imports']) {
  const rates = new Map<string, string>()
  for (const band of pricing.bands) {
    for (const [i, rate] of band.rates.entries()) {
      if (rate.path !== band.path + '/rates/' + i || rates.has(rate.path))
        throw Error('Invalid rate reference')
      rates.set(rate.path, rate.unitPrice)
    }
  }
  return rates
}
type ReportOffer = Report['comparison']['offers'][number]
type SavedRun = ReportOffer['policies'][number]['runs'][number]
type RateIndex = ReturnType<typeof rateIndex>

function checkContext(file: Report) {
  const { input, selection, comparison } = file
  const { cases, reference, profile } = input
  const { offers } = comparison
  same(comparison.at, input.at, 'decision instant')
  same(comparison.reference, reference ?? null, 'reference')
  same(
    comparison.cases,
    cases.map(({ scenario: s, day }) =>
      context.parse({
        intervalMinutes: s.intervalMinutes,
        initialBatteryWh: s.initialBatteryWh,
        terminalMinimumWh: s.terminalMinimumWh,
        range: scenarioRange(s, profile.site.timeZone),
        scenarioId: s.id,
        solarBasis: s.solarBasis ?? null,
        terminalValueAUDPerKWh: s.terminalValueAUDPerKWh ?? null,
        day: day ?? null,
      }),
    ),
    'scenario context',
  )
  if (offers.length !== selection.length) throw Error('Invalid offer count')
}

function checkOffer(offer: ReportOffer, selected: Selection[number]) {
  const { evidence, source, assumptions, screen } = offer
  const imports = rateIndex(evidence.imports)
  const exports = rateIndex(evidence.exports)
  same(
    evidence.timedExport,
    evidence.exports.bands.filter((b) => b.windows).map((b) => b.path),
    'timed exports',
  )
  if (
    evidence.imports.basis === 'published' &&
    evidence.freeImport.some((b) => imports.get(b.path) !== b.unitPrice)
  )
    throw Error('Invalid free import reference')
  const key = revision.strip().parse(evidence)
  same(
    selected,
    { ...key, endpoint: source?.endpoint ?? null, sha256: source?.sha256 ?? null },
    'offer identity',
  )
  if (source && (source.reviewState === 'approved') !== (source.reviewExpiresAt !== null))
    throw Error('Inconsistent review expiry')
  if (source && assumptions) throw Error('Captured evidence cannot carry permissions')
  if (assumptions) same(revision.strip().parse(assumptions.billing), key, 'assumption revision')
  if (!assumptions && screen.status === 'shortlisted') throw Error('Missing assumptions')
  return { imports, exports }
}

function checkDays(file: Report, offer: ReportOffer, imports: RateIndex, exports: RateIndex) {
  const { cases, profile } = file.input
  const { comparison } = file
  const { screen, assumptions } = offer
  same(
    offer.days.map((d) => d.scenarioId),
    cases.map((c) => c.scenario.id),
    'day order',
  )
  for (const [caseIndex, { day }] of offer.days.entries()) {
    if (!day) continue
    // A day belongs to the beginning of this exact scenario. It cannot
    // borrow either a price or export permission from a different run.
    const input = cases[caseIndex]!
    const { start, end, timeZone } = day.range
    const matchesCase =
      input.day &&
      screen.status === 'shortlisted' &&
      start === input.scenario.start &&
      timeZone === profile.site.timeZone
    const withinTrace =
      Date.parse(end) > Date.parse(start) &&
      Date.parse(end) <= Date.parse(comparison.cases[caseIndex]!.range.end)
    const importsMatch = day.charge.windows.every((w) => imports.get(w.path) === w.unitPrice)
    const exportsMatch = day.export.windows.every(
      (w) => exports.get(w.path) === w.unitPrice && w.path === assumptions?.export.ratePath,
    )
    if (!matchesCase || !withinTrace || !importsMatch || !exportsMatch)
      throw Error('Invalid day reference')
  }
}

function checkRun(
  file: Report,
  offer: ReportOffer,
  exports: RateIndex,
  caseIndex: number,
  { result, differenceAUD }: SavedRun,
) {
  const { assumptions, screen } = offer
  const { cases, reference } = file.input
  const { offers } = file.comparison
  const stopped = result.status === 'excluded' || result.status === 'needs-confirmation'
  if (screen.status !== (stopped ? result.status : 'shortlisted'))
    throw Error('Inconsistent screen')
  if ('interval' in result && result.interval >= cases[caseIndex]!.scenario.loadWh.length)
    throw Error('Invalid interval')
  if ('selectedExport' in result && result.selectedExport) {
    const band = result.selectedExport
    if (
      band.path !== assumptions?.export.ratePath ||
      exports.get(band.path) !== band.unitPrice ||
      band.wh !== band.solarWh + band.batteryWh ||
      band.wh > result.exportedWh
    )
      throw Error('Invalid selected export')
  }
  const baseline =
    reference &&
    offers[reference.offerIndex]?.policies[reference.policyIndex]?.runs[caseIndex]?.result
  same(differenceAUD, difference(result, baseline), 'reference difference')
}

function checkPolicies(
  file: Report,
  offer: ReportOffer,
  exports: RateIndex,
  incompatible: string[],
) {
  const { cases, policies, profile } = file.input
  same(
    offer.policies.map((p) => p.policy),
    policies,
    'policy order',
  )
  for (const group of offer.policies) {
    same(
      group.runs.map((r) => r.scenarioId),
      cases.map((c) => c.scenario.id),
      'run order',
    )
    for (const [caseIndex, run] of group.runs.entries()) {
      checkRun(file, offer, exports, caseIndex, run)
    }
    const expected = summarise(group.runs, incompatible)
    same(group.summary, summary.parse(expected), 'coverage or range')
    same(
      group.focus,
      z.array(focusField).parse(focus(profile.priorities, offer, group.policy, expected)),
      'priorities',
    )
  }
}

/** Validate references in dependency order before trusting any saved difference. */
function checkLinks(file: Report) {
  checkContext(file)
  const incompatible = incompatibleInputs(file.comparison.cases)
  for (const [index, offer] of file.comparison.offers.entries()) {
    const { imports, exports } = checkOffer(offer, file.selection[index]!)
    checkDays(file, offer, imports, exports)
    checkPolicies(file, offer, exports, incompatible)
  }
}

/**
 * Validate the saved snapshot and its internal references without pricing it.
 * A consistent report cannot establish authenticity or current eligibility.
 * @throws For invalid, oversized or inconsistent reports.
 */
export function importReport(json: string): Report {
  const file = report.parse(read(json, limits.reportBytes))
  checkWork(file.input, file.selection)
  checkLinks(file)
  return file
}
/**
 * Run a matched comparison and serialise the private v1 report.
 * The caller supplies the generation time independently of the decision time.
 */
export function exportReport(
  value: ScenarioSet,
  candidates: readonly Candidate[],
  generatedAt: string,
): string {
  generatedAt = report.shape.generatedAt.parse(generatedAt)
  const input = study.parse(value)
  checkBytes(JSON.stringify(input), limits.reportBytes)
  const selected = selection(candidates)
  checkWork(input, selected)
  const file = report.parse({
    format: 'enket.report',
    version: 1,
    engineVersion: '1',
    adapterVersion: '1',
    generatedAt,
    input,
    selection: selected,
    comparison: compareScenarios(input, candidates),
  })
  checkLinks(file)
  checkCollections(file)
  const json = JSON.stringify(file)
  checkBytes(json, limits.reportBytes)
  return json
}

/**
 * Recalculate from the saved inputs and independently supplied candidates.
 * The saved selection constrains identity and order and grants no authority.
 * @throws If the report is invalid or the candidate revisions differ.
 */
export function replayReport(json: string, candidates: readonly Candidate[]) {
  const file = importReport(json)
  same(selection(candidates), file.selection, 'replay candidates')
  return compareScenarios(file.input, candidates)
}
