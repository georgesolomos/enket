// Private historical replay. A visible feature, a pinned hardware question,
// an indicative household example and a bill are independent observations.
import { compareHome, compareScenario } from '../../src/engine.ts'
import { compareWindows, type WindowStudy } from '../../src/comparison/windows.ts'
import { buildCatalogue, type Selection } from '../../src/ingest/catalogue.ts'
import { policies, scenarios } from '../../examples/dispatch.ts'
import {
  hasWindow,
  windowShape,
  matchesGeography,
  visibility,
  type DiscoveryCapture,
} from '../discovery/population.ts'
import { at, home, pins } from './pilot.ts'
import { heating, studies } from './windows.ts'

// Reviewed scope and complete incentives in the pinned archives. Discovery
// contains only TU. The expanded SA replay also checks SR, SRCL and TUCL.
export const lumoPrimaryLoad = {
  'LUM1116702SRE3@EME': '4e7059c946544a308f67e9cd7b4e022279948fb7acfe25adac16c1a3174c638f',
  'LUM1116703SRE3@EME': '9ad258ac5dc2a504e0ffab69d6c8791b168c46231f4123c192b1a46a31315fe7',
  'LUM1116704SRE3@EME': '0d25b0ef9435773e650044909fd578255dc199be54300f0a29b505a9238b730b',
  'LUM1116705SRE3@EME': 'f131a4946bdff9658739425adff38259295fac69202b05ce2b1de09085445917',
} as const

type Captures = readonly DiscoveryCapture[]
type HistoricalTarget = Pick<Selection, 'primaryLoadSha256'> & {
  reviewedSolarSharer?: true
  pin: Pick<WindowStudy, 'endpoint' | 'planId' | 'lastUpdated' | 'sha256'>
  family: Extract<
    Selection['family'],
    'anytime' | 'free4' | 'solarmax' | 'zerohero' | 'dodo' | 'radian' | 'daily-24kWh' | 'evmax'
  >
  controlledLoad?: boolean
}
const targets: HistoricalTarget[] = [
  {
    pin: {
      endpoint: 'radian',
      planId: 'IOR1219569MRE1@EME',
      lastUpdated: '2026-11-18T04:53:15.978Z',
      sha256: 'c91b70cbe365a154d9772b75d96f6195c24bb5b4f783a493f590b2a7f4643d14',
    },
    family: 'radian',
  },
  {
    pin: {
      endpoint: 'radian',
      planId: 'IOR1219570MRE1@EME',
      lastUpdated: '2026-11-18T04:53:16.438Z',
      sha256: 'f5ef59a252dcac04c2e46b9b37eb8f8ebf7fb828e2934a9f4b1decc686bd06b4',
    },
    family: 'radian',
    controlledLoad: true,
  },
  {
    pin: {
      endpoint: 'alinta',
      planId: 'ALI1138361SRE2@EME',
      lastUpdated: '2026-07-09T05:07:16.178Z',
      sha256: 'f0677632c1326d71e90c19fbf10ef89bafa08fb843453392379a1ace88f4be6b',
    },
    family: 'daily-24kWh',
    controlledLoad: true,
  },
  {
    pin: {
      endpoint: 'covau',
      planId: 'COV1117999SRE1@EME',
      lastUpdated: '2026-06-30T14:06:51.067Z',
      sha256: 'b7ab76c03edd35a02d36b3d3be8938d9d345be25baba4352c246f16de24db988',
    },
    family: 'daily-24kWh',
    reviewedSolarSharer: true,
  },
  {
    pin: {
      endpoint: 'future-x',
      planId: 'FXP1125577SRE1@EME',
      lastUpdated: '2026-07-01T00:32:10.606Z',
      sha256: 'e91a25fe6e60fff15dcc0fe623a6c6790b230f6252222f248d1ec323f283f751',
    },
    family: 'daily-24kWh',
  },
  {
    pin: {
      endpoint: 'globird',
      planId: 'GLO1128317SRE2@EME',
      lastUpdated: '2026-07-03T07:56:30.462Z',
      sha256: '54569fd269677a318987f021a526e52d782390e7d5a00c3ba158bdaedbbedbce',
    },
    family: 'daily-24kWh',
    controlledLoad: true,
  },
  {
    pin: {
      endpoint: 'lumo',
      planId: 'LUM1116702SRE3@EME',
      lastUpdated: '2026-12-14T14:05:26.023Z',
      sha256: '7d4953e03d5eb3445e5d28a0c307095bcfe6b21d1edcc8e9dfa4a98339337286',
    },
    family: 'daily-24kWh',
    primaryLoadSha256: lumoPrimaryLoad['LUM1116702SRE3@EME'],
  },
  {
    pin: {
      endpoint: 'powershop',
      planId: 'PSH1221650SRE1@EME',
      lastUpdated: '2026-12-09T14:05:25.109Z',
      sha256: '374f2e5fc442690ba925e7a086eebe3941a41bcb228be345289fed22af2e1441',
    },
    family: 'daily-24kWh',
    controlledLoad: true,
  },
  {
    pin: {
      endpoint: 'covau',
      planId: 'COV1117615MRE3@EME',
      lastUpdated: '2026-09-30T14:08:00.190Z',
      sha256: 'a3c29fddb8f1275a931a76a7ade2b5305fed34650beb5b1fd539d32595f98158',
    },
    family: 'evmax',
  },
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
      unstudied: study ? null : windowShape(region[i]!.offer.interpretation),
      ...(example && 'datedExamples' in example ? { dated: example } : {}),
      ...(example && 'status' in example ? { unsupported: example } : {}),
      household:
        example && !('datedExamples' in example) && !('status' in example)
          ? {
              family: example.facts.family,
              ...(example.solarSharer ? { solarSharer: example.solarSharer } : {}),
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
        r.dated?.gridPermission === 'confirmed' ||
        (r.dated?.exampleKind === 'surplus' && r.dated.directExportPermission === 'confirmed') ||
        r.dated?.storedExportPermission === 'confirmed' ||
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
  // Count dated opportunities apart from the five recurring household examples.
  const worked: Target[] = selected.map(
    ({
      pin: { sha256, ...identity },
      family,
      controlledLoad = false,
      primaryLoadSha256,
      reviewedSolarSharer,
    }) => ({
      sha256,
      selection: {
        scope: { ...identity, postcode, distributor },
        family,
        controlledLoad,
        ...(primaryLoadSha256 && { primaryLoadSha256 }),
        fairUseExampleKWh: family === 'free4' ? 24 : null,
        ...(family === 'dodo' || reviewedSolarSharer ? { solarSharerSha256: sha256 } : {}),
        ...(family === 'solarmax' ? { eveningOrder: 'volume-first' } : {}),
      },
    }),
  )
  const { assumptions, results } = replay(at, region, questions, worked)
  const featured = results.filter(hasWindow)
  const discoveryCounts = (rows: Rows) => ({
    ...counts(rows),
    datedExamples: rows.filter((r) => r.dated).length,
  })
  return {
    at,
    date,
    postcode,
    distributor,
    discovery: visibility(captures.map(({ offer }) => offer.interpretation)),
    region: discoveryCounts(results),
    withWindows: discoveryCounts(featured),
    unstudied: unstudiedShapes(featured),
    hardwarePilot,
    householdAssumptions: assumptions,
    results,
  }
}
