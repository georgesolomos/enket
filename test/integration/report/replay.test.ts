import { createLegacyStudy } from '../../fixtures/legacy-study.ts'
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { candidates } from '../../../examples/comparison.ts'
import { example, assumptions } from '../../../examples/opportunities.ts'
import { detail } from '../../../src/ingest/source.ts'
import { normalise } from '../../../src/offer.ts'
import { compareScenarios } from '../../../src/comparison/scenarios.ts'
import { summaryCSV } from '../../../src/report/csv.ts'
import {
  exportReport,
  importReport,
  replayReport,
  importProfile,
  exportProfile,
  limits,
  type Report,
} from '../../../src/report/files.ts'

const generatedAt = '2026-12-24T00:00:00Z'
const variant = (planId: string, postcode = '5000') =>
  normalise(
    detail.parse({
      ...example,
      planId,
      displayName: 'PRIVATE',
      geography: { ...example.geography, includedPostcodes: [postcode] },
      electricityContract: { ...example.electricityContract, terms: 'PRIVATE' },
    }),
  )
const capture = {
  snapshot: '1'.repeat(64),
  endpoint: 'example',
  sha256: '2'.repeat(64),
  fetchedAt: generatedAt,
  reviewId: '3'.repeat(64),
  reviewState: 'pending' as const,
  reviewExpiresAt: null,
}
const mixed = [
  ...candidates,
  { offer: variant('pending'), capture },
  { offer: variant('excluded', '2000') },
  {
    offer: variant('capped'),
    terms: { ...assumptions, billing: { ...assumptions.billing, planId: 'capped' } },
  },
]
function createReportStudy() {
  const { input, study } = createLegacyStudy()
  const { terminalValueAUDPerKWh: _value, ...winter } = input.scenario
  const set = {
    ...study,
    cases: [
      ...study.cases,
      { scenario: { ...winter, id: 'no value' }, day: input.day },
      { scenario: { ...winter, id: 'empty', terminalMinimumWh: 13500 } },
    ],
  }

  return { input, study, set, winter }
}

describe('Report export and replay', () => {
  it('a private file preserves mixed evidence, all outcomes and the inputs for independent replay', () => {
    const { set } = createReportStudy()
    const json = exportReport(set, mixed, generatedAt)
    assert.doesNotMatch(json, /PRIVATE|statement|electricityContract":|reviewNotes/)
    const report = importReport(json)
    assert.deepEqual(report.input, set)
    assert.deepEqual(report.comparison, compareScenarios(set, mixed))
    assert.deepEqual(replayReport(json, mixed), report.comparison)
    const rows = report.comparison.offers
    assert.deepEqual(rows[3]!.source, capture)
    const runs = rows.flatMap((row) => row.policies.flatMap((p) => p.runs.map((r) => r.result)))
    assert.deepEqual(
      new Set(runs.map((r) => r.status)),
      new Set([
        'modelled',
        'unresolved',
        'infeasible',
        'unpriced',
        'needs-confirmation',
        'excluded',
      ]),
    )
    const noValue = rows[1]!.policies[1]!.runs[3]!.result
    assert.equal(noValue.status, 'unpriced')
    assert.ok('bill' in noValue && noValue.bill)
    const cap = rows[5]!.policies[1]!.runs[1]!.result
    assert.equal(cap.status, 'unpriced')
    assert.ok(!('bill' in cap))
  })

  it('edited snapshots cannot authorise dispatch, and replay ignores saved results and review claims', () => {
    const { study } = createLegacyStudy()
    const json = exportReport(study, mixed, generatedAt)
    const edited = importReport(json)
    const row = edited.comparison.offers[1]!
    row.assumptions!.charge.permitted = false
    const result = row.policies[1]!.runs[0]!.result
    assert.equal(result.status, 'modelled')
    result.bill.totalAUD = '999.00'
    const source = edited.comparison.offers[3]!.source!
    source.reviewState = 'approved'
    source.reviewExpiresAt = '2027-01-01T00:00:00Z'
    const changed = JSON.stringify(edited)
    assert.deepEqual(replayReport(changed, mixed), importReport(json).comparison)
    const evidenceOnly = mixed.map(({ offer }, i) => (i === 3 ? mixed[3]! : { offer }))
    const replay = replayReport(json, evidenceOnly)
    assert.equal(replay.offers[1]!.policies[1]!.runs[0]!.result.status, 'needs-confirmation')
    assert.throws(() => replayReport(json, mixed.toReversed()), /replay candidates/)
    const other = [...mixed]
    other[3] = { offer: variant('pending'), capture: { ...capture, sha256: '9'.repeat(64) } }
    assert.throws(() => replayReport(json, other), /replay candidates/)
  })
})

describe('Report validation', () => {
  it('reject extra fields throughout snapshots, including nested source data and executable claims', () => {
    const { study } = createLegacyStudy()
    const json = exportReport(study, mixed, generatedAt)
    for (const target of [
      (r: Report) => r.input.profile.site,
      (r: Report) => r.input.cases[0]!.scenario,
      (r: Report) => r.comparison.offers[3]!.source!,
      (r: Report) => r.comparison.offers[0]!.evidence.imports.bands[0]!.windows![0]!,
      (r: Report) => r.comparison.offers[1]!.assumptions!.billing,
      (r: Report) => r.comparison.offers[1]!.screen.plan.reasons[0]!,
      (r: Report) => r.comparison.offers[1]!.policies[0]!.runs[0]!.result,
    ]) {
      const file: Report = JSON.parse(json)
      Object.assign(target(file), { schedule: [], reviewNotes: 'PRIVATE', raw: {} })
      assert.throws(() => importReport(JSON.stringify(file)))
    }
    const file = importReport(json)
    file.comparison.offers[3]!.assumptions = {
      ...assumptions,
      billing: { ...assumptions.billing, planId: 'pending' },
    }
    assert.throws(() => importReport(JSON.stringify(file)), /permissions/)
  })

  it('verify versions, order, outcome-specific fields, summaries and matched reference bindings', () => {
    const { study } = createLegacyStudy()
    const json = exportReport(study, candidates, generatedAt)
    const edits: ((r: Report) => unknown)[] = [
      (r) => Object.assign(r, { version: 2 }),
      (r) => Object.assign(r, { adapterVersion: '2' }),
      (r) => Object.assign(r, { engineVersion: '2' }),
      (r) => Object.assign(r.input.profile, { version: 0 }),
      (r) => r.comparison.cases.reverse(),
      (r) => r.comparison.offers.reverse(),
      (r) => r.selection.reverse(),
      (r) => r.input.policies.reverse(),
      (r) => (r.input.reference!.offerIndex = 42),
      (r) => (r.comparison.reference!.policyIndex = 1),
      (r) => r.comparison.offers[1]!.days.pop(),
      (r) => r.comparison.offers[1]!.policies[0]!.runs.reverse(),
      (r) => (r.comparison.offers[1]!.policies[0]!.runs[0]!.differenceAUD = null),
      (r) => (r.comparison.offers[1]!.policies[0]!.summary.range!.best.scenarioIds = ['unknown']),
      (r) => r.comparison.offers[1]!.policies[0]!.focus.reverse(),
      (r) => (r.comparison.offers[1]!.assumptions!.billing.planId = 'flat'),
      (r) =>
        Object.assign(r.comparison.offers[0]!.policies[0]!.runs[0]!.result, {
          comparisonAUD: '0.00',
        }),
      (r) => r.input.cases[0]!.scenario.loadWh.pop(),
      (r) => (r.input.cases[0]!.scenario.initialBatteryWh = 90000),
      (r) => (r.input.cases[0]!.scenario.id = r.input.cases[1]!.scenario.id),
      (r) => (r.selection[1] = r.selection[0]!),
    ]
    for (const edit of edits) {
      const file: Report = JSON.parse(json)
      edit(file)
      assert.throws(() => importReport(JSON.stringify(file)), String(edit))
    }
  })
})

describe('Profile and report limits', () => {
  it('standalone profiles preserve string postcodes and require bounded, strict v1 inputs', () => {
    const { study } = createLegacyStudy()
    const home = { ...study.profile, site: { ...study.profile.site, postcode: '0800' } }
    assert.deepEqual(importProfile(exportProfile(home)), home)
    for (const value of [
      { ...home, priorities: ['stableRates', 'stableRates'] },
      { ...home, battery: { ...home.battery, reserveWh: 99999 } },
      { ...home, site: { ...home.site, meterType: 123 } },
      { ...home, site: { ...home.site, timeZone: 'Not/AZone' } },
      { ...home, operatingPreferences: { ...home.operatingPreferences, secret: 'secret' } },
      {
        ...home,
        operatingPreferences: { ...home.operatingPreferences, willingness: ['manual', 'manual'] },
      },
      { ...home, version: 0 },
      { ...home, nmi: 'extra' },
    ])
      assert.throws(() => importProfile(JSON.stringify(value)))
    assert.throws(() => importProfile('é'.repeat(limits.profileBytes)), /byte limit/)
    assert.throws(() => importReport(' '.repeat(limits.reportBytes + 1)), /byte limit/)
  })

  it('cap aggregate intervals and calendar days before executing and when loading a file', () => {
    const { study, winter } = createReportStudy()
    const json = exportReport(study, candidates, generatedAt)
    for (const [length, intervalMinutes, n] of [
      [250000, 1, 1],
      [366, 1440, 13],
    ] as const) {
      const file: Report = JSON.parse(json)
      const series = Array<number>(length).fill(0)
      file.input.cases = Array.from({ length: n }, (_, i) => ({
        scenario: { ...winter, id: String(i), intervalMinutes, loadWh: series, solarWh: series },
      }))
      assert.throws(() => exportReport(file.input, candidates, generatedAt), /work limit/)
      assert.throws(() => importReport(JSON.stringify(file)), /work limit/)
    }
    assert.throws(
      () => exportReport(study, [...candidates, candidates[0]!], generatedAt),
      /Duplicate offer/,
    )
    const policies = ['0.00', '0'].map((maxAUDPerKWh) => ({
      kind: 'scheduled' as const,
      charge: { maxAUDPerKWh, targetWh: 12000 },
    }))
    assert.throws(
      () => exportReport({ ...study, policies }, candidates, generatedAt),
      /Duplicate policy/,
    )
  })
})

describe('Portable summaries and evidence', () => {
  it('CSV has one line per run, escapes user strings and preserves numeric negatives and blanks', () => {
    const { study, set, input } = createReportStudy()
    const csv = summaryCSV(exportReport(set, mixed, generatedAt))
    const [header, ...lines] = csv.trimEnd().split('\r\n')
    const fields = header!.split(',')
    const value = (row: number, key: string) => lines[row]!.split(',')[fields.indexOf(key)]
    assert.equal(lines.length, 90)
    assert.equal(value(0, 'status'), '"unresolved"')
    assert.equal(value(0, 'billAUD'), '')
    assert.equal(value(21, 'differenceAUD'), '-2.17')
    assert.equal(value(23, 'billAUD'), '3.54')
    assert.equal(value(23, 'comparisonAUD'), '')
    assert.equal(value(81, 'billAUD'), '')
    const scenario = { ...input.scenario, id: '=1+1', label: '\u200B@SUM(1,2)"\r\n+1' }
    const malicious = summaryCSV(
      exportReport({ ...study, cases: [{ scenario }] }, candidates, generatedAt),
    )
    assert.equal(malicious.trimEnd().split('\n').length, 10)
    assert.ok(malicious.includes(`"'=1+1","'\u200B@SUM(1,2)""  +1"`))
    assert.doesNotMatch(malicious, /PRIVATE|postcode|loadWh|solarWh/)
  })

  it('a physical ceiling stays unvalued and load shortfall identifies the interval without a reference', () => {
    const { study, winter, input } = createReportStudy()
    const { reference: _reference, ...noRef } = study
    const profile = {
      ...study.profile,
      operatingPreferences: { ...study.profile.operatingPreferences, retailerControl: 'allow' },
    }
    const cases = [
      { scenario: { ...winter, loadWh: [15000, ...winter.loadWh.slice(1)] }, day: input.day },
    ]
    const controlled = {
      offer: variant('controlled'),
      terms: {
        ...assumptions,
        requirements: { ...assumptions.requirements, retailerControl: 'required' as const },
        billing: { ...assumptions.billing, planId: 'controlled' },
      },
    }
    const json = exportReport(
      { ...noRef, profile, cases },
      [controlled, candidates[1]!],
      generatedAt,
    )
    const { comparison } = importReport(json)
    assert.equal(comparison.reference, null)
    const ceiling = comparison.offers[0]!.days[0]!.day!.export
    assert.equal(ceiling.status, 'physical-only')
    assert.equal(ceiling.physicalCeiling.wh, 8925)
    assert.ok(!('grossCreditAUD' in ceiling))
    const run = comparison.offers[1]!.policies[1]!.runs[0]!
    assert.equal(run.result.status, 'infeasible')
    assert.ok(
      'interval' in run.result && run.result.interval === 0 && run.result.shortfallWh === 9000,
    )
    assert.equal(run.differenceAUD, null)
  })

  it('reject invalid energy series, nested data, scope, windows and selected rate references', () => {
    const { set } = createReportStudy()
    const json = exportReport(set, mixed, generatedAt)
    const edits: ((r: Report) => unknown)[] = [
      (r) => (r.input.cases[0]!.scenario.solarWh[0] = -1),
      (r) => (r.input.cases[3]!.day!.export.startWh = 20000),
      (r) => (r.comparison.offers[3]!.source!.reviewState = 'approved'),
      (r) => r.comparison.offers[1]!.evidence.timedExport.reverse(),
      (r) => (r.comparison.offers[1]!.evidence.freeImport[0]!.path = '/missing'),
      (r) => (r.comparison.offers[1]!.days[3]!.day!.charge.windows[0]!.unitPrice = '9'),
      (r) => (r.comparison.offers[1]!.evidence.exports.bands[0]!.rates[0]!.path = '/missing'),
      (r) => {
        const result = r.comparison.offers[1]!.policies[1]!.runs[0]!.result
        assert.equal(result.status, 'modelled')
        result.selectedExport!.wh++
      },
    ]
    for (const edit of edits) {
      const file: Report = JSON.parse(json)
      edit(file)
      assert.throws(() => importReport(JSON.stringify(file)), String(edit))
    }
    assert.throws(() => importReport('['.repeat(50) + ']'.repeat(50)), /nesting/)
    assert.throws(() => importReport(JSON.stringify(Array(4097).fill(0))), /Collection/)
  })
})
