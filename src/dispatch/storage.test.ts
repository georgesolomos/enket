import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { storage } from './storage.ts'

describe('Battery state across whole Wh meter intervals', () => {
  const battery = {
    usableWh: 32000,
    reserveWh: 2000,
    chargeEfficiency: 0.95,
    dischargeEfficiency: 0.95,
    maxChargeW: 5000,
    maxDischargeW: 5000,
    gridChargingEnabled: false,
    exportEnabled: false,
  }

  it('carries fractional stored energy forward and protects the reserve even with a lower target', () => {
    const store = storage(battery, 2000)
    assert.equal(store.step(1, 0), 2000.95)
    assert.equal(store.available(), 0)
    assert.equal(store.step(999, 0), 2950)
    assert.equal(store.available(0), 902)
    assert.equal(store.available(2850), 95)
    store.step(0, 902)
    assert.equal(store.available(), 0)
    assert.equal(store.finish(2001).meetsMinimum, false)
    assert.equal(store.finish(2000).meetsMinimum, true)
  })

  it('rounds available AC input down at the target without losing a full Wh', () => {
    const store = storage(battery, 31050)
    assert.equal(store.room(31049), 0)
    assert.equal(store.room(31999), 998)
    assert.equal(store.room(), 1000)
    assert.equal(store.step(1000, 0), 32000)
    assert.equal(store.room(), 0)
  })

  it('carries a nearly whole Wh without granting the terminal target', () => {
    const store = storage(
      { ...battery, chargeEfficiency: 0.999999999999, dischargeEfficiency: 1 },
      16384,
    )
    assert.ok(store.step(1, 0) < 16385)
    assert.equal(store.wholeWh(), 16384)
    assert.equal(store.finish(16385).meetsMinimum, false)
    assert.equal(store.available(), 14384)
    store.step(1, 0)
    assert.equal(store.wholeWh(), 16385)
  })
  it('bounds subnormal efficiency at the largest safe meter input', () => {
    const store = storage({ ...battery, chargeEfficiency: Number.MIN_VALUE }, 2000)
    assert.equal(store.room(), Number.MAX_SAFE_INTEGER)
    store.step(store.room(), 0)
    assert.equal(store.finish(2001).meetsMinimum, false)
  })
  for (const [reason, initial, input, output] of [
    ['negative input', 4000, -1, 0],
    ['negative discharge', 4000, 0, -1],
    ['fractional', 4000, 0.5, 0],
    ['unsafe', 4000, 0, 2 ** 53],
    ['below reserve', 2000, 0, 1],
    ['above capacity', 32000, 1, 0],
    ['simultaneous charge and discharge', 4000, 100, 100],
  ] as const) {
    it('rejects an interval with energy ' + reason, () => {
      const store = storage(battery, initial)
      assert.throws(() => store.step(input, output), /Battery state invariant/)
      assert.equal(store.finish(initial).delta, 0n)
    })
  }
})
