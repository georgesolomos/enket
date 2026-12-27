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
type HistoricalTarget = {
  pin: Pick<WindowStudy, 'endpoint' | 'planId' | 'lastUpdated' | 'sha256'>
  family: Extract<Selection['family'], 'anytime' | 'free4' | 'solarmax' | 'zerohero' | 'dodo'>
}
const targets: HistoricalTarget[] = [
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
export const postcode = home.site.postcode
export const distributor = home.site.distributor!
export const date = '2026-12-26'

export type Target = { selection: Selection; sha256: string }

// Use the decision instant for the test catalogue. No credit corrections or quote.
function household(at: string, region: Captures, selected: readonly Target[]) {
  const inputs = region.flatMap(({ capture }) => {
    const matches = selected.filter(
      ({ selection: { scope }, sha256 }) =>
        scope.endpoint === capture.endpoint &&
        scope.planId === capture.listing.planId &&
        scope.lastUpdated === capture.listing.lastUpdated &&
        scope.postcode === postcode &&
        scope.distributor === distributor &&
        sha256 === capture.sha256,
    )
    return matches.length === 1 ? [{ capture, selection: matches[0]!.selection }] : []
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

// Describe gaps in the original studies. These shapes are for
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

export function replay(
  at: string,
  region: Captures,
  questions: readonly WindowStudy[],
  selected: readonly Target[],
) {
  const candidates = region.map(({ offer, capture: { endpoint, sha256 } }) => ({
    offer,
    capture: { endpoint, sha256 },
  }))
  const { rows } = compareWindows({ at, date, profile: home, day: heating }, candidates, questions)
  const examples = household(at, region, selected)
  // Match the P7 pilot day and solar basis. Both archives supply evidence alone.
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
  return { assumptions: examples?.assumptions ?? null, results, screens: rows.map((r) => r.screen) }
}

type Rows = ReturnType<typeof replay>['results']
export function counts(rows: Rows) {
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

export function unstudiedShapes(rows: Rows) {
  const gaps: Record<string, number> = {}
  for (const { unstudied } of rows) {
    if (unstudied) gaps[unstudied] = (gaps[unstudied] ?? 0) + 1
  }
  return gaps
}

export const hardwarePilot = {
  solarPeakW: home.site.solarPeakW,
  usableWh: home.battery!.usableWh,
  day: heating,
}

export function regionalCoverage(
  captures: Captures,
  questions: readonly WindowStudy[] = studies,
  selected: readonly HistoricalTarget[] = targets,
) {
  const region = captures.filter(({ offer }) => matchesGeography(offer, postcode, distributor))
  // The historical discovery baseline covers just five general-use revisions.
  const worked: Target[] = selected.map(({ pin: { sha256, ...identity }, family }) => ({
    sha256,
    selection: {
      scope: { ...identity, postcode, distributor },
      family,
      controlledLoad: false,
      fairUseExampleKWh: family === 'free4' ? 24 : null,
      ...(family === 'solarmax' ? { eveningOrder: 'volume-first' } : {}),
    },
  }))
  const { assumptions, results } = replay(at, region, questions, worked)
  const featured = results.filter(hasWindow)
  return {
    at,
    date,
    postcode,
    distributor,
    discovery: visibility(captures.map(({ offer }) => offer.interpretation)),
    region: counts(results),
    withWindows: counts(featured),
    unstudied: unstudiedShapes(featured),
    hardwarePilot,
    householdAssumptions: assumptions,
    results,
  }
}
