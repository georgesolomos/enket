import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { assertNear } from './assertions.ts'

describe('assertNear', () => {
  for (const missing of [null, undefined, '', '  ', '0x0']) {
    it(`rejects ${JSON.stringify(missing)} when the expected charge is zero`, () => {
      assert.throws(() => assertNear(missing, 0), assert.AssertionError)
    })
  }

  it('rejects non-finite and underflowing decimal conversions', () => {
    assert.throws(() => assertNear('9'.repeat(400), 0), /finite amount/)
    assert.throws(() => assertNear('0.' + '0'.repeat(400) + '1', 0), /too small/)
    assert.throws(() => assertNear('0', NaN), /finite reference/)
  })

  it('keeps tiny non-zero amounts distinct from zero in both directions', () => {
    assert.throws(() => assertNear('0.000000000001', 0), assert.AssertionError)
    assert.throws(() => assertNear('0', 1e-12), assert.AssertionError)
  })

  it('allows decimal rounding while reporting a discrepancy at the tolerance boundary', () => {
    assertNear('0.333333333333', 1 / 3)
    assert.throws(() => assertNear('0.0000000002', 1e-10), /within 1e-10/)
  })
})
