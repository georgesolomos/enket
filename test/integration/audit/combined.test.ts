import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { population } from '../../../audit/discovery/population.ts'
import {
  combinedCounts,
  combinedEvidence,
  type CombinedReview,
} from '../../../audit/sapn/combined.ts'
import { resetEvidence } from '../../../audit/sapn/resets.ts'
import { volumeEvidence } from '../../../audit/sapn/volume.ts'
import { fourFree } from '../../fixtures/offers/flow.ts'
import { at } from '../../fixtures/home.ts'
import { band } from '../../fixtures/tariff.ts'
import { input } from '../../fixtures/catalogue.ts'

function fixture(product: CombinedReview['product'], conflict = false, contract: object = {}) {
  const base = fourFree()
  const agl = product === 'three-for-free'
  const flow = product === '4free' || product === '4free-ev'
  const scope = {
    ...base.selection.scope,
    endpoint: agl ? 'agl' : flow ? 'flow-power' : 'origin',
    planId: conflict ? 'AGL1175228MRE2@EME' : 'EXAMPLE@EME',
    lastUpdated: conflict ? '2026-12-09T04:45:24.881Z' : at,
  }
  const c = base.electricityContract
  const zero = band('0', agl ? '12:00-14:59' : '11:00-14:59')
  const rates = agl
    ? [{ ...zero.rates[0], volume: 24 }, ...band('0.18', '12:00-14:59').rates]
    : zero.rates
  function credit(rate: string, hours: string) {
    const b = band(rate, hours)
    return {
      payerType: 'RETAILER',
      scheme: 'OTHER',
      tariffUType: 'timeVaryingTariffs',
      timeVaryingTariffs: [{ period: 'P1Y', timeVariations: b.timeOfUse, rates: b.rates }],
    }
  }
  const { capture } = input({
    ...base,
    selection: { ...base.selection, scope },
    electricityContract: {
      ...c,
      ...(!flow && {
        variation: 'Variable.',
        incentives: agl ? [{ description: '24 kWh/day 12pm-3pm every day' }] : [],
        tariffPeriod: [
          {
            ...c.tariffPeriod[0],
            timeOfUseRates: [
              { ...zero, period: agl ? 'P1D' : 'P1Y', rates },
              band('0.42', agl ? '00:00-11:59' : '00:00-10:59', '15:00-23:59'),
            ],
          },
        ],
        solarFeedInTariff: agl
          ? [credit('0', '21:00-16:59'), credit('0.15', '17:00-20:59')]
          : [credit('0.11', '18:00-20:59'), credit('0.02', '21:00-17:59')],
      }),
      ...contract,
    },
  })
  const item = population([capture])[0]!
  const review = { ...scope, product, sha256: capture.sha256 }
  const checks = {
    excluded: flow,
    resets: resetEvidence(item, at, flow),
    volume: volumeEvidence(item, at, flow, {
      market: [{ ...scope, sha256: capture.sha256, product: 'battery-charge' }],
    }),
  }
  return { item, review, checks, combined: combinedEvidence(item, at, checks, [review])! }
}

describe('Combined import and export evidence', () => {
  it('the AGL hours hold leaves a separate one-kWh comparison, never a refill', () => {
    const open = fixture('three-for-free').combined
    const held = fixture('three-for-free', true).combined
    assert.equal(held.reason, 'conflicting-hours')
    assert.equal(held.samples, null)
    assert.deepEqual(held.exportOnly, open.exportOnly)
    assert.equal(held.exportOnly?.cases[0]?.comparison.shiftGainAUD, '0.135375')
    assert.ok(open.samples?.solar10.evening)
    assert.equal(open.samples?.solar5.evening, null)
  })

  it('Origin keeps both off-peak hypotheses and never renews the export balance at midnight', () => {
    const { combined: r } = fixture('battery-charge')
    assert.equal(r.exportOnly?.balance, 'billing-period-average-10kWh-per-day')
    // For 500 Wh of peak headroom: .5 × .11 + .4025 × .03 = .067075.
    assert.deepEqual(
      r.exportOnly?.cases.map((c) => [c.remainingWh, c.comparison.shiftGainAUD]),
      [
        [1000, '0.079275'],
        [500, '0.047075'],
        [0, '0.007075'],
        [1000, '0.069275'],
        [500, '0.037075'],
        [0, '-0.002925'],
      ],
    )
    assert.ok(r.samples?.solar5.evening)
    assert.equal(r.samples?.smallerBattery.reason, 'storage-room')
  })

  it('Flow exclusions preserve successive rates separately from any grid charging', () => {
    const rows = [fixture('4free'), fixture('4free-ev')]
    for (const { combined: r, item, review, checks } of rows) {
      assert.equal(r.samples, null)
      assert.equal(r.reason, 'excluded')
      assert.equal(r.exportOnly?.schedule.overlapMinutes, 240)
      assert.deepEqual(
        r.exportOnly?.cases.map((c) => c.comparison.storedCreditAUD),
        ['0.1805', '0.120125', '0.045125'],
      )
      assert.equal(
        combinedEvidence(item, at, { ...checks, excluded: false }, [review])?.reason,
        'import-adjustment',
      )
    }
    assert.deepEqual(
      combinedCounts([
        ...rows,
        fixture('three-for-free'),
        fixture('three-for-free', true),
        fixture('battery-charge'),
      ]),
      {
        records: 5,
        exportComparisons: 5,
        excluded: 2,
        conflictingHours: 1,
        withRefill10kW: 2,
        withRefill5kW: 1,
      },
    )
  })

  it('unreviewed, duplicate and changed records cannot inherit either calculation', () => {
    const { item, review, checks } = fixture('battery-charge')
    const noImportReview = combinedEvidence(item, at, { ...checks, volume: null }, [review])!
    assert.equal(noImportReview.samples, null)
    assert.ok(noImportReview.exportOnly)
    for (const register of [
      [],
      [review, review],
      [{ ...review, sha256: '0'.repeat(64) }],
      [{ ...review, lastUpdated: '2025-01-01T00:00:00Z' }],
    ]) {
      const r = combinedEvidence(item, at, checks, register)!
      assert.equal(r.reason, 'unreviewed')
      assert.equal(r.exportOnly, null)
      assert.equal(r.samples, null)
    }
    assert.equal(
      fixture('battery-charge', false, { timeZone: 'AEST' }).combined.reason,
      'export-schedule',
    )
    assert.equal(fixture('battery-charge', false, { solarFeedInTariff: [] }).combined, null)
    assert.equal(fixture('three-for-free', false, { incentives: [] }).combined.reason, 'wording')
  })
})
