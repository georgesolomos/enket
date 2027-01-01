import assert from 'node:assert/strict'
import { it } from 'node:test'
import { controlledRates } from './controlled.ts'

it('keeps dated circuit prices, absent fees, explicit zeroes, and malformed neighbours distinct', () => {
  const base = { rateBlockUType: 'singleRate', startDate: '2026-01-01', endDate: '2026-12-31' }
  const rows = controlledRates([
    { ...base, singleRate: { rates: [{ unitPrice: '0.2' }] } },
    { ...base, singleRate: { rates: [{ unitPrice: '0.12', measureUnit: 'KW' }] } },
    { ...base, singleRate: { rates: [{ unitPrice: '0.2', volume: 10 }] } },
    { ...base, endDate: '2025-12-31', singleRate: { rates: [{ unitPrice: '0.3' }] } },
    {
      rateBlockUType: 'singleRate',
      singleRate: { dailySupplyCharge: '0', rates: [{ unitPrice: '0.12', measureUnit: 'KWH' }] },
    },
  ])
  assert.deepEqual(rows, [
    {
      index: 0,
      rate: {
        unitPrice: '0.2',
        supplyAUD: null,
        defaultKWh: true,
        from: '2026-01-01',
        through: '2026-12-31',
      },
    },
    { index: 1, rate: null },
    { index: 2, rate: null },
    { index: 3, rate: null },
    {
      index: 4,
      rate: { unitPrice: '0.12', supplyAUD: '0', defaultKWh: false, from: null, through: null },
    },
  ])
  assert.equal(controlledRates([]), null)
})
