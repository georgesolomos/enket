import { createLegacyStudy } from '../../fixtures/legacy-study.ts'
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { candidates } from '../../../examples/comparison.ts'
import { flat, policies, uncapped } from '../../../examples/dispatch.ts'
import { example, plan } from '../../../examples/opportunities.ts'
import { compareScenarios } from '../../../src/comparison/scenarios.ts'
import { compareScenario } from '../../../src/comparison/compare.ts'
import { detail } from '../../../src/ingest/source.ts'
import { normalise } from '../../../src/offer.ts'

const free = { offer: plan, terms: uncapped }

describe('Matched weather and policy comparisons', () => {
  it('all policies use the same cases, fixed parameters and same-case reference, without hindsight', () => {
    const { study } = createLegacyStudy()
    const result = compareScenarios(study, candidates)
    assert.doesNotThrow(() => JSON.stringify(result))
    assert.equal(result.information, 'current-interval')
    assert.deepEqual(
      result.offers.map((o) => o.evidence.planId),
      ['free-tier', 'free-afternoon', 'flat'],
    )
    const held = result.offers[0]!
    assert.equal(held.evidence.freeImport[0]!.volume, 12)
    for (const p of held.policies) {
      assert.equal(p.summary.coverage.modelled, 0)
      assert.equal(p.summary.coverage.total, 3)
      assert.equal(p.summary.range, null)
      assert.ok(p.runs.every((r) => r.result.status === 'unresolved' && r.differenceAUD === null))
    }
    const options = result.offers[1]!.policies
    assert.deepEqual(
      options.map((p) => p.policy),
      policies,
    )
    const charge = options[1]!
    const sale = options[2]!
    assert.deepEqual(
      charge.runs.map((r) => r.scenarioId),
      result.cases.map((c) => c.scenarioId),
    )
    assert.deepEqual(
      charge.runs.map((r) => r.differenceAUD),
      ['0.27', '-2.17', '-5.03'],
    )
    assert.deepEqual(charge.summary.range, {
      worst: { comparisonAUD: '3.72', scenarioIds: ['Consecutive cloudy days'] },
      best: { comparisonAUD: '1.42', scenarioIds: ['Sunny summer'] },
    })
    assert.equal(sale.summary.range?.best.comparisonAUD, '1.17')
    assert.equal(sale.summary.range?.worst.comparisonAUD, '4.41')
    assert.equal(charge.summary.minimumEveningWh, 5157)
    assert.equal(sale.summary.minimumEveningWh, 736)
    assert.ok(result.offers[2]!.policies[0]!.runs.every((r) => r.differenceAUD === '0.00'))
  })

  it('the selected FiT is a subset of settled exports, separate from passive solar at other rates', () => {
    const { input } = createLegacyStudy()
    const result = compareScenario({ ...input, policy: policies[2]! }, [free]).rows[0]!.result
    assert.equal(result.status, 'modelled')
    assert.equal(result.exportedWh, 10239)
    assert.equal(result.selectedExport?.wh, 8548)
    assert.equal(result.selectedExport?.batteryWh, 8548)
    assert.equal(result.selectedExport?.solarWh, 0)
    assert.equal(result.selectedExport?.creditAUD, '2.39344')
    assert.equal(result.bill.exportCreditAUD, '2.42726')
    assert.equal(result.bill.totalAUD, '2.73')
    assert.equal(result.evening?.samples[0]?.aboveReserveWh, 2421)
    assert.equal(result.evening?.samples[0]?.at, '2026-07-12T10:30:00.000Z')
  })

  it('free household load and charging are distinct, including passive exports during a selected band', () => {
    const { input } = createLegacyStudy()
    const winter = input.scenario
    const loadWh = Array<number>(24).fill(0)
    const solarWh = Array<number>(24).fill(0)
    loadWh[11] = 1000
    solarWh[16] = 3000
    solarWh[17] = 2000
    const scenario = { ...winter, loadWh, solarWh }
    const result = compareScenario({ ...input, scenario }, [free]).rows[0]!.result
    assert.equal(result.status, 'modelled')
    assert.equal(result.freeHouseholdWh, 1000)
    assert.equal(result.importedWh, 1000 + result.freeGridChargeWh)
    assert.equal(result.bill.importAUD, '0')
    assert.equal(result.selectedExport?.solarWh, 2000)
    assert.equal(result.selectedExport?.batteryWh, 0)
    assert.equal(result.selectedExport?.creditAUD, '0.56')
    assert.ok(result.exportedWh > 2000)
    const noSelection = {
      offer: plan,
      terms: { ...uncapped, export: { ...uncapped.export, ratePath: null } },
    }
    const other = compareScenario({ ...input, scenario }, [noSelection]).rows[0]!.result
    assert.equal(other.status, 'modelled')
    assert.equal(other.selectedExport, null)
    assert.deepEqual(other.bill, result.bill)
  })

  it('a missing weather case stays in coverage and holds the range, never the other offers', () => {
    const { study } = createLegacyStudy()
    const expiring = normalise(detail.parse({ ...example, effectiveTo: '2026-05-01T00:00:00Z' }))
    const result = compareScenarios({ ...study, reference: { offerIndex: 0, policyIndex: 1 } }, [
      { offer: expiring, terms: uncapped },
      candidates[2]!,
    ])
    const partial = result.offers[0]!.policies[1]!
    assert.equal(partial.summary.coverage.total, 3)
    assert.equal(partial.summary.coverage.modelled, 1)
    assert.deepEqual(
      partial.summary.coverage.missing.map((r) => r.status),
      ['unresolved', 'unresolved'],
    )
    assert.equal(partial.summary.range, null)
    assert.equal(partial.summary.minimumEveningWh, null)
    const flatRun = result.offers[1]!.policies[0]!
    assert.deepEqual(
      flatRun.runs.map((r) => r.differenceAUD),
      ['-0.27', null, null],
    )
    assert.equal(flatRun.summary.range?.worst.comparisonAUD, '8.75')
  })

  it('an unvalued battery allows a bill but no reference comparison or range', () => {
    const { input, study } = createLegacyStudy()
    const winter = input.scenario
    const scenario = { ...winter, terminalValueAUDPerKWh: undefined }
    const result = compareScenarios(
      { ...study, cases: [{ scenario }], reference: { offerIndex: 0, policyIndex: 1 } },
      [free],
    )
    for (const option of result.offers[0]!.policies) {
      const run = option.runs[0]!
      assert.equal(run.result.status, 'unpriced')
      assert.ok('bill' in run.result)
      assert.equal(run.differenceAUD, null)
      assert.equal(option.summary.range, null)
    }
  })
})

describe('Priorities and permission', () => {
  it('priority order changes emphasis while preserving outcomes, stability, actions and input order', () => {
    const { household, study } = createLegacyStudy()
    const offer = normalise(
      detail.parse({
        ...example,
        electricityContract: { ...example.electricityContract, isFixed: false },
      }),
    )
    const run = (priorities: string[]) =>
      compareScenarios(
        {
          ...study,
          profile: { ...household, priorities },
          reference: { offerIndex: 0, policyIndex: 1 },
        },
        [{ offer, terms: uncapped }],
      ).offers[0]!.policies[2]!
    const a = run(study.profile.priorities)
    const b = run([...study.profile.priorities].reverse())
    assert.deepEqual(a.runs, b.runs)
    assert.deepEqual(a.summary, b.summary)
    assert.deepEqual(a.focus, b.focus.slice().reverse())
    assert.deepEqual(
      a.focus.map((f) => f.priority),
      study.profile.priorities,
    )
    const stable = a.focus.find((f) => f.priority === 'stableRates')!
    assert.equal(stable.fixed, false)
    const simple = a.focus.find((f) => f.priority === 'simplerOperation')!
    assert.equal(simple.gridCharge, 'scheduled')
    assert.equal(simple.batteryExport, 'scheduled')
    assert.equal(a.focus.find((f) => f.priority === 'reserveCoverage')!.minimumAboveReserveWh, 736)
  })

  it('owner vetoes, consent to actions and control restrictions stay visible for every policy', () => {
    const { household, input, study } = createLegacyStudy()
    const controlled = {
      ...free,
      terms: {
        ...uncapped,
        requirements: { ...uncapped.requirements, retailerControl: 'required' as const },
      },
    }
    const profile = {
      ...household,
      operatingPreferences: { ...household.operatingPreferences, batteryExport: 'decline' },
    }
    const { offers } = compareScenarios(
      { ...study, profile, cases: [input], reference: { offerIndex: 0, policyIndex: 0 } },
      [controlled, free, { offer: flat }],
    )
    assert.equal(offers[0]!.screen.status, 'excluded')
    assert.equal(offers[2]!.screen.status, 'needs-confirmation')
    assert.equal(offers[1]!.days[0]!.day?.charge.status, 'bounded')
    assert.deepEqual(
      offers[1]!.policies.map((p) => p.runs[0]!.result.status),
      ['modelled', 'modelled', 'unresolved'],
    )
    assert.ok(offers.every((o) => o.policies.every((p) => p.runs[0]!.differenceAUD === null)))
    assert.equal(offers[1]!.policies[2]!.summary.coverage.modelled, 0)
  })
})

describe('Comparable ranges and evening reserve', () => {
  it('duration, resolution and stored energy assumptions must agree for a combined range', () => {
    const { input, study } = createLegacyStudy()
    const winter = input.scenario
    const baseline = {
      ...study,
      policies: [input.policy],
      reference: { offerIndex: 0, policyIndex: 0 },
    }
    const day = Array<number>(24).fill(0)
    const halfHour = Array<number>(96).fill(0)
    for (const [key, change] of [
      ['duration', { loadWh: day, solarWh: day }],
      ['intervalMinutes', { intervalMinutes: 30, loadWh: halfHour, solarWh: halfHour }],
      ['initialBatteryWh', { initialBatteryWh: 3000 }],
      ['terminalMinimumWh', { terminalMinimumWh: 3000 }],
      ['terminalValueAUDPerKWh', { terminalValueAUDPerKWh: '0.19' }],
    ] as const) {
      const scenario = { ...winter, ...change, id: key }
      const comparison = compareScenarios(
        { ...baseline, cases: [{ scenario: winter }, { scenario }] },
        [free],
      )
      const option = comparison.offers[0]!.policies[0]!
      assert.deepEqual(option.summary.coverage.incompatible, [key])
      assert.equal(option.summary.coverage.modelled, 2)
      assert.equal(option.summary.range, null)
      assert.ok(option.runs.every((r) => r.differenceAUD === '0.00'))
    }
  })

  it('ties survive decimal formatting and the range handles negative costs', () => {
    const { household, input, study } = createLegacyStudy()
    const winter = input.scenario
    const sunny = (id: string, watts: number) => {
      const solarWh = Array<number>(24).fill(0)
      solarWh.fill(watts, 17, 21)
      return {
        scenario: {
          ...winter,
          id,
          solarWh,
          loadWh: Array<number>(24).fill(0),
          initialBatteryWh: 13500,
          terminalValueAUDPerKWh: id === 'A' ? '0.25' : '0.2500',
        },
      }
    }
    const { offers } = compareScenarios(
      {
        at: study.at,
        profile: household,
        policies: [policies[0]!],
        cases: [sunny('A', 5000), sunny('B', 5000), sunny('C', 2000)],
      },
      [free],
    )
    const option = offers[0]!.policies[0]!
    assert.deepEqual(option.summary.range, {
      worst: { comparisonAUD: '-1.14', scenarioIds: ['C'] },
      best: { comparisonAUD: '-4.50', scenarioIds: ['A', 'B'] },
    })
    assert.ok(option.runs.every((r) => r.differenceAUD === null))
  })

  it('site-local evening headroom stays unknown between fixed AEST readings without holding cost', () => {
    const { household, input, study } = createLegacyStudy()
    const winter = input.scenario
    const offer = normalise(
      detail.parse({
        ...example,
        electricityContract: { ...example.electricityContract, timeZone: 'AEST' },
      }),
    )
    const scenario = { ...winter, start: '2026-07-11T14:00:00Z' }
    const result = compareScenarios(
      { at: study.at, profile: household, cases: [{ scenario }], policies: [input.policy] },
      [{ ...free, offer }],
    )
    const option = result.offers[0]!.policies[0]!
    const run = option.runs[0]!.result
    assert.equal(run.status, 'modelled')
    assert.equal(run.evening?.samples[0]?.at, '2026-07-12T10:30:00.000Z')
    assert.equal(run.evening?.samples[0]?.aboveReserveWh, null)
    assert.equal(option.summary.minimumEveningWh, null)
    assert.ok(option.summary.range)
  })

  it('local 20:00 samples follow both daylight transitions, never a fixed interval index', () => {
    const { input, study } = createLegacyStudy()
    const winter = input.scenario
    for (const [start, at, hours] of [
      ['2026-04-04T13:30:00Z', '2026-04-05T10:30:00.000Z', 25],
      ['2026-10-03T14:30:00Z', '2026-10-04T09:30:00.000Z', 23],
    ] as const) {
      const solarWh = Array<number>(hours).fill(0)
      solarWh[hours - 5] = 1000
      solarWh[hours - 4] = 2000
      const scenario = { ...winter, start, solarWh, loadWh: Array<number>(hours).fill(0) }
      const run = compareScenario({ ...input, at: study.at, scenario, policy: policies[0]! }, [
        free,
      ]).rows[0]!.result
      assert.equal(run.status, 'modelled')
      assert.equal(run.evening?.samples.length, 1)
      assert.equal(run.evening?.samples[0]?.at, at)
      assert.equal(run.evening?.samples[0]?.aboveReserveWh, 950)
    }
  })
})

describe('Reference selection and policy identity', () => {
  it('duplicate case IDs, empty sets and invalid reference indices fail explicitly', () => {
    const { input, study } = createLegacyStudy()
    assert.throws(
      () => compareScenarios({ ...study, cases: [input, input] }, candidates),
      /Duplicate/,
    )
    assert.throws(() => compareScenarios({ ...study, policies: [] }, candidates))
    assert.throws(() => compareScenarios({ ...study, cases: [] }, candidates))
    assert.throws(() => compareScenarios(study, []))
    for (const reference of [
      { offerIndex: 3, policyIndex: 0 },
      { offerIndex: 0, policyIndex: -1 },
      { offerIndex: 0, policyIndex: 0.5 },
    ])
      assert.throws(() => compareScenarios({ ...study, reference }, candidates), /reference/)
  })

  it('different targets for the same policy kind retain their own runs and reference', () => {
    const { study } = createLegacyStudy()
    const settings = [4000, 12000].map((targetWh) => ({
      kind: 'scheduled' as const,
      charge: { targetWh, maxAUDPerKWh: '0' },
    }))
    const comparison = compareScenarios(
      {
        ...study,
        policies: settings,
        reference: { offerIndex: 0, policyIndex: 1 },
      },
      [free],
    )
    const group = comparison.offers[0]!.policies
    assert.deepEqual(
      group.map((p) => p.policy),
      settings,
    )
    assert.ok(group[0]!.runs.some((r) => r.differenceAUD !== '0.00'))
    assert.ok(group[1]!.runs.every((r) => r.differenceAUD === '0.00'))
  })

  it('a daily cap and missing valuation keep both questions, with no bill or monetary benefit', () => {
    const { input } = createLegacyStudy()
    const winter = input.scenario
    const terms = { ...uncapped, charge: { ...uncapped.charge, dailyWh: 12000 } }
    const scenario = { ...winter, terminalValueAUDPerKWh: undefined }
    const r = compareScenario({ ...input, scenario, policy: policies[2]! }, [
      { offer: plan, terms },
    ]).rows[0]!.result
    assert.equal(r.status, 'unpriced')
    assert.ok(!('bill' in r))
    assert.ok(r.issues.some((s) => s.includes('energy value')))
    assert.ok(r.issues.some((s) => s.includes('caps')))
    assert.equal(r.selectedExport?.wh, 8548)
    assert.equal(r.selectedExport?.creditAUD, null)
  })
})
