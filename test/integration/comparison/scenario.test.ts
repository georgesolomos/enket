import { createLegacyStudy } from '../../fixtures/legacy-study.ts'
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { flat, uncapped } from '../../../examples/dispatch.ts'
import { tiered } from '../../../examples/comparison.ts'
import { example, plan } from '../../../examples/opportunities.ts'
import { detail } from '../../../src/ingest/source.ts'
import { normalise, type NormalisedOffer } from '../../../src/offer.ts'
import { compareScenario } from '../../../src/comparison/compare.ts'

function candidate(offer: NormalisedOffer) {
  const { brand, planId, lastUpdated } = offer.detail
  return {
    offer,
    terms: { ...uncapped, billing: { ...uncapped.billing, brand, planId, lastUpdated } },
  }
}
function variant(changes: Record<string, unknown>, contract: Record<string, unknown> = {}) {
  return normalise(
    detail.parse({
      ...example,
      ...changes,
      electricityContract: { ...example.electricityContract, ...contract },
    }),
  )
}

describe('Published evidence and screening', () => {
  it('a held tier preserves the published offer and independent export opportunity alongside a bill', () => {
    const { input } = createLegacyStudy()
    const { rows } = compareScenario(input, [candidate(tiered), candidate(flat)])
    const held = rows[0]!
    assert.equal(held.screen.status, 'shortlisted')
    assert.equal(held.evidence.clock, 'LOCAL')
    const free = held.evidence.freeImport[0]!
    assert.equal(free.period, 'P1D')
    assert.equal(free.volume, 12)
    assert.equal(free.windows[0]!.startTime, '11:00')
    assert.equal(free.windows[0]!.endTime, '14:00')
    assert.equal(held.evidence.exports.bands[1]!.rates[0]!.unitPrice, '0.28')
    assert.equal(held.evidence.exports.bands[1]!.windows?.[0]!.startTime, '17:00')
    assert.ok(
      held.evidence.holds.some((h) => h.code === 'tier' && free.path.startsWith(h.path + '/')),
    )
    assert.equal(held.day?.charge.status, 'needs-confirmation')
    assert.equal(held.day?.export.status, 'bounded')
    assert.equal(held.result.status, 'unresolved')
    assert.ok(!('bill' in held.result))
    const other = rows[1]!.result
    assert.equal(other.status, 'modelled')
    assert.equal(other.bill.totalAUD, '4.65')
  })

  it('pending checks, owner veto and unknown requirements keep independent evidence without a bill', () => {
    const { household, input } = createLegacyStudy()
    const conditional = variant(
      { planId: 'conditional', displayName: 'PRIVATE' },
      {
        terms: 'PRIVATE free electricity',
        eligibility: [{ type: 'PRIVATE', information: 'PRIVATE', description: 'PRIVATE' }],
        incentives: [
          { description: 'PRIVATE peak event' },
          {
            eligibility:
              '10 cents/kWh applies to the first 15 kWh of exports between 6pm-9pm (Local Time) everyday, and is inclusive of any other Feed-in tariff as applicable in Energy Plan.',
          },
        ],
        solarFeedInTariff: [
          {
            ...example.electricityContract.solarFeedInTariff[0],
            timeVaryingTariffs:
              example.electricityContract.solarFeedInTariff[0]!.timeVaryingTariffs.map((band) => ({
                ...band,
                period: 'PRIVATE reset wording',
              })),
            description: 'PRIVATE',
            scheme: 'PRIVATE',
          },
        ],
      },
    )
    const control = candidate(variant({ planId: 'controlled' }))
    const mandatory = {
      ...control,
      terms: {
        ...control.terms,
        requirements: { ...control.terms.requirements, retailerControl: 'required' as const },
      },
    }
    const comparison = compareScenario(input, [candidate(conditional), mandatory, { offer: flat }])
    assert.doesNotMatch(JSON.stringify(comparison), /PRIVATE|statement|electricityContract":/)
    const pending = comparison.rows[0]!
    assert.equal(pending.screen.plan.status, 'needs-confirmation')
    assert.ok(
      pending.screen.plan.reasons.some(
        (r) => r.code === 'retailer-condition' && r.path.endsWith('/eligibility/0'),
      ),
    )
    assert.equal(pending.screen.benefits[1]!.status, 'needs-confirmation')
    assert.equal(pending.evidence.unverifiedTerms[0]!.kind, 'inclusive-export')
    assert.equal(pending.evidence.freeImport.length, 1)
    assert.equal(pending.evidence.exports.bands[0]?.period, 'unrecognised')
    assert.ok(pending.screen.effort.some((f) => f.kind === 'events'))
    const declined = comparison.rows[1]!
    assert.equal(declined.screen.plan.status, 'eligible')
    assert.equal(declined.screen.status, 'excluded')
    assert.deepEqual(declined.screen.vetoes, ['Owner declines retailer control'])
    assert.equal(declined.evidence.timedExport.length, 3)
    const unknown = comparison.rows[2]!
    assert.equal(unknown.screen.status, 'needs-confirmation')
    assert.equal(unknown.screen.questions.length, 2)
    assert.equal(unknown.assumptions, null)
    for (const row of comparison.rows) {
      assert.equal(row.result.status, row.screen.status)
      assert.equal(row.day, null)
      assert.ok(!('bill' in row.result))
    }
    const profile = {
      ...household,
      operatingPreferences: { ...household.operatingPreferences, retailerControl: 'allow' },
    }
    const allowed = compareScenario({ ...input, profile }, [mandatory]).rows[0]!
    assert.equal(allowed.screen.status, 'shortlisted')
    assert.ok(allowed.screen.dispatchHold)
    assert.equal(allowed.result.status, 'unresolved')
    assert.equal(allowed.day?.charge.status, 'physical-only')
    assert.equal(allowed.day?.export.status, 'physical-only')
    assert.equal(allowed.day.export.physicalCeiling.wh, 8925)
    assert.ok(!('grossCreditAUD' in allowed.day.export))
  })

  it('adjusted or wholesale prices stay separate and never hide the opposite published direction', () => {
    const { input } = createLegacyStudy()
    const adjusted = variant(
      { planId: 'adjusted' },
      {
        variation: 'Monthly PEA. Free electricity up to 8 kWh/hour.',
      },
    )
    const indexed = variant({ planId: 'indexed', displayName: 'Wholesale Export' })
    const rows = compareScenario(input, [candidate(adjusted), candidate(indexed)]).rows
    const a = rows[0]!
    assert.equal(a.evidence.category, 'adjusted')
    assert.equal(a.evidence.imports.bands.length, 0)
    assert.equal(a.evidence.freeImport[0]!.status, 'verify')
    assert.equal(a.evidence.unverifiedTerms[0]!.kind, 'hourly-cap')
    assert.equal(a.evidence.exports.bands[1]!.rates[0]!.unitPrice, '0.28')
    assert.equal(a.screen.status, 'excluded')
    assert.ok(a.screen.effort.some((f) => f.kind === 'market' && f.fit === 'conflict'))
    const b = rows[1]!
    assert.equal(b.evidence.category, 'wholesale')
    assert.equal(b.evidence.exports.bands.length, 0)
    assert.equal(b.evidence.imports.bands[1]!.rates[0]!.unitPrice, '0')
    assert.equal(b.day?.charge.status, 'bounded')
    assert.equal(b.result.status, 'unresolved')
  })
})

describe('Decision and contract dates', () => {
  it('decision time, solar source and contract validity are distinct, with one date for all offers', () => {
    const { input } = createLegacyStudy()
    const at = '2026-09-01T00:00:00Z'
    const later = variant({ lastUpdated: '2026-08-31T00:00:00Z', effectiveFrom: at })
    const shared = [candidate(later), candidate(flat)]
    const old = compareScenario({ ...input, at }, shared)
    const first = old.rows[0]!
    assert.equal(first.screen.status, 'shortlisted')
    assert.equal(first.result.status, 'unresolved')
    assert.ok(first.result.blockers.some((b) => b.code === 'revision-start'))
    assert.equal(first.day, null)
    assert.equal(old.rows[1]!.result.status, 'modelled')

    const scenario = {
      ...input.scenario,
      start: '2027-07-10T14:30:00Z',
      solarBasis: { arrayPeakW: 8000, sourceStart: input.scenario.start },
    }
    const future = compareScenario({ ...input, at, scenario }, shared)
    assert.equal(future.at, at)
    assert.equal(future.solarBasis?.sourceStart, old.range.start)
    assert.equal(future.range.start, scenario.start)
    assert.equal(future.range.end, '2027-07-12T14:30:00.000Z')
    assert.deepEqual(
      future.rows.map((r) => r.result.status),
      ['modelled', 'modelled'],
    )
    assert.equal(future.rows[0]!.day?.date, '2027-07-11')
    const early = compareScenario({ ...input, scenario }, shared).rows[0]!
    assert.equal(early.result.status, 'excluded')
    assert.ok(
      early.screen.plan.reasons.some((r) => r.code === 'availability' && r.status === 'ineligible'),
    )
    assert.equal(early.day, null)
  })

  it('end of revision limits elapsed coverage even when the first day is complete', () => {
    const { input } = createLegacyStudy()
    const ends = candidate(variant({ effectiveTo: '2026-07-12T14:30:00Z' }))
    const row = compareScenario(input, [ends]).rows[0]!
    assert.equal(row.day?.charge.status, 'bounded')
    assert.equal(row.result.status, 'unresolved')
    assert.ok(row.result.blockers.some((b) => b.code === 'revision-end'))
    const expired = compareScenario({ ...input, at: '2026-07-12T14:30:00Z' }, [ends]).rows[0]!
    assert.equal(expired.screen.status, 'excluded')
    assert.equal(expired.day, null)
  })

  it('stale scenario permissions cannot transfer to a new revision or veto a plan', () => {
    const { input } = createLegacyStudy()
    const offer = variant({ lastUpdated: '2026-04-01T00:00:00Z' })
    const stale = {
      ...uncapped,
      requirements: { ...uncapped.requirements, retailerControl: 'required' as const },
    }
    const { rows } = compareScenario(input, [{ offer, terms: stale }, candidate(flat)])
    const row = rows[0]!
    assert.deepEqual(row.result, { status: 'needs-confirmation', code: 'revision-mismatch' })
    assert.deepEqual(row.screen.vetoes, [])
    assert.equal(row.assumptions, null)
    assert.equal(row.evidence.freeImport.length, 1)
    assert.equal(rows[1]!.result.status, 'modelled')
  })

  it('Adelaide LOCAL and fixed AEST keep the same instants even with different midnights', () => {
    const { input, scenarios } = createLegacyStudy()
    const fixed = variant({ planId: 'fixed-clock' }, { timeZone: 'AEST' })
    for (const scenario of scenarios.slice(0, 2)) {
      const { rows, range } = compareScenario({ ...input, scenario }, [
        candidate(fixed),
        candidate(flat),
      ])
      assert.equal(range.start, scenario.start)
      const a = rows[0]!
      assert.equal(a.evidence.clock, 'AEST')
      assert.equal(a.evidence.freeImport.length, 1)
      assert.equal(a.day, null)
      assert.equal(a.result.status, 'unresolved')
      assert.ok(a.result.blockers.some((b) => b.code === 'partial-contract-day'))
      assert.ok(!('bill' in a.result))
      assert.equal(rows[1]!.result.status, 'modelled')
    }
  })

  for (const [start, hours] of [
    ['2026-04-04T13:30:00Z', 25],
    ['2026-10-03T14:30:00Z', 23],
  ] as const) {
    it(`models a complete ${hours}-hour Adelaide day across the clock change`, () => {
      const { input } = createLegacyStudy()
      const series = Array<number>(hours).fill(0)
      const scenario = { ...input.scenario, start, loadWh: series, solarWh: series }
      const { rows, range } = compareScenario({ ...input, scenario, at: '2026-01-01T00:00:00Z' }, [
        candidate(variant({})),
      ])
      assert.deepEqual(rows[0]!.day?.range, range)
      assert.equal(rows[0]!.day?.charge.minutes, 180)
      assert.equal(rows[0]!.result.status, 'modelled')
    })
  }
})

describe('Unpriced and conditional outcomes', () => {
  it('diagnostic flows and infeasible runs have distinct outcomes and never a cost', () => {
    const { input } = createLegacyStudy()
    const offer = variant({})
    const capped = { ...uncapped, charge: { ...uncapped.charge, dailyWh: 12000 } }
    const diagnostic = compareScenario(input, [{ offer, terms: capped }]).rows[0]!.result
    assert.equal(diagnostic.status, 'unpriced')
    assert.ok(diagnostic.importedWh > 0)
    const scenario = { ...input.scenario, terminalMinimumWh: 13500 }
    const terminal = compareScenario({ ...input, scenario }, [candidate(flat)]).rows[0]!.result
    assert.equal(terminal.status, 'infeasible')
    assert.ok('finalBatteryWh' in terminal && terminal.finalBatteryWh < scenario.terminalMinimumWh)
    const trace = { ...scenario, loadWh: [7000, ...scenario.loadWh.slice(1)] }
    const overload = compareScenario({ ...input, scenario: trace }, [candidate(flat)]).rows[0]!
      .result
    assert.equal(overload.status, 'infeasible')
    assert.ok('shortfallWh' in overload && overload.shortfallWh === 1000)
    for (const r of [terminal, diagnostic, overload]) assert.ok(!('bill' in r))
  })

  it('missing units and near-zero rates remain distinguishable on a pending offer', () => {
    const { input } = createLegacyStudy()
    const p = example.electricityContract.tariffPeriod[0]!
    const offer = variant(
      {},
      {
        eligibility: [{ type: 'EXISTING_SMART_METER' }],
        tariffPeriod: [
          {
            ...p,
            timeOfUseRates: p.timeOfUseRates.map((b, i) =>
              i !== 1
                ? b
                : {
                    ...b,
                    period: 'day',
                    rates: [
                      { unitPrice: '0.00000000' },
                      { unitPrice: '0.00000001', measureUnit: 'KWH' },
                    ],
                  },
            ),
          },
        ],
      },
    )
    const { evidence, screen } = compareScenario(input, [candidate(offer)]).rows[0]!
    assert.ok(
      screen.plan.reasons.some(
        (r) => r.code === 'smart-meter' && r.status === 'needs-confirmation',
      ),
    )
    assert.equal(evidence.freeImport.length, 1)
    const free = evidence.freeImport[0]!
    assert.equal(free.status, 'verify')
    assert.equal(free.measureUnit, null)
    assert.equal(free.unitPrice, '0.00000000')
    assert.equal(free.period, 'day')
    assert.equal(evidence.imports.bands[1]!.rates[1]!.unitPrice, '0.00000001')
    assert.ok(evidence.holds.some((b) => b.reason.includes('near-zero')))
  })

  it('a decision instant is required even when no day estimates are requested', () => {
    const { input } = createLegacyStudy()
    const { at, profile, scenario, policy } = input
    const row = compareScenario({ at, profile, scenario, policy }, [candidate(flat)]).rows[0]!
    assert.equal(row.day, null)
    assert.equal(row.result.status, 'modelled')
    assert.throws(() => compareScenario({ ...input, at: '2026-07-01' }, [candidate(flat)]))
  })
})

describe('Winter policy reversal', () => {
  const charge = { targetWh: 12000, maxAUDPerKWh: '0' }
  for (const [value, expected, outcome] of [
    ['0.19', ['2.74', '2.73'], '19¢ per stored kWh favours selling'],
    ['0.20', ['2.70', '2.73'], '20¢ per stored kWh favours keeping the charge'],
    [undefined, [null, null], 'without a storage value only the bills can be compared'],
  ] as const) {
    it(outcome, () => {
      const { input } = createLegacyStudy()
      const scenario = { ...input.scenario, terminalValueAUDPerKWh: value }
      const policies = [
        { kind: 'scheduled', charge },
        { kind: 'selective-export', charge, keepWh: 6000 },
      ] as const

      const results = policies.map(
        (policy) =>
          compareScenario({ ...input, scenario, policy }, [candidate(plan)]).rows[0]!.result,
      )

      assert.deepEqual(
        results.map((r) => ('bill' in r ? r.bill.totalAUD : null)),
        ['3.54', '2.73'],
      )
      assert.deepEqual(
        results.map((r) => ('comparisonAUD' in r ? r.comparisonAUD : null)),
        expected,
      )
      if (value === undefined) assert.ok(results.every((r) => r.status === 'unpriced'))
    })
  }
})

it('reports whole Wh at 20:00 without rounding up a fractional charge', () => {
  const { input, household } = createLegacyStudy()
  Object.assign(household.battery, {
    usableWh: 32000,
    chargeEfficiency: 0.999999999999,
    dischargeEfficiency: 1,
  })
  const trace = input.scenario
  trace.initialBatteryWh = 16384
  trace.loadWh = Array<number>(24).fill(0)
  trace.solarWh = Array<number>(24).fill(0)
  trace.solarWh[18] = 1
  const run = () =>
    compareScenario({ ...input, profile: household, policy: { kind: 'self-consumption' } }, [
      candidate(flat),
    ]).rows[0]!.result
  const result = run()
  assert.equal(result.status, 'modelled')
  assert.equal(result.evening?.samples[0]?.aboveReserveWh, 14384)
  assert.equal(result.importedWh + result.exportedWh, 0)
  assert.equal(result.terminalAdjustmentAUD, '-0.00025')
  trace.terminalMinimumWh = 16385
  assert.equal(run().status, 'infeasible')
})
