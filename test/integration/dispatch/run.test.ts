import { createLegacyStudy } from '../../fixtures/legacy-study.ts'
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { assumptions, example, plan } from '../../../examples/opportunities.ts'
import { detail } from '../../../src/ingest/source.ts'
import { normalise } from '../../../src/offer.ts'
import { dispatch } from '../../../src/dispatch/run.ts'
import type { OpportunityTerms } from '../../../src/opportunities/day.ts'
import { flat, uncapped, policies } from '../../../examples/dispatch.ts'
import type { Scenario, Policy } from '../../../src/dispatch/scenario.ts'

const terms = {
  ...uncapped,
  billing: { ...uncapped.billing, exportOption: 'disabled' },
} satisfies OpportunityTerms
function createIdealHome() {
  const { household } = createLegacyStudy()
  return {
    ...household,
    battery: {
      ...household.battery,
      usableWh: 4000,
      reserveWh: 0,
      chargeEfficiency: 1,
      dischargeEfficiency: 1,
    },
  }
}

const zeroes = (n = 24) => Array<number>(n).fill(0)
function weather(sunny: boolean) {
  const loadWh = zeroes(),
    solarWh = zeroes()
  loadWh[18] = 4000
  if (sunny) solarWh[10] = 4000
  return {
    id: sunny ? 'summer' : 'winter',
    label: sunny ? 'Sunny' : 'Cloudy',
    provenance: 'Synthetic example',
    start: sunny ? '2026-01-11T13:30:00Z' : '2026-07-11T14:30:00Z',
    intervalMinutes: 60,
    loadWh,
    solarWh,
    initialBatteryWh: 0,
    terminalMinimumWh: 0,
  }
}
const self = { kind: 'self-consumption' } as const
const scheduled = (targetWh: number) => ({
  kind: 'scheduled' as const,
  charge: { targetWh, maxAUDPerKWh: '0' },
})

const selective = (
  keepWh: number,
  charge: { targetWh: number; maxAUDPerKWh: string } | null = null,
): Policy => ({ kind: 'selective-export', keepWh, charge })
function blank(days = 1): Scenario {
  return { ...weather(false), loadWh: zeroes(24 * days), solarWh: zeroes(24 * days) }
}

describe('Household dispatch and conservation', () => {
  it('equal start and finish reproduce the sunny tie, cloudy premium and 1 kWh break-even', () => {
    const ideal = createIdealHome()
    for (const [sunny, policy, a, b] of [
      [true, scheduled(4000), '0', '0'],
      [false, self, '1.6', '1.2'],
      [false, scheduled(1000), '1.2', '1.2'],
      [false, scheduled(4000), '0', '1.2'],
    ] as const) {
      const scenario = weather(sunny)
      for (const [offer, expected] of [
        [plan, a],
        [flat, b],
      ] as const) {
        const result = dispatch(
          offer,
          ideal,
          { ...terms, billing: { ...terms.billing, planId: offer.detail.planId } },
          scenario,
          policy,
        )
        assert.equal(result.status, 'modelled')
        assert.equal(result.finalBatteryWh, 0)
        assert.equal(result.bill.importAUD, expected)
        assert.equal(result.bill.supplyAUD, '1.1')
      }
    }
  })

  it('all seasonal traces conserve energy and enforce both directions of every power limit', () => {
    const { household, scenarios } = createLegacyStudy()
    for (const trace of scenarios)
      for (const policy of policies)
        for (const offer of [plan, flat]) {
          const inputs = {
            ...uncapped,
            billing: { ...uncapped.billing, planId: offer.detail.planId },
          }
          const r = dispatch(offer, household, inputs, trace, policy)
          assert.equal(r.status, 'modelled')
          assert.equal(r.intervals.length, 48)
          assert.equal(r.trace.importWh.length, 48)
          assert.equal(r.trace.exportWh.length, 48)
          let state = trace.initialBatteryWh
          let minimum = state
          for (const [i, step] of r.intervals.entries()) {
            const incoming: number = r.trace.importWh[i]!,
              outgoing: number = r.trace.exportWh[i]!
            const charge = step.solarToBattery + step.gridToBattery
            const discharge = step.batteryToGrid + step.batteryToLoad
            assert.ok(Object.values(step).every((v) => v >= 0))
            assert.equal(step.solarToLoad + step.gridToLoad + step.batteryToLoad, trace.loadWh[i])
            assert.equal(
              step.solarToLoad + step.solarToBattery + step.solarToGrid + step.curtailedWh,
              trace.solarWh[i],
            )
            assert.equal(incoming, step.gridToLoad + step.gridToBattery)
            assert.equal(outgoing, step.solarToGrid + step.batteryToGrid)
            assert.ok(!(incoming && outgoing) && !(charge && discharge))
            assert.ok(charge <= 5000 && discharge <= 5000 && incoming <= 6000 && outgoing <= 5000)
            assert.ok(trace.solarWh[i]! - step.curtailedWh + step.gridToBattery + discharge <= 5000)
            state += charge * 0.95 - discharge / 0.95
            minimum = Math.min(minimum, state)
            // Allow sub-microWh drift from accumulating fractional Wh over the trace.
            assert.ok(Math.abs(state - step.batteryWh) < 1e-8)
            assert.ok(step.batteryWh >= 2000 && step.batteryWh <= 13500)
          }
          assert.ok(Math.abs(minimum - r.minimumBatteryWh) < 1e-8)
          assert.ok(Math.abs(state - r.finalBatteryWh) < 1e-8)
          assert.deepEqual(JSON.parse(JSON.stringify(r)), r)
        }
  })

  it('no policy can see future solar or load, including overnight', () => {
    const { household, scenarios } = createLegacyStudy()
    const before = scenarios[2]!
    const after = structuredClone(before)
    after.solarWh.fill(4800, 24)
    after.loadWh.fill(900, 24)
    for (const policy of policies) {
      const a = dispatch(plan, household, uncapped, before, policy)
      const b = dispatch(plan, household, uncapped, after, policy)
      assert.equal(a.status, 'modelled')
      assert.equal(b.status, 'modelled')
      assert.deepEqual(a.intervals.slice(0, 24), b.intervals.slice(0, 24))
      assert.notDeepEqual(a.intervals.slice(24), b.intervals.slice(24))
    }
  })

  it('consecutive cloudy days carry charge overnight and recharge only the missing energy', () => {
    const ideal = createIdealHome()
    const trace = blank(2)
    trace.loadWh[18] = 1000
    trace.loadWh[24] = 2000
    trace.loadWh[42] = 4000
    const r = dispatch(plan, ideal, terms, trace, scheduled(4000))
    assert.equal(r.status, 'modelled')
    assert.equal(r.intervals[23]!.batteryWh, 3000)
    assert.equal(r.intervals[24]!.batteryToLoad, 2000)
    assert.equal(r.intervals[35]!.gridToBattery, 3000)
    assert.equal(r.freeGridChargeWh, 7000)
    assert.equal(r.importedWh, 7000)
    assert.equal(r.bill.totalAUD, '2.20')
  })

  it('exact fractional state survives tiny charges and discharges, with no free energy', () => {
    const ideal = createIdealHome()
    const trace = blank()
    trace.solarWh.fill(1, 0, 10)
    trace.loadWh.fill(1, 10, 18)
    const home = {
      ...ideal,
      battery: { ...ideal.battery, chargeEfficiency: 0.8, dischargeEfficiency: 0.875 },
    }
    const r = dispatch(plan, home, terms, trace, self)
    assert.equal(r.status, 'modelled')
    assert.equal(r.intervals[0]!.batteryWh, 0.8)
    assert.equal(r.intervals[9]!.batteryWh, 8)
    assert.equal(r.finalBatteryWh, 0)
    assert.equal(r.importedWh, 1)
    assert.equal(r.trace.importWh[17], 1)
  })

  it('selective evening sale competes with later consumption and paid replenishment', () => {
    const ideal = createIdealHome()
    const trace = blank(2)
    trace.initialBatteryWh = 4000
    trace.terminalMinimumWh = 4000
    trace.loadWh[17] = 500
    trace.loadWh[22] = 1000
    const flatTerms = { ...uncapped, billing: { ...uncapped.billing, planId: 'flat' } }
    // No forced top-up. A sale without any subsequent refill misses the terminal constraint.
    const depleted = dispatch(flat, ideal, flatTerms, trace, selective(1000))
    assert.equal(depleted.status, 'infeasible')
    const r = dispatch(
      flat,
      ideal,
      flatTerms,
      trace,
      selective(1000, { targetWh: 4000, maxAUDPerKWh: '0.30' }),
    )
    assert.equal(r.status, 'modelled')
    assert.equal(r.intervals[17]!.batteryToGrid, 2500)
    assert.equal(r.intervals[17]!.batteryWh, 1000)
    assert.equal(r.intervals[21]!.gridToBattery, 3000)
    assert.equal(r.intervals[22]!.gridToLoad, 1000)
    // A second evening with no household demand sells another 3 kWh.
    assert.equal(r.intervals[41]!.batteryToGrid, 3000)
    assert.equal(r.intervals[45]!.gridToBattery, 3000)
    assert.equal(r.bill.exportCreditAUD, '1.54')
    assert.equal(r.bill.importAUD, '2.1')
    assert.equal(r.comparisonAUD, '2.76')
    assert.equal(r.finalBatteryWh, 4000)
  })

  it('solar, inverter, battery and connection share one physical budget', () => {
    const ideal = createIdealHome()
    const trace = blank()
    trace.solarWh[10] = 7500
    trace.solarWh[17] = 4200
    trace.loadWh[17] = 500
    trace.loadWh[18] = 3400
    const home = { ...ideal, site: { ...ideal.site, exportLimitW: 4300 } }
    const r = dispatch(plan, home, uncapped, trace, selective(0))
    assert.equal(r.status, 'modelled')
    assert.equal(r.intervals[10]!.curtailedWh, 2500)
    assert.equal(r.intervals[10]!.solarToBattery, 4000)
    assert.equal(r.intervals[10]!.solarToGrid, 1000)
    assert.equal(r.intervals[17]!.solarToGrid, 3700)
    assert.equal(r.intervals[17]!.batteryToGrid, 600)
    assert.equal(r.trace.exportWh[17], 4300)
    assert.equal(r.intervals[18]!.batteryToLoad, 3400)
    assert.equal(r.intervals[18]!.batteryToGrid, 0)
  })

  it('charging uses spare connection and inverter capacity, never discards unmet demand', () => {
    const ideal = createIdealHome()
    const trace = blank()
    trace.loadWh[11] = 5400
    trace.loadWh[12] = 5000
    trace.solarWh[12] = 4500
    trace.loadWh[13] = 7000
    trace.loadWh[19] = 100
    const r = dispatch(plan, ideal, terms, trace, scheduled(4000))
    assert.equal(r.status, 'modelled')
    assert.equal(r.intervals[11]!.gridToBattery, 600)
    assert.equal(r.intervals[12]!.gridToBattery, 500)
    assert.equal(r.intervals[13]!.batteryToLoad, 1000)
    assert.equal(r.trace.importWh[13], 6000)
    trace.loadWh[13] = 7101
    const failure = dispatch(plan, ideal, terms, trace, scheduled(4000))
    assert.equal(failure.status, 'infeasible')
    assert.ok('shortfallWh' in failure)
    assert.equal(failure.shortfallWh, 1)
    assert.equal(failure.interval, 13)
    assert.ok(!('bill' in failure))
  })
})

describe('Terminal energy and reserves', () => {
  it('unequal terminal state needs an explicit valuation, including sub-Wh changes', () => {
    const ideal = createIdealHome()
    const trace = blank()
    trace.solarWh[10] = 1
    const home = { ...ideal, battery: { ...ideal.battery, chargeEfficiency: 0.95 } }
    const held = dispatch(plan, home, terms, trace, self)
    assert.equal(held.status, 'unpriced')
    assert.equal(held.finalBatteryWh, 0.95)
    assert.ok('bill' in held)
    assert.equal(held.bill.totalAUD, '1.10')
    assert.ok(!('comparisonAUD' in held))
    const priced = dispatch(plan, home, terms, { ...trace, terminalValueAUDPerKWh: '0.20' }, self)
    assert.equal(priced.status, 'modelled')
    assert.equal(priced.terminalAdjustmentAUD, '-0.00019')
    const depleted = dispatch(
      plan,
      ideal,
      terms,
      { ...weather(false), initialBatteryWh: 4000, terminalValueAUDPerKWh: '0.25' },
      self,
    )
    assert.equal(depleted.status, 'modelled')
    assert.equal(depleted.bill.totalAUD, '1.10')
    assert.equal(depleted.terminalAdjustmentAUD, '1')
    assert.equal(depleted.comparisonAUD, '2.10')
  })

  it('terminal value is applied before the single rounding of the comparison', () => {
    const ideal = createIdealHome()
    const trace = blank()
    trace.loadWh[1] = 12 // $0.0048
    trace.solarWh[13] = 24 // $0.0096 of stored energy
    const r = dispatch(plan, ideal, terms, { ...trace, terminalValueAUDPerKWh: '0.4' }, self)
    assert.equal(r.status, 'modelled')
    assert.equal(r.bill.totalAUD, '1.10')
    assert.equal(r.comparisonAUD, '1.10')
  })

  it('reserve wins over requests to sell or serve the house', () => {
    const { household } = createLegacyStudy()
    const trace = {
      ...blank(),
      initialBatteryWh: 3000,
      terminalMinimumWh: 2000,
      terminalValueAUDPerKWh: '0.25',
    }
    trace.loadWh[18] = 500
    const r = dispatch(plan, household, uncapped, trace, selective(0))
    assert.equal(r.status, 'modelled')
    assert.equal(r.exportedWh, 950)
    assert.equal(r.importedWh, 500)
    assert.equal(r.minimumBatteryWh, 2000)
    assert.equal(r.finalBatteryWh, 2000)
  })
})

describe('Operating limits and permissions', () => {
  it('shared allowances reset on contract dates and never create a priced tier', () => {
    const ideal = createIdealHome()
    const trace = blank(2)
    for (const i of [11, 35]) {
      trace.loadWh[i] = 500
      trace.solarWh[i + 6] = 200
      trace.loadWh[i + 11] = 700
    }
    const capped = {
      ...assumptions,
      charge: { ...assumptions.charge, dailyWh: 2000 },
      export: { ...assumptions.export, dailyWh: 1000 },
    }
    const r = dispatch(
      plan,
      ideal,
      capped,
      trace,
      selective(0, { targetWh: 4000, maxAUDPerKWh: '0' }),
    )
    assert.equal(r.status, 'unpriced')
    assert.equal(r.freeGridChargeWh, 3000)
    assert.equal(r.freeHouseholdWh, 1000)
    assert.equal(r.selectedExport?.solarWh, 400)
    assert.equal(r.selectedExport?.batteryWh, 1600)
    assert.equal(r.selectedExport?.creditAUD, null)
    assert.equal(r.exportedWh, 2000)
    assert.equal(r.finalBatteryWh, 0)
    for (const i of [11, 35]) {
      assert.equal(r.intervals[i]!.gridToBattery, 1500)
      assert.equal(r.intervals[i + 6]!.batteryToGrid, 800)
    }
    assert.ok(!('bill' in r))
  })

  it('owner, hardware, contract, meter and scheme holds cannot become executable actions', () => {
    const ideal = createIdealHome()
    const trace = weather(false)
    const owner = (changes = {}) => ({
      ...ideal,
      operatingPreferences: { ...ideal.operatingPreferences, ...changes },
    })
    for (const home of [
      owner({ gridCharging: 'ask' }),
      owner({ gridCharging: 'decline' }),
      owner({ willingness: ['manual'] }),
      { ...ideal, battery: { ...ideal.battery, gridChargingEnabled: false } },
    ]) {
      assert.equal(dispatch(plan, home, terms, trace, scheduled(4000)).status, 'unresolved')
      assert.equal(dispatch(plan, home, terms, trace, self).status, 'modelled')
    }
    for (const option of [
      { ...terms, charge: { ...terms.charge, permitted: null } },
      { ...terms, charge: { ...terms.charge, dailyWh: null } },
      { ...terms, billing: { ...terms.billing, planId: 'other' } },
      { ...terms, billing: { ...terms.billing, exportOption: null } },
    ])
      assert.equal(dispatch(plan, ideal, option, trace, scheduled(4000)).status, 'unresolved')
    assert.equal(dispatch(plan, ideal, terms, trace, selective(0)).status, 'unresolved')
    assert.equal(
      dispatch(plan, owner({ batteryExport: 'decline' }), uncapped, trace, selective(0)).status,
      'unresolved',
    )
    const mandatory = {
      ...terms,
      requirements: { ...terms.requirements, retailerControl: 'required' as const },
    }
    assert.equal(dispatch(plan, ideal, mandatory, trace, self).status, 'excluded')
    assert.equal(
      dispatch(plan, owner({ retailerControl: 'allow' }), mandatory, trace, self).status,
      'unresolved',
    )
    const local = (changes = {}) => ({ ...ideal, site: { ...ideal.site, ...changes } })
    assert.equal(
      dispatch(plan, local({ meterType: null }), terms, trace, self).status,
      'needs-confirmation',
    )
    for (const changes of [
      { totalInverterW: null },
      { importLimitW: null },
      { exportLimitW: null },
    ])
      assert.equal(dispatch(plan, local(changes), uncapped, trace, self).status, 'unresolved')
    const government = normalise(
      detail.parse({
        ...example,
        electricityContract: {
          ...example.electricityContract,
          solarFeedInTariff: [
            { ...example.electricityContract.solarFeedInTariff[0], payerType: 'GOVERNMENT' },
          ],
        },
      }),
    )
    assert.equal(
      dispatch(government, local({ governmentFit: false }), uncapped, trace, self).status,
      'unresolved',
    )
  })

  it('passive solar export respects its own permission and curtails uncredited surplus', () => {
    const ideal = createIdealHome()
    const home = { ...ideal, battery: null, site: { ...ideal.site, exportLimitW: 1000 } }
    const trace = weather(true)
    const r = dispatch(plan, home, uncapped, trace, self)
    assert.equal(r.status, 'modelled')
    assert.equal(r.intervals[10]!.curtailedWh, 3000)
    assert.equal(r.bill.exportCreditAUD, '0.02')
    const disabled = dispatch(plan, home, terms, trace, self)
    assert.equal(disabled.status, 'modelled')
    assert.equal(disabled.intervals[10]!.curtailedWh, 4000)
    assert.equal(disabled.exportedWh, 0)
    const contract = example.electricityContract
    const scheme = contract.solarFeedInTariff[0]!
    const negative = normalise(
      detail.parse({
        ...example,
        electricityContract: {
          ...contract,
          solarFeedInTariff: [
            {
              ...scheme,
              timeVaryingTariffs: scheme.timeVaryingTariffs.map((b) => ({
                ...b,
                rates: [{ measureUnit: 'KWH', unitPrice: '-0.05' }],
              })),
            },
          ],
        },
      }),
    )
    const withheld = dispatch(negative, home, uncapped, trace, self)
    assert.equal(withheld.status, 'modelled')
    assert.equal(withheld.exportedWh, 0)
  })

  it('five-minute power budgets floor to whole AC Wh, with no fractional storage drift', () => {
    const ideal = createIdealHome()
    const trace = { ...blank(), intervalMinutes: 5, loadWh: zeroes(288), solarWh: zeroes(288) }
    trace.solarWh[0] = 600
    trace.loadWh[10] = 416
    const r = dispatch(plan, ideal, terms, trace, self)
    assert.equal(r.status, 'modelled')
    assert.equal(r.intervals[0]!.solarToBattery, 416)
    assert.equal(r.intervals[0]!.curtailedWh, 184)
    assert.equal(r.finalBatteryWh, 0)
  })
})

describe('Contract dates and pricing holds', () => {
  it('a complete short or long Adelaide day still has three free hours', () => {
    const ideal = createIdealHome()
    for (const [start, count, freeIndex] of [
      ['2026-10-03T14:30:00Z', 23, 10],
      ['2026-04-04T13:30:00Z', 25, 12],
    ] as const) {
      const trace = { ...blank(), start, loadWh: zeroes(count), solarWh: zeroes(count) }
      trace.loadWh[count - 1] = 4000
      const r = dispatch(plan, ideal, terms, trace, scheduled(4000))
      assert.equal(r.status, 'modelled')
      assert.equal(r.trace.importWh[freeIndex], 4000)
      assert.equal(r.bill.supplyAUD, '1.1')
    }
  })

  it('malformed traces and ambiguous or expired timelines fail closed', () => {
    const { household } = createLegacyStudy()
    const ideal = createIdealHome()
    for (const changes of [
      { loadWh: [] },
      { solarWh: [1] },
      { start: '2026-04-01' },
      { intervalMinutes: 0 },
      { initialBatteryWh: 4001 },
      { terminalMinimumWh: 4001 },
      { provenance: '' },
      { terminalValueAUDPerKWh: '-1' },
      { terminalValueAUDPerKWh: '0' },
      { solarWh: zeroes().fill(-1) },
      { loadWh: zeroes().fill(1.1) },
    ])
      assert.throws(() => dispatch(plan, ideal, terms, { ...blank(), ...changes }, self))
    assert.throws(() => dispatch(plan, ideal, terms, blank(), scheduled(4001)))
    assert.throws(() => dispatch(plan, household, terms, blank(), self))
    const partial = { ...blank(), loadWh: zeroes(12), solarWh: zeroes(12) }
    assert.equal(dispatch(plan, ideal, terms, partial, self).status, 'unresolved')
    assert.equal(
      dispatch(plan, ideal, terms, { ...partial, intervalMinutes: 120 }, self).status,
      'unresolved',
    )
    const expired = normalise(detail.parse({ ...example, effectiveTo: '2026-07-12T03:00:00Z' }))
    assert.equal(dispatch(expired, ideal, terms, blank(), self).status, 'unresolved')
  })

  it('a missing or misidentified cap also blocks passive solar exports', () => {
    const ideal = createIdealHome()
    for (const dailyWh of [null, 500]) {
      const assumed = { ...uncapped, export: { ...uncapped.export, ratePath: null, dailyWh } }
      const result = dispatch(plan, ideal, assumed, weather(true), self)
      assert.equal(result.status, 'unresolved')
    }
  })

  it('the end energy assumption can reverse a comparison even with identical weather', () => {
    const { household, scenarios } = createLegacyStudy()
    const trace = scenarios[1]!
    const scheduledRun = dispatch(plan, household, uncapped, trace, policies[1]!)
    const saleRun = dispatch(plan, household, uncapped, trace, policies[2]!)
    assert.equal(scheduledRun.status, 'modelled')
    assert.equal(saleRun.status, 'modelled')
    assert.equal(scheduledRun.bill.totalAUD, '3.54')
    assert.equal(saleRun.bill.totalAUD, '2.73')
    assert.equal(scheduledRun.comparisonAUD, '2.48')
    assert.equal(saleRun.comparisonAUD, '2.73')
    assert.ok(scheduledRun.finalBatteryWh > saleRun.finalBatteryWh + 4200)
  })

  it('a P3 hold prevents dispatch even when action permissions are known', () => {
    const ideal = createIdealHome()
    const { electricityContract } = example
    const p = electricityContract.tariffPeriod[0]!
    const tiered = normalise(
      detail.parse({
        ...example,
        electricityContract: {
          ...electricityContract,
          tariffPeriod: [
            {
              ...p,
              timeOfUseRates: p.timeOfUseRates.map((b, i) =>
                i !== 1 ? b : { ...b, rates: [{ ...b.rates[0], volume: 12 }] },
              ),
            },
          ],
        },
      }),
    )
    const r = dispatch(tiered, ideal, uncapped, weather(false), scheduled(4000))
    assert.equal(r.status, 'unresolved')
    assert.ok(
      'blockers' in r && r.blockers.some((b) => b.affects === 'imports' && /tier/.test(b.reason)),
    )
    assert.ok(!('trace' in r))
  })

  it('a malformed demand field holds dispatch without hiding timed export evidence', () => {
    const { household, scenarios } = createLegacyStudy()
    const contract = example.electricityContract
    const suspect = normalise(
      detail.parse({
        ...example,
        electricityContract: {
          ...contract,
          tariffPeriod: [{ ...contract.tariffPeriod[0], demandCharges: { rate: '1' } }],
        },
      }),
    )
    const r = dispatch(suspect, household, uncapped, scenarios[1]!, policies[1]!)
    assert.equal(r.status, 'unresolved')
    assert.ok('blockers' in r && r.blockers.some((b) => b.path.endsWith('/demandCharges')))
    assert.ok(!('bill' in r))
    assert.deepEqual(suspect.interpretation.timedExport, plan.interpretation.timedExport)
    assert.ok(suspect.interpretation.freeImport.length)
  })
})

describe('Solar trace compatibility', () => {
  it('generated solar scenarios stay tied to their source array even on cloudy days', () => {
    const { household, scenarios } = createLegacyStudy()
    for (const solarPeakW of [1, 6000, 10000]) {
      const home = { ...household, site: { ...household.site, solarPeakW } }
      const r = dispatch(plan, home, uncapped, scenarios[1]!, policies[1]!)
      assert.equal(r.status, 'unresolved')
      assert.ok('issues' in r && r.issues.some((s) => /array/i.test(s)))
      assert.equal(r.screen.status, 'shortlisted')
      assert.ok(!('bill' in r) && !('trace' in r))
    }
  })

  it('unattributed solar uses interval duration and flags excess for review without modifying it', () => {
    const ideal = createIdealHome()
    const trace = { ...blank(), intervalMinutes: 5, loadWh: zeroes(288), solarWh: zeroes(288) }
    const home = { ...ideal, battery: null, site: { ...ideal.site, solarPeakW: 1200 } }
    trace.solarWh[10] = 100
    assert.equal(dispatch(plan, home, uncapped, trace, self).status, 'modelled')
    trace.solarWh[10] = 101
    const held = dispatch(plan, home, uncapped, trace, self)
    assert.equal(held.status, 'unresolved')
    assert.ok('issues' in held && held.issues.some((s) => /interval 10/.test(s)))
    assert.equal(trace.solarWh[10], 101)
    const noPV = { ...home, site: { ...home.site, solarPeakW: 0 } }
    assert.throws(() => dispatch(plan, noPV, uncapped, trace, self), /installed PV/)
    assert.equal(dispatch(plan, noPV, uncapped, blank(), self).status, 'modelled')
  })

  it('an explicit AC envelope permits documented output above nameplate before inverter clipping', () => {
    const ideal = createIdealHome()
    const home = { ...ideal, battery: null, site: { ...ideal.site, solarPeakW: 4800 } }
    const trace = {
      ...blank(),
      solarBasis: { arrayPeakW: 4800, maxAvailableACW: 5200 },
    }
    trace.solarWh[10] = 5100
    const r = dispatch(plan, home, uncapped, trace, self)
    assert.equal(r.status, 'modelled')
    assert.equal(r.intervals[10]!.solarToGrid, 5000)
    assert.equal(r.intervals[10]!.curtailedWh, 100)
    trace.solarWh[10] = 5201
    const held = dispatch(plan, home, uncapped, trace, self)
    assert.equal(held.status, 'unresolved')
    assert.ok('issues' in held && held.issues.some((s) => /5200/.test(s)))
    for (const solarBasis of [{ arrayPeakW: 0 }, { arrayPeakW: 4800, maxAvailableACW: -1 }])
      assert.throws(() => dispatch(plan, home, uncapped, { ...trace, solarBasis }, self))
  })
})
