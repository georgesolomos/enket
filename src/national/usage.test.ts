import assert from 'node:assert/strict'
import { it } from 'node:test'
import { adjustedYield } from './usage.ts'

it('retains monthly variation, rounds half up and caps yield at 24 kWh/kW/day', () => {
  const months = [16, 16.01, 10, 1.01, 1.99, 0.01, 0, 0.02, 2, 3, 4, 5]
  const scale = { summerSolarPercent: 150, winterSolarPercent: 50 }
  assert.deepEqual(
    adjustedYield(months, scale),
    [24, 24, 15, 0.51, 1, 0.01, 0, 0.01, 1, 4.5, 6, 7.5],
  )
  assert.equal(months[1], 16.01)
  assert.equal(adjustedYield(null, { summerSolarPercent: 0, winterSolarPercent: 0 }), null)
})
