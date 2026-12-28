import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { displayAUD, priceUnits } from './money.ts'

describe('Published prices and final bill rounding', () => {
  it('keeps the smallest supported price distinct from zero and refuses excess precision', () => {
    assert.equal(priceUnits('0.0000'), 0n)
    assert.equal(priceUnits('0.000000000000000001'), 1n)
    assert.equal(priceUnits('0.0000000000000000001'), null)
    assert.equal(priceUnits('2.01'), 2_010_000_000_000_000_000n)
  })

  for (const [units, expected] of [
    [10049n, '1.00'],
    [10050n, '1.01'],
    [-10050n, '-1.01'],
    [-49n, '0.00'],
    [99950n, '10.00'],
  ] as const) {
    it(`rounds ${units} ten-thousandths to ${expected} AUD`, () => {
      assert.equal(displayAUD(units, 10000n, 2), expected)
    })
  }

  it('keeps significant whole-number zeroes and rounds repeating daily averages only once', () => {
    assert.equal(displayAUD(300n, 3n, 12), '100')
    assert.equal(displayAUD(-2n, 3n, 12), '-0.666666666667')
    assert.equal(displayAUD(-1n, 3_000_000_000_000n, 12), '0')
  })
})
