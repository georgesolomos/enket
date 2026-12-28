import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { aud, kWh } from './day.ts'
import { eveningSale } from './sales.ts'

describe('eveningSale', () => {
  it('needs no price when nothing is sold', () => {
    assert.deepEqual(eveningSale(0n, null), { sold: 0n, credit: 0n })
  })

  const tiers = {
    firstKWh: 15,
    firstAUDPerKWh: '0.20',
    tailAUDPerKWh: '0.05',
    dailyOrder: 'volume-first',
  } as const

  for (const [wh, expected] of [
    [14999n, '2.9998'],
    [15000n, '3'],
    [15001n, '3.00005'],
  ] as const) {
    it(`credits ${wh} Wh at 20¢ for the first 15 kWh and 5¢ only on the excess`, () => {
      const offered = (wh * kWh) / 1000n

      const sale = eveningSale(offered, tiers)

      assert.ok('credit' in sale)
      assert.equal(sale.sold, offered)
      assert.equal(aud(sale.credit), expected)
    })
  }
})

describe('Stored sale after forgoing a direct export', () => {
  const tiers = {
    firstKWh: 15,
    firstAUDPerKWh: '0.40',
    tailAUDPerKWh: '0.10',
    dailyOrder: 'volume-first',
  } as const

  for (const [outside, sold] of [
    ['0.360999999999999999', kWh],
    ['0.361', 0n],
    ['0.361000000000000001', 0n],
  ] as const) {
    it(`compares 40c after losses with $${outside} for a direct kWh`, () => {
      const sale = eveningSale(kWh, tiers, outside)
      assert.ok('sold' in sale)
      assert.equal(sale.sold, sold)
    })
  }

  it('requires an order and a first price before committing energy', () => {
    assert.deepEqual(eveningSale(kWh, { ...tiers, dailyOrder: null }), { hold: 'evening-tiers' })
    assert.deepEqual(eveningSale(kWh, { ...tiers, firstAUDPerKWh: null }), { hold: 'first-price' })
    assert.deepEqual(eveningSale(kWh, { ...tiers, firstAUDPerKWh: '0' }), { sold: 0n, credit: 0n })
  })

  it('scales the tier with energy when pricing fractional offers', () => {
    // Three equal shares of a 48 kWh quantity. 15 at 40c and 1 at 10c per share.
    const sale = eveningSale(48n * kWh, tiers, '0', 3n)
    assert.ok('credit' in sale)
    assert.equal(aud(sale.credit, 3), '6.1')
  })

  it('needs a tail price only above the block and stops at the block for an explicit zero', () => {
    const missing = { ...tiers, tailAUDPerKWh: null }
    const full = eveningSale(15n * kWh, missing)
    assert.ok('sold' in full)
    assert.equal(full.sold, 15n * kWh)
    assert.equal(aud(full.credit), '6')
    assert.deepEqual(eveningSale(16n * kWh, missing), { hold: 'tail-price' })
    assert.deepEqual(eveningSale(16n * kWh, { ...tiers, tailAUDPerKWh: '0' }), full)
  })
})
