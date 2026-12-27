import { createLegacyStudy } from '../../fixtures/legacy-study.ts'
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { plan } from '../../../examples/opportunities.ts'
import { uncapped } from '../../../examples/dispatch.ts'
import { dispatch } from '../../../src/dispatch/run.ts'
import { settleDailyBlocks } from '../../../src/billing/blocks.ts'
import { scenarioRange, type Scenario } from '../../../src/dispatch/scenario.ts'
import { contract } from '../../../examples/block-dispatch.ts'
import { compareBlockPolicies, type BlockPolicy } from '../../../src/dispatch/blocks.ts'

function createBase() {
  return createLegacyStudy().cases[0]!
}
function model(scenario: Scenario, policy: BlockPolicy, pricing = contract.pricing) {
  const [result] = compareBlockPolicies({
    ...createBase(),
    scenario,
    policies: [policy],
    contract: { ...contract, pricing },
  }).runs
  assert.equal(result!.status, 'modelled')
  return result!
}

function blank(hours = 24): Scenario {
  return {
    ...createLegacyStudy().scenarios[0]!,
    loadWh: Array<number>(hours).fill(0),
    solarWh: Array<number>(hours).fill(0),
    initialBatteryWh: 13500,
  }
}
const keepFull = { kind: 'selective-export', keepWh: 13500, charge: null } as const

const self = { kind: 'self-consumption' } as const
const scheduled = (maxAUDPerKWh = '0', targetWh = 12000) => ({
  kind: 'scheduled' as const,
  charge: { targetWh, maxAUDPerKWh },
})
const sale = (minAUDPerKWh = '0.15', keepWh = 6000) => ({
  ...keepFull,
  minAUDPerKWh,
  keepWh,
})
const { pricing } = contract
const { imports, exports } = pricing

describe('Dispatch with tiered prices', () => {
  it('a full battery can still sell surplus PV after the premium block runs out', () => {
    const { household } = createLegacyStudy()
    const scenario = blank()
    scenario.solarWh[18] = 3000
    scenario.solarWh[19] = 1200
    const diagnostic = dispatch(
      plan,
      household,
      {
        ...uncapped,
        export: { ...uncapped.export, dailyWh: 3000 },
      },
      scenario,
      keepFull,
    )
    assert.equal(diagnostic.status, 'unpriced')
    assert.equal(diagnostic.intervals[19]!.solarToGrid, 0)
    const r = model(scenario, { ...keepFull, minAUDPerKWh: '0.15' })
    assert.equal(r.intervals[19]!.solarToGrid, 1200)
    assert.equal(r.intervals[19]!.curtailedWh, 0)
    assert.equal(r.settlement.days[0]!.exports.tail!.wh, 1200)
    assert.equal(r.settlement.exportCreditAUD, '0.51')
  })

  it('household demand takes the free block first and compulsory imports still use the paid tail', () => {
    const scenario = blank()
    scenario.initialBatteryWh = 2000
    scenario.loadWh[11] = 1800
    scenario.loadWh[12] = 4000
    const r = model(scenario, scheduled())
    assert.equal(r.intervals[11]!.gridToLoad, 1800)
    assert.equal(r.intervals[11]!.gridToBattery, 3200)
    assert.equal(r.intervals[12]!.gridToBattery, 0)
    assert.equal(r.intervals[12]!.batteryToLoad, 2888)
    assert.equal(r.intervals[12]!.gridToLoad, 1112)
    const day = r.settlement.days[0]!
    assert.deepEqual(day.imports.first!.batteryWh, { min: 3200, max: 3200 })
    assert.equal(day.imports.tail!.wh, 1112)
    assert.equal(day.imports.tail!.amountAUD, '0.3555064')
    assert.equal(r.finalBatteryWh, 2000)
    assert.equal(r.comparisonAUD, '0.36')
  })

  it('price ceilings apply to each import tier and to outside charging, including equality', () => {
    const scenario = blank()
    scenario.initialBatteryWh = 2000
    scenario.loadWh[11] = 2000
    const tiers = { ...pricing, imports: { ...imports, tailAUDPerKWh: '0.1' } }
    const low = model(scenario, scheduled('0.099999999999999999'), tiers)
    const high = model(scenario, scheduled('0.1'), tiers)
    assert.equal(low.intervals[11]!.gridToBattery, 3000)
    assert.equal(high.intervals[11]!.gridToBattery, 4000)
    assert.equal(high.intervals[12]!.gridToBattery, 5000)
    assert.equal(high.intervals[13]!.gridToBattery, 1526)
    assert.deepEqual(high.settlement.days[0]!.imports.first!.batteryWh, { min: 3000, max: 4000 })
    assert.equal(high.settlement.days[0]!.imports.tail!.wh, 7526)
    assert.equal(high.settlement.importAUD, '0.7526')
    const outside = model(scenario, scheduled('0.3197'), tiers)
    assert.equal(outside.intervals[0]!.gridToBattery, 5000)
    assert.equal(outside.settlement.days[0]!.imports.unusedWh, 3000)
  })

  it('a partial free block displaces only the remaining eligible demand before discharge', () => {
    const scenario = blank()
    scenario.loadWh[11] = 5400
    const r = model(scenario, scheduled())
    assert.equal(r.intervals[11]!.gridToLoad, 5000)
    assert.equal(r.intervals[11]!.batteryToLoad, 400)
    assert.equal(r.settlement.importAUD, '0')
  })

  it('discretionary sales share a block with PV, honour the minimum and stay in the window', () => {
    const scenario = blank()
    scenario.solarWh[18] = 1200
    const high = model(scenario, sale('0.050000000000000001'))
    const low = model(scenario, sale('0.05'))
    assert.equal(high.intervals[18]!.solarToGrid, 1200)
    assert.equal(high.intervals[18]!.batteryToGrid, 1800)
    assert.equal(high.intervals[19]!.batteryToGrid, 0)
    assert.equal(high.settlement.exportCreditAUD, '0.45')
    assert.equal(low.intervals[17]!.batteryToGrid, 0)
    assert.equal(low.intervals[18]!.batteryToGrid, 3800)
    assert.equal(low.intervals[19]!.batteryToGrid, 3325)
    assert.equal(low.finalBatteryWh, 6000)
    assert.deepEqual(low.settlement.days[0]!.exports.first!.batteryWh, { min: 1800, max: 3000 })
    assert.equal(low.settlement.days[0]!.exports.tail!.wh, 5325)
    assert.equal(low.settlement.exportCreditAUD, '0.71625')
  })

  it('use PV for storage below the sale threshold, then sell surplus only at positive prices', () => {
    const scenario = blank()
    scenario.initialBatteryWh = 12550
    scenario.solarWh[18] = 4800
    const active = model(scenario, sale())
    assert.equal(active.intervals[18]!.solarToBattery, 1000)
    assert.equal(active.intervals[18]!.solarToGrid, 3800)
    assert.equal(active.intervals[18]!.batteryToGrid, 0)
    for (const tailAUDPerKWh of ['0', '-0.01']) {
      const r = model(scenario, sale(), { ...pricing, exports: { ...exports, tailAUDPerKWh } })
      assert.equal(r.intervals[18]!.solarToGrid, 3000)
      assert.equal(r.intervals[18]!.curtailedWh, 800)
    }
    scenario.initialBatteryWh = 2000
    assert.equal(model(scenario, sale()).intervals[18]!.solarToGrid, 3000)
    assert.equal(model(scenario, self).intervals[18]!.solarToGrid, 0)
  })

  it('zero volume starts at the tail, including overlapping charge and sale windows', () => {
    const scenario = blank()
    scenario.initialBatteryWh = 7000
    const terms = {
      ...pricing,
      imports: { ...imports, dailyWh: 0, tailAUDPerKWh: '-0.01' },
      exports: { ...exports, windows: imports.windows, dailyWh: 0 },
    }
    const r = model(scenario, { ...sale('0.05'), charge: scheduled().charge }, terms)
    assert.equal(r.intervals[11]!.batteryToGrid, 950)
    assert.equal(r.intervals[11]!.gridToBattery, 0)
    const charge = model(scenario, { ...sale(), charge: scheduled().charge }, terms)
    assert.equal(charge.intervals[11]!.gridToBattery, 5000)
    assert.equal(charge.settlement.days[0]!.imports.first!.wh, 0)
    assert.equal(charge.settlement.importAUD, '-0.05263')
  })

  it('inverter headroom, connection, household load and hard reserve limit battery flows', () => {
    const base = createBase()
    const scenario = blank()
    scenario.loadWh[18] = 2500
    scenario.solarWh[18] = 3500
    const r = model(scenario, sale('0.05', 0))
    assert.equal(r.intervals[18]!.solarToGrid, 1000)
    assert.equal(r.intervals[18]!.batteryToGrid, 1500)
    assert.equal(r.minimumBatteryWh, 2000)
    const limited = compareBlockPolicies({
      ...base,
      scenario,
      policies: [sale('0.05', 0)],
      profile: { ...base.profile, site: { ...base.profile.site, exportLimitW: 1200 } },
    }).runs[0]!
    assert.equal(limited.status, 'modelled')
    assert.equal(limited.intervals[18]!.batteryToGrid, 200)
    scenario.initialBatteryWh = 2000
    scenario.solarWh[11] = 2700
    assert.equal(model(scenario, scheduled()).intervals[11]!.gridToBattery, 2300)
  })
})

describe('Time and storage across intervals', () => {
  it('daily blocks reset across midnight while storage carries over and split windows share volume', () => {
    const scenario = blank(48)
    scenario.initialBatteryWh = 2000
    for (const i of [11, 35]) scenario.loadWh[i] = 2000
    const terms = {
      ...pricing,
      imports: {
        ...imports,
        windows: [
          { startMinute: 660, endMinute: 720 },
          { startMinute: 780, endMinute: 840 },
        ],
      },
    }
    const r = model(scenario, { ...sale('0.15', 2000), charge: scheduled().charge }, terms)
    assert.deepEqual(
      r.settlement.days.map((d) => [d.imports.first!.wh, d.exports.first!.wh]),
      [
        [5000, 2707],
        [5000, 2708],
      ],
    )
    assert.equal(r.intervals[13]!.gridToBattery, 0)
    assert.equal(r.intervals[24]!.batteryWh, r.intervals[23]!.batteryWh)
    assert.equal(r.finalBatteryWh, 2000)
  })

  it('future weather, demand and terminal valuation never change an earlier decision', () => {
    const scenario = blank()
    scenario.initialBatteryWh = 2000
    const policy = { ...sale('0.15', 2000), charge: scheduled().charge }
    const a = model(scenario, policy)
    scenario.solarWh[19] = 4000
    scenario.loadWh[20] = 3000
    scenario.terminalValueAUDPerKWh = '1'
    const b = model(scenario, policy)
    assert.deepEqual(a.intervals.slice(0, 19), b.intervals.slice(0, 19))
    assert.equal(b.settlement.days[0]!.exports.tail!.wh, 0)
    assert.equal(b.intervals[19]!.solarToBattery, 4000)
  })

  it('terminal adjustment uses fractional storage and unrounded net, with separate valuation and minimum holds', () => {
    const base = createBase()
    const scenario = blank()
    scenario.initialBatteryWh = 2000
    scenario.loadWh[0] = 16
    scenario.solarWh[10] = 1
    const r = model(scenario, self)
    assert.equal(r.settlement.importAUD, '0.0051152')
    assert.equal(r.settlement.netEnergyAUD, '0.01')
    assert.equal(r.terminalAdjustmentAUD, '-0.0002375')
    assert.equal(r.comparisonAUD, '0.00')
    delete scenario.terminalValueAUDPerKWh
    const run = () => compareBlockPolicies({ ...base, scenario, policies: [self] }).runs[0]!
    const unpriced = run()
    assert.equal(unpriced.status, 'unpriced')
    assert.deepEqual(unpriced.settlement, r.settlement)
    assert.ok(!('comparisonAUD' in unpriced))
    scenario.terminalMinimumWh = 2001
    assert.equal(run().status, 'infeasible')
    scenario.terminalMinimumWh = 2000
    scenario.solarWh[10] = 0
    assert.equal(run().status, 'modelled')
    scenario.loadWh[0] = 6001
    const short = run()
    assert.equal(short.status, 'infeasible')
    assert.ok('shortfallWh' in short && short.shortfallWh === 1)
  })

  it('repeated civil hours share a single block, skipped hours introduce no opportunity', () => {
    const terms = {
      ...pricing,
      imports: { ...imports, windows: [{ startMinute: 120, endMinute: 180 }], dailyWh: 6000 },
    }
    for (const [hours, start, expected] of [
      [25, '2026-04-04T13:30:00Z', [5000, 1000]],
      [23, '2026-10-03T14:30:00Z', [0, 0]],
    ] as const) {
      const scenario = { ...blank(hours), start, initialBatteryWh: 2000 }
      const r = model(scenario, scheduled(), terms)
      assert.deepEqual(
        r.intervals.slice(2, 4).map((f) => f.gridToBattery),
        expected,
      )
      assert.equal(r.settlement.days[0]!.minutes, hours * 60)
      assert.equal(r.settlement.days[0]!.imports.unusedWh, hours === 25 ? 0 : 6000)
    }
  })

  it('fixed AEST, incomplete days and straddling clock boundaries', () => {
    const base = createBase()
    const scenario = { ...blank(), start: '2026-01-11T14:00:00Z', initialBatteryWh: 2000 }
    const r = model(scenario, scheduled(), { ...pricing, clock: 'AEST' })
    assert.equal(r.intervals[11]!.gridToBattery, 5000)
    assert.equal(r.settlement.days[0]!.imports.exhaustedIn, '2026-01-12T01:00:00.000Z')
    assert.throws(() => model(scenario, self), /complete contract days/)
    const runs = compareBlockPolicies({
      ...base,
      contract: {
        ...contract,
        pricing: {
          ...pricing,
          imports: { ...imports, windows: [{ startMinute: 665, endMinute: 720 }] },
        },
      },
    }).runs
    for (const run of runs) {
      assert.equal(run.status, 'unresolved')
      assert.match(run.issues.join(' '), /finer intervals/)
    }
  })
})

describe('Action permissions and validation', () => {
  it('operation, owner, equipment and contract holds are specific to the action requested', () => {
    const input = createBase()
    const statuses = () => compareBlockPolicies(input).runs.map((r) => r.status)
    const exportHeld = ['modelled', 'modelled', 'unresolved', 'unresolved']
    input.contract.batteryExport.permitted = null
    assert.deepEqual(statuses(), exportHeld)
    input.contract.batteryExport.permitted = true
    input.profile.battery!.exportEnabled = false
    assert.deepEqual(statuses(), exportHeld)
    input.profile.battery!.exportEnabled = true
    input.profile.operatingPreferences!.batteryExport = 'decline'
    assert.deepEqual(statuses(), exportHeld)
    input.profile.operatingPreferences!.batteryExport = 'allow'
    input.contract.batteryExport.operation = 'dynamicAutomation'
    assert.deepEqual(statuses(), exportHeld)
    input.contract.batteryExport.operation = 'scheduled'
    input.contract.gridCharging.permitted = false
    input.policies.push(sale())
    assert.deepEqual(statuses(), ['modelled', 'unresolved', 'unresolved', 'unresolved', 'modelled'])
  })

  it('missing hardware and inconsistent solar hold all policies, invalid contracts and extra permissions throw', () => {
    const base = createBase()
    const input = createBase()
    input.profile.site.totalInverterW = null
    input.scenario.solarWh[3] = 8001
    for (const r of compareBlockPolicies(input).runs) {
      assert.equal(r.status, 'unresolved')
      assert.match(r.issues.join(' '), /inverter/)
      assert.match(r.issues.join(' '), /8001 Wh/)
      assert.ok(!('settlement' in r))
    }
    assert.throws(() => compareBlockPolicies({ ...base, policies: [] }))
    assert.throws(() => compareBlockPolicies({ ...base, policies: [sale('0')] }))
    assert.throws(
      () => compareBlockPolicies({ ...base, policies: [sale('0.001', 14000)] }),
      /exceeds capacity/,
    )
    const misuse = createBase()
    Object.assign(misuse.contract.gridCharging, { dailyWh: 50000 })
    assert.throws(() => compareBlockPolicies(misuse), /dailyWh/)
    Object.assign(misuse.contract, contract)
    Object.assign(misuse.contract, { pricing: uncapped })
    assert.throws(() => compareBlockPolicies(misuse), /synthetic-daily-blocks/)
  })
})

describe('Policy comparisons', () => {
  it('all seasonal policies conserve energy and independently reproduce P7d from the resulting meter flows', () => {
    const { cases } = createLegacyStudy()
    for (const input of cases) {
      const result = compareBlockPolicies(input)
      assert.equal(result.information, 'current-interval')
      assert.deepEqual(JSON.parse(JSON.stringify(result)), result)
      const { scenario } = input
      for (const r of result.runs) {
        assert.equal(r.status, 'modelled')
        assert.ok(!('bill' in r))
        let state = scenario.initialBatteryWh
        const readings = r.intervals.map((f, i) => {
          const { gridToLoad, gridToBattery, solarToGrid, batteryToGrid } = f
          const pv = f.solarToLoad + f.solarToBattery + solarToGrid
          const charge = gridToBattery + f.solarToBattery
          const discharge = batteryToGrid + f.batteryToLoad
          assert.equal(pv + f.curtailedWh, scenario.solarWh[i])
          assert.equal(f.solarToLoad + gridToLoad + f.batteryToLoad, scenario.loadWh[i])
          assert.ok(Object.values(f).every((v) => v >= 0))
          assert.ok(!(charge && discharge))
          assert.ok(!(gridToLoad + gridToBattery && solarToGrid + batteryToGrid))
          assert.ok(gridToLoad + gridToBattery <= 6000)
          assert.ok(solarToGrid + batteryToGrid <= 5000)
          assert.ok(pv + gridToBattery + discharge <= 5000)
          state += charge * 0.95 - discharge / 0.95
          // Allow sub-microWh drift from accumulating fractional Wh over the trace.
          assert.ok(Math.abs(state - f.batteryWh) < 1e-8)
          assert.ok(f.batteryWh >= 2000 && f.batteryWh <= 13500)
          return {
            start: new Date(Date.parse(scenario.start) + i * 3600000).toISOString(),
            gridToLoad,
            gridToBattery,
            solarToGrid,
            batteryToGrid,
          }
        })
        assert.deepEqual(
          r.settlement,
          settleDailyBlocks(scenarioRange(scenario, input.profile.site.timeZone), pricing, {
            intervalMinutes: 60,
            readings,
          }),
        )
      }
    }
  })

  it('the winter energy advantage reverses when the same stored energy value applies to both policies', () => {
    const { cases } = createLegacyStudy()
    const runs = compareBlockPolicies(cases[1]!).runs
    assert.deepEqual(
      runs.map((r) => r.status === 'modelled' && [r.settlement.netEnergyAUD, r.comparisonAUD]),
      [
        ['2.61', '2.61'],
        ['1.09', '0.03'],
        ['1.02', '0.79'],
        ['1.09', '0.94'],
      ],
    )
    const winter = cases[1]!
    for (const [terminalValueAUDPerKWh, expected] of [
      ['0.01', ['1.04', '1.01']],
      ['0.02', ['1.00', '1.00']],
      ['0.03', ['0.96', '1.00']],
    ] as const) {
      const study = compareBlockPolicies({
        ...winter,
        scenario: { ...winter.scenario, terminalValueAUDPerKWh },
      })
      assert.deepEqual(
        study.runs.slice(1, 3).map((r) => r.status === 'modelled' && r.comparisonAUD),
        expected,
      )
    }
  })
})
