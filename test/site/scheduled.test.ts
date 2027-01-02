import { circuitEstimate } from '../../src/national/terms.ts'
import { detailNotes } from '../../site/ui/details.ts'
import { it } from 'node:test'
import assert from 'node:assert/strict'
import { createStaticCatalogue } from '../../src/national/snapshot.ts'
import { at } from '../fixtures/national.ts'
import { localEdition, scheduled } from './editions.ts'
import { listedPrices, mainOffer } from '../../site/offers.ts'
import { planAdvice } from '../../site/routines.ts'
import { priceBands } from '../../site/ui/household.ts'
import { priceTracks } from '../../site/ui/clock.ts'
import { describePrice, exportLabel } from '../../site/ui/prices.ts'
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
    lines.find((l) => l.label === 'Sell')?.values[0],
    '00:00–09:00 · 4¢/kWh\n09:00–15:00 · 12¢/kWh\n15:00–24:00 · 4¢/kWh',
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
    hours: 'Varies · 2027-01-04 · 11:00–15:00\n16:00–18:00 · household only',
    allowance: '11:00–15:00 · No cap\n16:00–18:00 · 3 kWh, then 25¢/kWh',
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

it('shows evening sales with and without a shared meter tier', async () => {
  for (const shared of [true, false]) {
    const row = scheduled('uncapped')
    const tier = { firstKWh: 5, excess: '0.06' }
    const band = {
      from: '17:00',
      until: '21:00',
      days: 'daily' as const,
      price: '0.27',
      ...(shared && { allowance: tier }),
    }
    const s = row.schedule!
    s.sell = { default: '0', periods: [band] }
    s.stored = { default: null, periods: [band] }
    if (shared) s.sharedExportTier = true
    const files = await localEdition([row])
    const catalogue = createStaticCatalogue(async (path) => files.get(path)!)
    await catalogue.refresh('5000')
    const { versions, assumptions } = catalogue.compare({
      at,
      home: { postcode: '5000', solar: true, battery: true },
    }).result!.comparison
    const result = versions[row.key]!
    const advice = planAdvice(result, assumptions)
    assert.equal(advice?.check, undefined)
    if (shared) {
      assert.match(advice?.note ?? '', /Sell .*kWh/)
      assert.doesNotMatch(advice?.note ?? '', /earn 27¢/)
    } else {
      assert.equal(
        advice?.note,
        'Schedule battery exports from 17:00 to 21:00 to earn 27¢/kWh for spare stored solar.',
      )
    }
    const offer = mainOffer(result, assumptions)
    assert.equal(offer.feature, 'Stored solar · 27¢/kWh')
    assert.equal(
      offer.condition,
      shared
        ? '17:00–21:00 · First 5 kWh daily shared with direct solar, then 6¢/kWh.'
        : '17:00–21:00 daily',
    )
    const prices = listedPrices(result, assumptions)
    const tracks = priceTracks(prices)
    assert.deepEqual(
      tracks.map((t) => t.label),
      ['Buy', 'Sell'],
    )
    const lines = featureLines([result], assumptions, () => prices)
    const sell = lines.find((line) => line.label === 'Sell')!.values[0]!
    assert.equal(sell.match(/27¢/g)?.length, 1)
    assert.match(sell, /\n17:00–21:00 · 27¢/)
    assert.equal(sell.includes('5 kWh shared daily'), shared)
    const boosted = tracks[1]!.periods.filter((b) => b.boost)
    assert.equal(boosted.length, 1)
    assert.equal(
      describePrice(boosted[0]!),
      shared
        ? '17:00–21:00 · 27¢/kWh for the first 5 kWh shared daily, then 6¢/kWh'
        : '17:00–21:00 · 27¢/kWh',
    )
    const bands = prices.filter((b) => b.track === 'sell' && b.tier)
    assert.deepEqual(
      bands.map((b) => b.tier?.shared),
      shared ? [true, true] : [],
    )
  }
})

it('avoids a fixed export instruction when a sale varies, lacks a price, or is off', async () => {
  const row = scheduled('uncapped')
  row.schedule!.stored = {
    default: null,
    periods: [{ days: 'daily', from: '17:00', until: '21:00', price: '0.29' }],
  }
  const files = await localEdition([row])
  const catalogue = createStaticCatalogue(async (path) => files.get(path)!)
  await catalogue.refresh('5000')
  const home = { postcode: '5000', solar: true, battery: true }
  for (const storedSales of ['decline', 'ask'] as const) {
    const { versions, assumptions } = catalogue.compare({ at, home, storedSales }).result!
      .comparison
    const result = versions[row.key]!
    const advice = () => planAdvice(result, assumptions)
    if (storedSales === 'decline') {
      assert.doesNotMatch(advice()?.note ?? '', /Schedule battery exports/)
      assert.equal(advice()?.check, undefined)
      continue
    }
    assert.match(advice()?.note ?? '', /Schedule battery exports.*29¢/)
    assert.equal(
      planAdvice(result, { ...assumptions, exportLimitKW: 0 })?.note,
      'Grid export is set to zero.',
    )
    const f = result.facts
    assert.ok(f.kind === 'recurring' && f.schedule?.stored)
    const period = f.schedule.stored.periods[0]!
    period.days = 'weekdays'
    assert.doesNotMatch(advice()?.note ?? '', /17:00|29¢|as you generate/)
    period.days = 'daily'
    period.price = null
    assert.doesNotMatch(advice()?.note ?? '', /Schedule battery exports/)
    period.price = '0.29'
    f.schedule.stored.default = '0.08'
    assert.doesNotMatch(advice()?.note ?? '', /Schedule battery exports/)
    f.schedule.stored.default = null
    period.allowance = null
    assert.doesNotMatch(advice()?.note ?? '', /Schedule battery exports/)
    delete period.allowance
    f.creditDates = null
    assert.doesNotMatch(advice()?.note ?? '', /Schedule battery exports/)
  }
})

it('keeps the third direct export rate in details when the clock shows the first drop', () => {
  const schedule = scheduled('uncapped').schedule!
  schedule.sell.periods[0]!.allowance = {
    firstKWh: 8,
    excess: '0.03',
    second: { nextKWh: 2, tail: '0.01' },
  }
  const band = priceBands(schedule, true, date, zone).find((b) => b.track === 'sell' && b.tier)!
  assert.equal(exportLabel(band)?.compact, '12→3…')
  assert.match(describePrice(band), /first 8 kWh, then 3¢\/kWh for the next 2 kWh, then 1¢\/kWh/)
})

it('shows withheld battery credits beside the applicable rates without implying control', async () => {
  const held = scheduled(null)
  held.vpp = 'assumed-required'
  held.retailerControl = 'assumed-required'
  held.checks.push(
    'VPP terms allow remote battery control even if you set your own timers',
    'Excluded $1 daily reward. Check the threshold',
    'Excluded 8¢/kWh total for the first 15 kWh',
    'Excluded event credits. Check notices',
  )
  const open = scheduled('uncapped')
  open.vpp = 'optional'
  open.schedule!.stored = {
    default: null,
    periods: [{ from: '18:00', until: '21:00', price: '0.25', days: 'daily' }],
  }
  const files = await localEdition([open, held])
  const catalogue = createStaticCatalogue(async (path) => files.get(path)!)
  await catalogue.refresh('5000')
  const { versions, assumptions } = catalogue.compare({
    at,
    home: { postcode: '5000', solar: true, battery: true },
  }).result!.comparison
  const rows = [versions[open.key]!, versions[held.key]!]
  const lines = featureLines(rows, assumptions, (row) => listedPrices(row, assumptions))
  const read = (label: string) => lines.find((line) => line.label === label)!.values
  assert.deepEqual(read('Virtual power plant'), ['Optional', 'May be required'])
  assert.deepEqual(read('Retailer control'), ['Not stated', 'May be required'])
  assert.match(read('Battery credits')[0]!, /Includes credit for selling stored solar/)
  assert.ok(detailNotes(rows[0]!, assumptions).assumptions.includes(read('Battery credits')[0]!))
  assert.match(read('Battery credits')[1]!, /Excluded \$1.*\nExcluded 8¢.*\nExcluded event/)
  assert.ok(detailNotes(rows[1]!, assumptions).terms.some((t) => t.includes('inverter details')))
})

it('keeps the one-charge assumption with its offer on a shortlist without a battery', async () => {
  const open = scheduled('uncapped')
  const other = scheduled(null)
  const files = await localEdition([open, other])
  const catalogue = createStaticCatalogue(async (path) => files.get(path)!)
  await catalogue.refresh('5000')
  const { versions, assumptions } = catalogue.compare({
    at,
    home: { postcode: '5000', solar: false, battery: false },
  }).result!.comparison
  const rows = [versions[open.key]!, versions[other.key]!]
  const fees = () =>
    featureLines(rows, assumptions, () => []).find((x) => x.label === 'Circuit fee')
  assert.equal(fees(), undefined)
  rows[0]!.checks.push(circuitEstimate)
  assert.deepEqual(fees()?.values, [circuitEstimate, 'See plan details'])
  assert.match(circuitEstimate, /10¢.*\$36.50/)
})
