import assert from 'node:assert/strict'
import { it } from 'node:test'
import { adjustedYield, solarRange, solarForHome } from './usage.ts'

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

it('scales generation from kWh/day without losing monthly differences or changing the other season', () => {
  const months = [6, 6, 6, 2, 2, 2, 2, 2, 2, 6, 6, 6]
  const base = { summerSolarPercent: 100, winterSolarPercent: 100 }
  assert.deepEqual(solarRange(months, 10, true), { start: 20, max: 30, average: 20 })
  assert.deepEqual(solarRange(months, 10, false), { start: 60, max: 90, average: 60 })
  assert.equal(solarRange(null, 10, false), null)
  assert.deepEqual(
    solarForHome(months, 10, { ...base, winterSolarKWh: 0 }),
    [6, 6, 6, 0, 0, 0, 0, 0, 0, 6, 6, 6],
  )
  assert.deepEqual(
    solarForHome(months, 10, { ...base, summerSolarKWh: 47.5 }),
    [4.75, 4.75, 4.75, 2, 2, 2, 2, 2, 2, 4.75, 4.75, 4.75],
  )
  const varying = [...months]
  varying[1] = 3
  const range = solarRange(varying, 10, false)!
  assert.equal(range.start, 55.4)
  assert.deepEqual(solarForHome(varying, 10, { ...base, summerSolarKWh: 55.4 }), varying)
  const adjusted = solarForHome(varying, 10, { ...base, summerSolarKWh: 30 })!
  assert.equal(adjusted[0], 3.25)
  assert.equal(adjusted[1], 1.625)
  assert.throws(() => solarForHome(months, 10, { ...base, winterSolarKWh: 30.1 }))
  assert.equal(solarRange(Array(12).fill(20), 10, true)?.max, 240)
  assert.equal(solarForHome(null, 10, { ...base, summerSolarKWh: 0 }), null)
  const zero = months.map(() => 0)
  assert.deepEqual(solarForHome(zero, 10, { ...base, summerSolarKWh: 0 }), zero)
})
