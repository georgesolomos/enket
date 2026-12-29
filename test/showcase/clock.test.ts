import { it } from 'node:test'
import assert from 'node:assert/strict'
import { priceLegend, priceTracks, segments } from '../../site/ui/clock.ts'
import type { PriceBand } from '../../site/ui/prices.ts'

const night: PriceBand = { track: 'buy', from: '21:30', until: '05:15', priceAUDPerKWh: '0.22' }
const free: PriceBand = { track: 'buy', from: '11:00', until: '15:00', priceAUDPerKWh: '0' }
const sale: PriceBand = { track: 'sell', from: '00:00', until: '24:00', priceAUDPerKWh: '0' }

it('splits wraparound hours without adding an empty segment at midnight', () => {
  assert.deepEqual(segments(night), [
    [0, 315],
    [1290, 1440],
  ])
  assert.deepEqual(segments({ ...night, until: '00:00' }), [[1290, 1440]])
  assert.deepEqual(segments(sale), [[0, 1440]])
  assert.deepEqual(priceTracks([free, night]), [
    { label: 'Buy', periods: [free, night], gaps: ['05:15–11:00', '15:00–21:30'] },
  ])
})

it('a zero export credit and other plans cannot fill a gap on the Buy track', () => {
  const day: PriceBand = { ...night, from: '05:15', until: '21:30' }
  assert.deepEqual(priceTracks([sale, night]), [
    { label: 'Buy', periods: [night], gaps: ['05:15–21:30'] },
    { label: 'Sell', periods: [sale], gaps: [] },
  ])
  assert.deepEqual(priceLegend([[night, sale], [day]]), {
    priced: true,
    items: [
      ['low', 'Low'],
      ['ordinary', 'Ordinary'],
      ['gap', 'No rate shown'],
    ],
  })
  assert.deepEqual(priceLegend([[day, night, free]]).items, [
    ['free', 'Free'],
    ['low', 'Low'],
  ])
})

it('distinguishes an unconfirmed listing from both a free price and an empty comparison', () => {
  assert.deepEqual(priceLegend([[]]), { priced: false, items: [] })
  const disputed: PriceBand = { ...free, priceAUDPerKWh: null }
  assert.deepEqual(priceLegend([[disputed]]), {
    priced: false,
    items: [
      ['gap', 'No rate shown'],
      ['missing', 'Price unconfirmed'],
    ],
  })
  assert.deepEqual(priceTracks([disputed])[0]?.gaps, ['00:00–11:00', '15:00–24:00'])
  assert.deepEqual(priceLegend([[{ ...sale, boost: true, priceAUDPerKWh: null }]]), {
    priced: false,
    items: [['missing', 'Price unconfirmed']],
  })
})
