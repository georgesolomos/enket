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

  for (const [reason, initial, input, output] of [
    ['below reserve', 2000, 0, 1],
    ['above capacity', 32000, 1, 0],
    ['simultaneous charge and discharge', 4000, 100, 100],
  ] as const) {
    it('rejects an interval with energy ' + reason, () => {
      assert.throws(() => storage(battery, initial).step(input, output), /Battery state invariant/)
    })
  }
})
