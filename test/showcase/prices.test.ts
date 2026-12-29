import { it } from 'node:test'
import assert from 'node:assert/strict'
import { cents, describePrice, priceStyle, type PriceBand } from '../../site/ui/prices.ts'

const buy: PriceBand = { track: 'buy', from: '11:00', until: '15:00', priceAUDPerKWh: '0' }
it('assigns price colours before rounding, separating missing prices from known zero', () => {
  assert.deepEqual(
    [null, '0', '0.001', '0.2499', '0.25', '0.4999', '0.50'].map((priceAUDPerKWh) =>
      priceStyle({ ...buy, priceAUDPerKWh }),
    ),
    ['missing', 'free', 'low', 'low', 'ordinary', 'ordinary', 'peak'],
  )
  assert.deepEqual(
    [null, '0', '0.001', '0.2959'].map((price) => cents(price, true)),
    ['?', '0¢', '<1¢', '30¢'],
  )
  assert.equal(cents('0.2959'), '29.59¢')
})
it('reserves gold for a priced export boost and keeps the tier limit and tail', () => {
  const sale: PriceBand = {
    track: 'sell',
    from: '18:00',
    until: '21:00',
    priceAUDPerKWh: '0.26',
    boost: true,
    tier: { shared: false, firstKWh: 15, excessAUDPerKWh: '0.04' },
  }
  assert.equal(priceStyle(sale), 'boost')
  assert.equal(priceStyle({ ...sale, priceAUDPerKWh: null }), 'missing')
  assert.equal(priceStyle({ ...sale, boost: false, priceAUDPerKWh: '0' }), 'ordinary')
  assert.equal(describePrice(sale), '18:00–21:00 · 26¢/kWh for the first 15 kWh, then 4¢/kWh')
  assert.equal(
    describePrice({ ...buy, tier: { firstKWh: 24, shared: true, excessAUDPerKWh: null } }),
    '11:00–15:00 · 0¢/kWh for the first 24 kWh shared daily, excess price unknown',
  )
})
