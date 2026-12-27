import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import matrix from '../../../audit/sapn/matrix.json' with { type: 'json' }
import { checkFlat, clockAlternatives, physicalCeilings, pins } from '../../../audit/sapn/pilot.ts'
import { example } from '../../../examples/opportunities.ts'
import { study } from '../../../examples/scenarios.ts'
import { normalise } from '../../../src/offer.ts'
import { detail } from '../../../src/ingest/source.ts'
import { exportReport, importReport } from '../../../src/report/files.ts'
import { compileSchedule } from '../../../src/billing/schedule.ts'
import { day, terms } from '../../../examples/billing.ts'

describe('Pinned SA pilot offers', () => {
  it('four exact regional identities retain evidence without granting a tariff', () => {
    assert.equal(matrix.rows.length, 4)
    assert.equal(matrix.distributor, 'SA Power Networks')
    for (const [id, pin] of Object.entries(pins)) {
      const row = matrix.rows.find((r) => r.id === id)!
      assert.deepEqual([row.endpoint, row.planId, row.lastUpdated, row.sha256], Object.values(pin))
      assert.ok(row.meterTypes.includes('Type 4'))
      assert.equal(row.comparisonStatus, 'needs-confirmation')
      assert.ok(row.holds.includes('total'))
    }
    assert.equal(
      matrix.rows.filter((r) => r.imports.some((b) => b.times && b.rates[0]!.unitPrice === '0.00'))
        .length,
      3,
    )
    assert.equal(matrix.rows.filter((r) => r.exports.some((b) => b.times)).length, 2)
    assert.doesNotMatch(
      JSON.stringify(matrix),
      /"(?:terms|description|electricityContract|statement|displayName|reviewNotes)":/,
    )
  })

  it('the flat component check rejects a changed endpoint, variant, revision or payload before pricing', () => {
    const original = { ...example, ...pins.flat, brand: 'future-x' }
    const raw = Buffer.from(JSON.stringify({ data: original }))
    for (const [change, message] of [
      [{ endpoint: 'other' }, /Wrong source/],
      [{ planId: 'other' }, /Wrong plan/],
      [{ lastUpdated: '2026-12-21T00:00:00Z' }, /Revision changed/],
      [{}, /Capture changed/],
    ] as const)
      assert.throws(() => checkFlat({ ...original, ...change }, raw), message)
  })

  it('the 4 kWh flat check reconciles at eight places and never reports a bill', () => {
    const row = matrix.rows.find((r) => r.id === 'flat')!
    const rate = row.imports[0]!.rates[0]!
    assert.equal(rate.measureUnit, null)
    assert.equal(rate.unitPrice, '0.38100273')
    assert.equal(row.dailySupplyAUD, '1.63682909')
    assert.deepEqual(matrix.flatCheck, {
      supplyAUD: '1.63682909',
      importAUD: '1.52401092',
      subtotalExGST: '3.16084001',
      subtotalWithAssumedGST: '3.48',
      totalAUD: null,
    })
  })

  it('three and four hours tie on headroom but diverge under daytime heating', () => {
    assert.deepEqual([physicalCeilings(180), physicalCeilings(240)], matrix.hardwareOnly)
    const [short, long] = matrix.hardwareOnly
    assert.equal(short!.chargerWh, 12105)
    assert.equal(short!.chargerWh, long!.chargerWh)
    assert.equal(short!.heatingChargerWh, 6900)
    assert.equal(long!.heatingChargerWh, 9200)
    assert.equal(short!.independentExportWh, 9425)
    assert.ok(matrix.hardwareOnly.every((row) => !('creditAUD' in row)))
  })

  it('SolarMax shows the opposite seasonal shifts if AEST overrides local time', () => {
    const [summer, winter] = matrix.solarMaxClocks
    assert.deepEqual(clockAlternatives('2026-12-26', '11:00', '14:00'), summer!.charge)
    assert.deepEqual(clockAlternatives('2027-06-12', '18:00', '21:00'), winter!.peakExport)
    assert.deepEqual(summer!.charge.ifFixedAEST, ['11:30', '14:30'])
    assert.deepEqual(winter!.charge.ifFixedAEST, ['10:30', '13:30'])
    assert.deepEqual(winter!.peakExport.ifFixedAEST, ['17:30', '20:30'])
    assert.deepEqual(summer!.charge.ifSiteLocal, winter!.charge.ifSiteLocal)
  })

  it('OVO has a zero tier with unknown volume and two feed-in entries predating the offer', () => {
    const row = matrix.rows.find((r) => r.id === 'free4')!
    assert.equal(row.expiredFiT.length, 2)
    assert.ok(row.exports.every((b) => b.endDate === '2024-06-30'))
    assert.equal(row.effectiveFrom.slice(0, 10), '2026-10-01')
    assert.deepEqual(row.imports[3]!.rates, [
      { unitPrice: '0.00', measureUnit: 'KWH', volume: null },
    ])
  })

  it('absolute feed-in dates survive private reports and cannot repeat as annual windows', () => {
    for (const [startDate, endDate, expected] of [
      ['2023-07-01', '2024-06-30', '2024-06-30'],
      ['2026-07-01', '2030-06-30', '2030-06-30'],
      ['PRIVATE', '2026-02-30', 'invalid'],
    ] as const) {
      const offer = normalise(
        detail.parse({
          ...example,
          electricityContract: {
            ...example.electricityContract,
            solarFeedInTariff: [
              { ...example.electricityContract.solarFeedInTariff[0], startDate, endDate },
            ],
          },
        }),
      )
      const { reference: _ref, ...set } = study
      const json = exportReport(set, [{ offer }], matrix.at)
      assert.doesNotMatch(json, /PRIVATE/)
      const band = importReport(json).comparison.offers[0]!.evidence.exports.bands[0]!
      assert.equal(band.startDate, startDate === 'PRIVATE' ? 'invalid' : startDate)
      assert.equal(band.endDate, expected)
      const compiled = compileSchedule(offer, day, { ...terms, planId: example.planId })
      assert.ok(compiled.blockers.some((b) => b.affects === 'exports'))
      assert.ok(compiled.segments.every((s) => s.exports === null))
    }
  })
})
