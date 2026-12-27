import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { candidates, input } from '../../../examples/comparison.ts'
import { cases as blocks } from '../../../examples/block-dispatch.ts'
import { cases, household } from '../../../examples/opportunities.ts'
import { study } from '../../../examples/scenarios.ts'
import { compareScenarios } from '../../../src/comparison/scenarios.ts'
import { chargeBound, exportBound } from '../../../src/opportunities/bounds.ts'
import { profile } from '../../../src/profile.ts'

describe('Worked household examples', () => {
  it('all current household examples use the same system and full-charge starting states', () => {
    for (const home of [household, input.profile, study.profile, ...blocks.map((b) => b.profile)]) {
      assert.equal(home.site.solarPeakW, 10000)
      assert.equal(home.battery?.usableWh, 32000)
    }
    for (const { scenario } of [...study.cases, ...blocks])
      assert.equal(scenario.solarBasis?.arrayPeakW, household.site.solarPeakW)
    assert.equal(input.day.export.startWh, 32000)
    assert.equal(cases[0]!.caseDay.charge.startWh, 32000)
    assert.equal(cases[0]!.caseDay.export.startWh, 32000)
  })

  it('the larger battery can use a fourth hour even at light load, but the inverter limits sales', () => {
    const { site, battery } = profile.parse(household)
    assert.ok(battery)
    for (const [houseImportW, morningWh, expected] of [
      [1000, 8000, [15000, 20000]],
      [3700, 3000, [6900, 9200]],
      [3700, 0, [6900, 9200]],
    ] as const) {
      const state = {
        startWh: battery.reserveWh + morningWh * battery.chargeEfficiency,
        inverterAvailableW: 5000,
        houseImportW,
      }
      const amounts = [180, 240].map((minutes) => {
        const result = chargeBound(site, battery, state, 'uncapped', minutes)
        assert.equal(result.status, 'bounded')
        return result.wh
      })
      assert.deepEqual(amounts, expected)
    }
    const sale = { startWh: battery.usableWh, inverterAvailableW: 5000, netLoadW: 500 }
    for (const [minutes, wh] of [
      [180, 13500],
      [240, 18000],
    ] as const) {
      const result = exportBound(site, battery, sale, 'uncapped', minutes)
      assert.equal(result.status, 'bounded')
      assert.equal(result.wh, wh)
      assert.ok(result.binding.includes('inverter'))
    }
  })

  it('winter preference reverses at the updated example valuations', () => {
    for (const [value, expected] of [
      ['0.23', '-0.05'],
      ['0.25', '0.05'],
    ] as const) {
      const result = compareScenarios(
        {
          ...study,
          cases: [{ scenario: { ...input.scenario, terminalValueAUDPerKWh: value } }],
          reference: { offerIndex: 1, policyIndex: 1 },
        },
        candidates,
      )
      assert.equal(result.offers[1]!.policies[2]!.runs[0]!.differenceAUD, expected)
    }
  })
})
