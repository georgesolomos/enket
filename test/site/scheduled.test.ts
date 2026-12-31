import { it } from 'node:test'
import assert from 'node:assert/strict'
import { createStaticCatalogue } from '../../src/national/snapshot.ts'
import { at } from '../fixtures/national.ts'
import { localEdition, scheduled } from './editions.ts'
import { listedPrices, mainOffer } from '../../site/offers.ts'
import { priceBands } from '../../site/ui/household.ts'
import { priceTracks } from '../../site/ui/clock.ts'
import { describePrice } from '../../site/ui/prices.ts'
import { freeWindow, featureLines } from '../../site/ui/shortlist-lines.ts'

const date = '2027-01-04'
const zone = 'Australia/Adelaide'
it('keeps a known uncapped window distinct from an unknown allowance as winter solar falls', async () => {
  const open = scheduled('uncapped'),
    unknown = scheduled(null)
  const files = await localEdition([open, unknown])
  const catalogue = createStaticCatalogue(async (path) => files.get(path)!)
  await catalogue.refresh('5000')
  const { versions, assumptions } = catalogue.compare({
    at,
    home: { postcode: '5000', solar: true, battery: true, winterSolarPercent: 25 },
  }).result!.comparison
  const a = versions[open.key]!,
    b = versions[unknown.key]!
  assert.equal(a.annualAUD.status, 'indicative')
  assert.equal(b.annualAUD.status, 'held')
  assert.ok(b.annualAUD.status === 'held' && b.annualAUD.reasons.includes('missing-fair-use'))
  assert.equal(mainOffer(a, assumptions).condition, 'No cap')
  assert.equal(mainOffer(b, assumptions).condition, 'Daily allowance unknown')
  const lines = featureLines([a, b], assumptions, (row) => listedPrices(row, assumptions))
  assert.deepEqual(lines.find((l) => l.label === 'Daily allowance')?.values, ['No cap', 'Unknown'])
  assert.equal(
    lines.find((l) => l.label === 'Direct solar')?.values[0],
    '00:00–09:00 · 4¢/kWh / 09:00–15:00 · 12¢/kWh / 15:00–24:00 · 4¢/kWh',
  )
})
it('lists each allowance with its window, dates exceptions, and separates overlapping credits', () => {
  const schedule = scheduled('uncapped').schedule!
  schedule.buy.periods.push({
    days: 'weekdays',
    from: '16:00',
    until: '18:00',
    price: '0',
    houseOnly: true,
    allowance: { firstKWh: 3, excess: '0.25' },
  })
  schedule.stored = {
    default: null,
    periods: [{ days: 'daily', from: '13:00', until: '16:00', price: '0.18' }],
  }
  const bands = priceBands(schedule, true, date, zone)
  assert.deepEqual(freeWindow(bands), {
    hours: 'Varies · 2027-01-04 · 11:00–15:00 / 16:00–18:00 · household only',
    allowance: '11:00–15:00 · No cap / 16:00–18:00 · 3 kWh, then 25¢/kWh',
  })
  assert.match(
    describePrice(bands.find((b) => b.houseOnly)!),
    /2027-01-04.*household only.*3 kWh.*25¢/,
  )
  const tracks = priceTracks(bands)
  assert.equal(
    tracks.find((t) => t.label === 'Sell')?.periods.find((p) => p.from === '09:00')?.until,
    '15:00',
  )
  assert.equal(tracks.find((t) => t.label === 'Stored')?.periods[0]?.from, '13:00')
  assert.equal(priceTracks(priceBands(schedule, false, date, zone)).length, 1)
})
