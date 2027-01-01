import { it } from 'node:test'
import assert from 'node:assert/strict'
import { priceLegend, priceTracks, segments, timelineTracks } from '../../site/ui/clock.ts'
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

it('shows a matching evening credit once without extending battery hours or inventing a gap', () => {
  const direct = { ...sale, priceAUDPerKWh: '0.05' }
  const stored = { ...direct, from: '17:00', until: '21:00', stored: true, priceAUDPerKWh: '0.050' }
  const tracks = priceTracks([direct, stored])
  assert.deepEqual(
    tracks.map((t) => t.label),
    ['Sell'],
  )
  assert.deepEqual(tracks[0]?.periods, [direct])
  assert.deepEqual(tracks[0]?.gaps, [])
  assert.deepEqual(priceLegend([[direct, stored]]).items, [['ordinary', 'Ordinary']])
})

it('keeps different, unconfirmed, or independently capped overlapping credits separate', () => {
  const direct = { ...sale, from: '17:00', until: '21:00', priceAUDPerKWh: '0.27' }
  const tier = { firstKWh: 5, shared: true, excessAUDPerKWh: '0.06' }
  const capped = { ...direct, tier }
  const independent = { ...direct, tier: { ...tier, shared: false } }
  const unknown = { ...direct, priceAUDPerKWh: null }
  const cases: [PriceBand, PriceBand][] = [
    [direct, { ...direct, priceAUDPerKWh: '0.270000000000000001' }],
    [direct, { ...direct, until: '22:00' }],
    [direct, { ...direct, exampleDate: '2027-01-04' }],
    [unknown, unknown],
    [direct, capped],
    [independent, independent],
    [capped, { ...direct, tier: { ...tier, firstKWh: 6 } }],
    [capped, { ...direct, tier: { ...tier, excessAUDPerKWh: '0.07' } }],
  ]
  for (const [solar, battery] of cases) {
    const stored = { ...battery, stored: true }
    const tracks = priceTracks([solar, stored])
    assert.deepEqual(
      tracks.map((t) => t.label),
      ['Sell', 'Stored'],
    )
    assert.deepEqual(tracks[1]?.periods, [stored])
  }
})

it('draws one Sell rail without cutting the actual direct credit or inventing a gap', () => {
  const direct = { ...sale, priceAUDPerKWh: '0.04' }
  const peak = { ...sale, stored: true, from: '18:00', until: '21:00', priceAUDPerKWh: '0.26' }
  const [sell] = timelineTracks([direct, peak])
  assert.deepEqual(sell?.drawn, [
    {
      band: direct,
      ranges: [
        [0, 1080],
        [1260, 1440],
      ],
    },
    { band: peak, ranges: [[1080, 1260]] },
  ])
  assert.deepEqual(sell?.gaps, [])
  const overnight = { ...peak, from: '23:00', until: '04:00' }
  const [combined] = timelineTracks([direct, peak, overnight])
  assert.deepEqual(combined?.drawn[0]?.ranges, [
    [240, 1080],
    [1260, 1380],
  ])
  assert.equal(timelineTracks([direct, { ...peak, priceAUDPerKWh: null }]).length, 1)
})
