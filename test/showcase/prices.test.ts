import { it } from 'node:test'
import assert from 'node:assert/strict'
import {
  inclusive,
  inclusiveBands,
  cents,
  describePrice,
  exportLabel,
  priceStyle,
  type PriceBand,
} from '../../site/ui/prices.ts'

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
it('rounds rates in cents without losing a small positive credit or rounding twice', () => {
  assert.deepEqual(
    [
      null,
      '0',
      '0.000001',
      '0.00001',
      '0.00009999',
      '0.0001',
      '0.001',
      '0.366629',
      '0.29005',
      '0.290049999999999999',
    ].map((price) => cents(price)),
    ['?', '0¢', '<0.01¢', '<0.01¢', '<0.01¢', '0.01¢', '0.1¢', '36.66¢', '29.01¢', '29¢'],
  )
  assert.equal(cents('0.000001', true), '<1¢')
  assert.equal(
    describePrice({
      ...buy,
      track: 'sell',
      priceAUDPerKWh: '0.000001',
      tier: { firstKWh: 10, excessAUDPerKWh: '0.000123', shared: false },
    }),
    '11:00–15:00 · <0.01¢/kWh for the first 10 kWh, then 0.01¢/kWh',
  )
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

it('includes GST before choosing a colour, rounding, or describing a shared allowance', () => {
  const gst = 'add-10-percent'
  assert.equal(inclusive(null, gst), null)
  assert.equal(inclusive('0.00', gst), '0')
  assert.equal(inclusive('0.000000000000000001', gst), '0.0000000000000000011')
  assert.equal(inclusive('1', gst), '1.1')
  const tier = { firstKWh: 24, shared: true, excessAUDPerKWh: '0.2959' }
  const bands: PriceBand[] = [
    { ...buy, tier },
    { ...buy, priceAUDPerKWh: '0.46' },
    { ...buy, track: 'sell', priceAUDPerKWh: '0.15', tier },
  ]
  const taxed = inclusiveBands(bands, gst)
  assert.equal(
    describePrice(taxed[0]!),
    '11:00–15:00 · 0¢/kWh for the first 24 kWh shared daily, then 32.55¢/kWh',
  )
  assert.equal(priceStyle(taxed[1]!), 'peak')
  assert.equal(cents(taxed[1]!.priceAUDPerKWh, true), '51¢')
  assert.deepEqual(taxed[2], bands[2])
  assert.equal(tier.excessAUDPerKWh, '0.2959')
  assert.deepEqual(inclusiveBands(bands, 'included'), bands)
})

it('keeps the export limit and distinguishes a missing tail from zero', () => {
  const tier = { shared: true, firstKWh: 8, excessAUDPerKWh: '0.01' }
  const sell = { ...buy, track: 'sell' as const, priceAUDPerKWh: '0.10', tier }
  assert.deepEqual(exportLabel(sell), { exact: '10¢ → 1¢', compact: '10→1', limit: '8 kWh' })
  for (const [excessAUDPerKWh, compact] of [
    [null, '10→?'],
    ['0', '10→0'],
    ['0.002', '10→<1'],
  ] as const)
    assert.equal(exportLabel({ ...sell, tier: { ...tier, excessAUDPerKWh } })?.compact, compact)
  assert.equal(exportLabel({ ...sell, tier: { ...tier, firstKWh: null } })?.limit, '? kWh')
  assert.equal(exportLabel({ ...buy, tier }), undefined)
  assert.equal(exportLabel({ ...sell, priceAUDPerKWh: null }), undefined)
})
