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
