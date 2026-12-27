import { emptyTrace } from '../../fixtures/readings.ts'
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { scenarios, policies, uncapped } from '../../../examples/dispatch.ts'
import { plan, household } from '../../../examples/opportunities.ts'
import { dispatch } from '../../../src/dispatch/run.ts'
import { scenarioRange } from '../../../src/dispatch/scenario.ts'
import { splitDaily } from '../../../src/opportunities/window.ts'
import { day } from '../../../examples/billing.ts'
import { terms } from '../../../examples/blocks.ts'
import { settleDailyBlocks } from '../../../src/billing/blocks.ts'

describe('Daily blocks against independent calculations', () => {
  it('matched P5 flows agree with P3 energy amounts while first blocks remain unexhausted', () => {
    const contract = structuredClone(terms)
    contract.imports.dailyWh = 50000
    contract.imports.outsideAUDPerKWh = '0.40'
    contract.exports = {
      windows: [{ startMinute: 1020, endMinute: 1260 }],
      dailyWh: 30000,
      firstAUDPerKWh: '0.28',
      tailAUDPerKWh: '0.02',
      outsideAUDPerKWh: '0.02',
    }
    for (const scenario of scenarios) {
      for (const policy of policies) {
        const run = dispatch(plan, household, uncapped, scenario, policy)
        assert.equal(run.status, 'modelled')
        const { start, intervalMinutes } = scenario
        const range = scenarioRange(scenario, household.site.timeZone)
        const trace = emptyTrace(start, run.intervals.length, intervalMinutes)
        trace.readings = run.intervals.map(
          ({ gridToLoad, gridToBattery, solarToGrid, batteryToGrid }, i) => ({
            start: trace.readings[i]!.start,
            gridToLoad,
            gridToBattery,
            solarToGrid,
            batteryToGrid,
          }),
        )
        const result = settleDailyBlocks(range, contract, trace)
        assert.equal(result.importAUD, run.bill.importAUD)
        assert.equal(result.exportCreditAUD, run.bill.exportCreditAUD)
        assert.equal(
          result.days.reduce((s, d) => s + d.imports.totalWh, 0),
          run.importedWh,
        )
        assert.equal(
          result.days.reduce((s, d) => s + d.exports.totalWh, 0),
          run.exportedWh,
        )
        assert.equal(
          result.days.reduce((s, d) => s + d.imports.first!.batteryWh.min, 0),
          run.freeGridChargeWh,
        )
        assert.equal(
          result.days.reduce((s, d) => s + d.exports.first!.wh, 0),
          run.selectedExport!.wh,
        )
      }
    }
  })

  it('the larger P7b home cannot allocate later household and PV flows ahead of earlier battery flows', () => {
    const contract = structuredClone(terms)
    contract.imports.dailyWh = 50000
    contract.exports.dailyWh = 30000
    const trace = emptyTrace(day.start, 24, 60)
    for (const hour of [11, 12, 13])
      Object.assign(trace.readings[hour]!, { gridToLoad: 4000, gridToBattery: 20000 })
    for (const hour of [18, 19, 20])
      Object.assign(trace.readings[hour]!, { solarToGrid: 3000, batteryToGrid: 17000 })
    const result = settleDailyBlocks(day, contract, trace)
    const { imports, exports } = result.days[0]!
    // Each window is still an independent ceiling experiment. Only the
    // time ordering within a window changes the allocation here.
    assert.equal(splitDaily(50000, 12000, 60000).first.batteryWh, 38000)
    assert.equal(splitDaily(30000, 9000, 51000).first.batteryWh, 21000)
    assert.deepEqual(imports.first!.batteryWh, { min: 40000, max: 42000 })
    assert.deepEqual(exports.first!.batteryWh, { min: 24000, max: 27000 })
    assert.equal(result.importAUD, '7.0334')
    assert.equal(result.exportCreditAUD, '6')
    assert.equal(result.netEnergyAUD, '1.03')
  })
})
