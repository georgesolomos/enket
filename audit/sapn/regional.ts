// Private historical replay. A visible feature, a pinned hardware question,
// an indicative household example and a bill are independent observations.
import { compareHome, compareScenario } from '../../src/engine.ts'
import { compareWindows, type WindowStudy } from '../../src/comparison/windows.ts'
import { buildCatalogue, type Selection } from '../../src/ingest/catalogue.ts'
import { policies, scenarios } from '../../examples/dispatch.ts'
import {
  hasWindow,
  matchesGeography,
  visibility,
  type DiscoveryCapture,
} from '../discovery/population.ts'
import { at, home, pins } from './pilot.ts'
import { heating, studies } from './windows.ts'

type Captures = readonly DiscoveryCapture[]
type Target = {
  pin: Pick<WindowStudy, 'endpoint' | 'planId' | 'lastUpdated' | 'sha256'>
  family: Extract<Selection['family'], 'anytime' | 'free4' | 'solarmax' | 'zerohero' | 'dodo'>
}
const targets: Target[] = [
  { pin: pins.flat, family: 'anytime' },
  { pin: pins.free4, family: 'free4' },
  { pin: pins.solarMax, family: 'solarmax' },
  { pin: pins.zeroHero, family: 'zerohero' },
  {
    pin: {
      endpoint: 'dodo',
      planId: 'DOD1110329SRE1@EME',
      lastUpdated: '2026-06-30T14:07:35.996Z',
      sha256: 'b341633cea0f51befbb7a54734fffe0e0b1d36fc6aa725332ab07083b3ae6b13',
    },
    family: 'dodo',
  },
]
const postcode = home.site.postcode
const distributor = home.site.distributor!
const date = '2026-12-26'

// Only the general-use versions common to the pilot and this archive.
// The decision instant stands in for a catalogue build time in this exercise.
// No inferred retrieval timestamp, credit correction or supplementary quote.
function household(region: Captures, selected: readonly Target[]) {
  const inputs = region.flatMap(({ capture }) => {
    const {
      endpoint,
      listing: { planId, lastUpdated },
      sha256,
    } = capture
    const matches = selected.filter(
      ({ pin }) =>
        pin.endpoint === endpoint &&
        pin.planId === planId &&
        pin.lastUpdated === lastUpdated &&
        pin.sha256 === sha256,
    )
    if (matches.length !== 1) return []
    const { family } = matches[0]!
    const selection: Selection = {
      scope: { endpoint, planId, lastUpdated, postcode, distributor },
      family,
      controlledLoad: false,
      fairUseExampleKWh: family === 'free4' ? 24 : null,
      ...(family === 'solarmax' ? { eveningOrder: 'volume-first' } : {}),
    }
    return [{ capture, selection }]
  })
  if (!inputs.length) return null
  const source = buildCatalogue(at, inputs, [])
  const result = compareHome(source, { at, home: { postcode, solar: true, battery: true } })
  return {
    assumptions: result.assumptions,
    versions: Object.values(result.versions),
  }
}

type WindowRow = ReturnType<typeof compareWindows>['rows'][number]

// Describe the ten gaps in the original studies. These shapes are for
// counting only. They never select a study or another retailer's rules.
function unstudiedShape({ study, evidence: e }: WindowRow) {
  if (study || !hasWindow(e)) return null
  if (!e.freeImport.length) return 'timed-export-only'
  const [tier] = e.freeImport
  const w = tier?.windows[0]
  if (
    e.freeImport.length === 1 &&
    !e.timedExport.length &&
    tier?.status === 'listed' &&
    tier.period === 'P1D' &&
    tier.measureUnit === 'KWH' &&
    tier.windows.length === 1 &&
    w
  ) {
    const days = new Set(w.days)
    if (tier.volume === 24 && days.size === 7 && w.startTime === '12:00' && w.endTime === '14:59')
      return 'daily-24kWh'
    if (
      tier.volume === 15 &&
      days.size === 2 &&
      days.has('SAT') &&
      days.has('SUN') &&
      w.startTime === '10:00' &&
      w.endTime === '15:59'
    )
      return 'weekend-15kWh'
  }
  return 'other'
}

function replay(region: Captures, questions: readonly WindowStudy[], selected: readonly Target[]) {
  const candidates = region.map(({ offer, capture: { endpoint, sha256 } }) => ({
    offer,
    capture: { endpoint, sha256 },
  }))
  const { rows } = compareWindows({ at, date, profile: home, day: heating }, candidates, questions)
  const examples = household(region, selected)
  // Match the P7 pilot date and solar basis. Discovery has no review or
  // snapshot identity, so the trace receives evidence alone.
  const trace = compareScenario(
    {
      at,
      profile: home,
      policy: policies[0]!,
      scenario: {
        ...scenarios[0]!,
        solarBasis: { arrayPeakW: home.site.solarPeakW },
        start: '2026-12-25T13:30:00Z',
      },
    },
    region.map(({ offer }) => ({ offer })),
  )
  const results = rows.map((row, i) => {
    const { capture, evidence: e, screen, study, windows } = row
    const example = examples?.versions.find(
      ({ facts }) =>
        facts.endpoint === capture.endpoint &&
        facts.planId === e.planId &&
        facts.lastUpdated === e.lastUpdated,
    )
    const circuits = region[i]!.offer.detail.electricityContract['controlledLoad']
    const { result } = trace.rows[i]!
    return {
      ...capture,
      planId: e.planId,
      lastUpdated: e.lastUpdated,
      effectiveFrom: e.effectiveFrom,
      effectiveTo: e.effectiveTo,
      clock: e.clock,
      freeImport: e.freeImport,
      timedExport: e.timedExport,
      importBands: e.imports.bands.filter((b) =>
        e.freeImport.some((f) => f.path.startsWith(b.path + '/')),
      ),
      // Include flat credit dates too. They explain the OVO and Dodo holds.
      exportBands: e.exports.bands,
      controlledLoadBlocks: Array.isArray(circuits) ? circuits.length : null,
      screen: screen.status,
      pendingChecks: [
        ...new Set(screen.plan.reasons.filter((r) => r.status !== 'eligible').map((r) => r.code)),
      ],
      study,
      windows,
      unstudied: unstudiedShape(row),
      household: example
        ? {
            family: example.facts.family,
            checks: example.checks,
            eligibility: example.eligibility,
            gridPermission: example.gridPermission,
            storedExportPermission: example.storedExportPermission,
            summer: example.summer,
            winter: example.winter,
            annualAUD: example.annualAUD,
          }
        : null,
      trace: result,
    }
  })
  return { assumptions: examples?.assumptions ?? null, results }
}

type Rows = ReturnType<typeof replay>['results']
function counts(rows: Rows) {
  const count = (condition: (row: Rows[number]) => boolean) => rows.filter(condition).length
  return {
    ...visibility(rows),
    studies: count((r) => !!r.study),
    hardware: count((r) => r.windows.some((w) => w.hardware !== null)),
    conditionalBlocks: count((r) => r.windows.some((w) => w.block !== null)),
    householdExamples: count((r) => !!r.household),
    indicativeSummer: count((r) => r.household?.summer.netAUD.status === 'indicative'),
    indicativeWinter: count((r) => r.household?.winter.netAUD.status === 'indicative'),
    indicativeAnnual: count((r) => r.household?.annualAUD.status === 'indicative'),
    confirmedPermissions: count(
      (r) =>
        r.windows.some((w) => w.action.permission === true) ||
        r.household?.gridPermission === 'confirmed' ||
        r.household?.storedExportPermission === 'confirmed',
    ),
    pricedBills: count((r) => 'bill' in r.trace && r.trace.bill.totalAUD !== null),
  }
}

export function regionalCoverage(
  captures: Captures,
  questions: readonly WindowStudy[] = studies,
  selected: readonly Target[] = targets,
) {
  const region = captures.filter(({ offer }) => matchesGeography(offer, postcode, distributor))
  const { assumptions, results } = replay(region, questions, selected)
  const featured = results.filter(hasWindow)
  const gaps: Record<string, number> = {}
  for (const { unstudied } of featured) {
    if (unstudied) gaps[unstudied] = (gaps[unstudied] ?? 0) + 1
  }
  return {
    at,
    date,
    postcode,
    distributor,
    discovery: visibility(captures.map(({ offer }) => offer.interpretation)),
    region: counts(results),
    withWindows: counts(featured),
    unstudied: gaps,
    hardwarePilot: {
      solarPeakW: home.site.solarPeakW,
      usableWh: home.battery!.usableWh,
      day: heating,
    },
    householdAssumptions: assumptions,
    results,
  }
}
