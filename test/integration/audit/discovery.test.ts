import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { family, select } from '../../../audit/discovery/selection.ts'
import { inspect } from '../../../audit/discovery/features.ts'
import { contract } from '../../fixtures/audit.ts'

const plan = (planId: string, displayName: string, distributor: string) => ({
  endpoint: 'example',
  brand: 'example',
  type: 'MARKET',
  planId,
  displayName,
  geography: { distributors: [distributor] },
})

describe('Discovery selection', () => {
  it('family grouping preserves brand, product version qualifiers and offer type', () => {
    const a = plan('a', 'Battery Saver - Single Rate', 'A')
    const b = plan('b', 'Battery Saver - Time of Use + CL', 'B')
    assert.equal(family(a), family(b))
    for (const changed of [
      { brand: 'other' },
      { type: 'STANDING' },
      { displayName: 'Battery Saver Plus' },
    ]) {
      assert.notEqual(family(a), family({ ...b, ...changed }))
    }
  })

  it('sample selection is repeatable, pairs networks and defers wholesale candidates', () => {
    const rows = [
      plan('1', 'Summer', 'A'),
      plan('2', 'Summer', 'A'),
      plan('3', 'Summer', 'B'),
      plan('4', 'Wholesale market', 'C'),
      { ...plan('5', 'Solar', 'D'), endpoint: 'amber' },
    ]
    const chosen = select(rows)
    assert.deepEqual(select(rows.toReversed()), chosen)
    assert.equal(chosen.length, 2)
    assert.deepEqual(new Set(chosen.map((p) => p.geography.distributors[0])), new Set(['A', 'B']))
  })
})

describe('Discovery features', () => {
  it('timed import and export evidence is independent of incentive labels', () => {
    const c = contract('free-window')
    const { features } = inspect(c)
    assert.ok(features.zeroImportWindow && features.zeroTierWithVolume)
    assert.ok(features.differingTimedExportPrices)
    assert.equal(features.freeText, false)
    assert.equal(
      inspect({ tariffPeriod: [{ timeOfUseRates: [{ rates: [{ unitPrice: '0' }] }] }] }).features
        .zeroImportWindow,
      false,
    )
  })

  it('text-only leads do not establish a rate or compulsory control', () => {
    const { features } = inspect({
      incentives: [{ description: 'VPP Super Export Credit. Three hours free.' }],
    })
    assert.ok(features.premiumText && features.freeText && features.vppText)
    assert.equal(features.timedExport, false)
    assert.equal(features.zeroImportWindow, false)
  })

  it('flat and demand shapes stay distinct despite identical pricing model', () => {
    const shape = (name: string) => inspect(contract(name)).shape
    assert.notEqual(shape('demand'), shape('flat'))
  })

  it('a near-zero price and an incentive claim are separate evidence', () => {
    const band = {
      timeOfUse: [{ days: ['MON'], startTime: '12:00', endTime: '14:59' }],
      rates: [{ unitPrice: '0.00000001' }],
    }
    const { features } = inspect({
      tariffPeriod: [{ timeOfUseRates: [band] }],
      incentives: [{ eligibility: '$0.00 for the first 50 kWh' }],
    })
    assert.ok(features.nearZeroImport && features.subMicroImport && features.freeText)
    assert.equal(features.zeroImportWindow, false)
    assert.equal(inspect({ terms: '10c/kWh for the first 8 kWh' }).features.freeText, false)
  })
})
