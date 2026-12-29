import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { extract } from './bands.ts'

describe('Evidence for a published price', () => {
  const path = '/electricityContract/tariffPeriod/0/singleRate'
  function single(rate: object) {
    return extract(
      { tariffPeriod: [{ rateBlockUType: 'singleRate', singleRate: { rates: [rate] } }] },
      'import',
    )
  }

  for (const [price, verify] of [
    ['-0.000', false],
    ['0.000000000000000001', true],
    ['-0.000001', true],
    ['0.0000011', false],
  ] as const) {
    it('keeps the original decimal and flags only nonzero near-zero prices at ' + price, () => {
      const result = single({ measureUnit: 'KWH', unitPrice: price })
      assert.equal(result.bands[0]?.rates[0]?.unitPrice, price)
      assert.deepEqual(
        result.issues,
        verify ? [{ path, reason: 'Confirm near-zero price before treating it as free' }] : [],
      )
    })
  }

  it('retains a zero with missing units for review', () => {
    const result = single({ unitPrice: '0' })
    assert.deepEqual(result.bands[0]?.rates, [{ unitPrice: '0' }])
    assert.deepEqual(result.issues, [{ path, reason: 'Confirm missing rate unit' }])
  })

  for (const [label, rate] of [
    ['missing price', { measureUnit: 'KWH' }],
    ['wrong unit', { unitPrice: '0', measureUnit: 'KW' }],
    ['zero volume', { unitPrice: '0', measureUnit: 'KWH', volume: 0 }],
    ['scientific notation', { unitPrice: '1e-12', measureUnit: 'KWH' }],
  ] as const) {
    it('withholds a block with ' + label, () => {
      assert.deepEqual(single(rate), {
        bands: [],
        issues: [{ path, reason: 'Invalid price, unit, volume or window' }],
      })
    })
  }

  it('isolates malformed and unfamiliar export groups without losing a valid sibling', () => {
    const result = extract(
      {
        tariffPeriod: [{ rateBlockUType: 'singleRate' }],
        solarFeedInTariff: [
          { payerType: 1 },
          { tariffUType: 'unknown' },
          {
            tariffUType: 'singleTariff',
            singleTariff: { rates: [{ unitPrice: '0.04', measureUnit: 'KWH' }] },
          },
        ],
      },
      'export',
    )
    const base = '/electricityContract/solarFeedInTariff/'
    assert.deepEqual(result.issues, [
      { path: base + '0', reason: 'Malformed tariff group' },
      { path: base + '1', reason: 'Unsupported tariff type' },
    ])
    assert.deepEqual(
      result.bands.map((b) => b.path),
      [base + '2/singleTariff'],
    )
  })
})

it('distinguishes a missing tariff list from null and rejects malformed weekday windows', () => {
  const contract = { tariffPeriod: [] }
  assert.deepEqual(extract(contract, 'export').issues, [])
  assert.deepEqual(extract({ ...contract, solarFeedInTariff: null }, 'export').issues, [
    { path: '/electricityContract/solarFeedInTariff', reason: 'Malformed tariff list' },
  ])
  const check = (days: string[], startTime = '00:00') =>
    extract(
      {
        tariffPeriod: [
          {
            rateBlockUType: 'timeOfUseRates',
            timeOfUseRates: [
              {
                timeOfUse: [{ days, startTime, endTime: '24:00' }],
                rates: [{ unitPrice: '0', measureUnit: 'KWH' }],
              },
            ],
          },
        ],
      },
      'import',
    )
  assert.equal(check(['MON']).bands.length, 1)
  for (const r of [check(['MON', 'MON']), check(['MONDAY']), check(['MON'], '24:00')]) {
    assert.deepEqual(r.bands, [])
    assert.equal(r.issues[0]?.reason, 'Invalid price, unit, volume or window')
  }
})
