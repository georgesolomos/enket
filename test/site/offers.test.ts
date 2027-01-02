import { circuitEstimate, listedCircuitEstimate } from '../../src/national/terms.ts'
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createStaticCatalogue } from '../../src/national/snapshot.ts'
import { showcaseEdition } from '../fixtures/australia.ts'
import { at } from '../fixtures/national.ts'
import { mainOffer, offerGuide, listedPrices, restrictions } from '../../site/offers.ts'

const files = await showcaseEdition('filters')
const catalogue = createStaticCatalogue(async (path) => files.get(path)!)
await catalogue.refresh('5000')
function example(exportLimitKW: number, solar = true, battery = true) {
  const { versions, assumptions } = catalogue.compare({
    at,
    home: { postcode: '5000', solar, battery, exportLimitKW },
  }).result!.comparison
  const find = (label: string) => Object.values(versions).find((row) => row.label === label)!
  return { home: assumptions, find, guide: (label: string) => offerGuide(find(label), assumptions) }
}
describe('Offer and deciding condition', () => {
  it('keeps the exact stored tier and falls back to the evening reward when export stops', () => {
    const normal = example(10)
    const reward = normal.find('Reward')
    assert.equal(normal.guide('Reward').feature, 'Stored solar · 15¢/kWh')
    assert.match(normal.guide('Reward').condition!, /First 2 kWh daily at 18:00–21:00, then 5¢/)
    assert.equal(normal.guide('Discount').feature, 'Stored solar · 30¢/kWh')
    assert.equal(example(1).guide('Reward').feature, 'Stored solar · 15¢/kWh')
    const limited = example(0)
    assert.equal(limited.guide('Reward').feature, '$0.80 daily reward')
    assert.match(limited.guide('Reward').condition!, /No evening grid purchases/)
    assert.equal(limited.guide('Discount').feature, 'Payment discount')
    assert.equal(limited.guide('Export').feature, 'Free hours · 11:00–15:00')
    assert.equal(normal.guide('Export').feature, 'Direct solar · 10¢/kWh')
    assert.deepEqual(mainOffer({ ...reward, status: 'review-inactive' }, normal.home), {})
    assert.deepEqual(listedPrices({ ...reward, status: 'review-inactive' }, normal.home), [])
  })
  it('omits blocked sales and keeps unknown allowances distinct from free unlimited use', () => {
    const { guide, home, find } = example(10, false, false)
    assert.equal(guide('Reward').feature, undefined)
    assert.equal(guide('Managed').condition, undefined)
    assert.equal(guide('Circuit').condition, 'Daily allowance unknown')
    assert.match(guide('Free').condition!, /24 kWh shared daily · excess price unknown/)
    assert.equal(guide('Free').household[0]?.value, '4 kWh in summer · 18.8 kWh in winter')
    assert.ok(listedPrices(find('Free'), home).every((b) => b.track === 'buy'))
  })
})

it('summarises a single reviewed daily schedule without promoting a weekday rule to every day', async () => {
  const { solarEdition } = await import('../../showcase/solar.ts')
  const files = await solarEdition()
  const local = createStaticCatalogue(async (path) => files.get(path)!)
  await local.refresh('5000')
  const { versions, assumptions } = local.compare({
    at,
    home: { postcode: '5000', solar: true, battery: true },
  }).result!.comparison
  const row = Object.values(versions).find((r) => r.label === 'Evening Boost')!
  assert.equal(mainOffer(row, assumptions).feature, 'Stored solar · 26¢/kWh')
  const f = row.facts
  assert.ok(f.kind === 'recurring' && f.schedule?.stored)
  f.schedule.stored.periods[0]!.days = 'weekdays'
  assert.equal(mainOffer(row, assumptions).feature, 'Direct solar · 4¢/kWh')
})

it('distinguishes equipment constraints from refusals without assuming a source for stored energy', () => {
  const base = example(10).find('Base')
  for (const [exclusions, description] of [
    [['solar', 'battery'], 'solar and a battery'],
    [['battery', 'solar'], 'a battery and solar'],
    [['no-solar'], 'a home without solar'],
    [['grid-charging'], 'grid charging'],
    [['stored-sales'], 'stored energy sales'],
    [['solar', 'battery', 'grid-charging'], 'solar, a battery, and grid charging'],
  ] as const) {
    assert.equal(
      restrictions({ ...base, exclusions: [...exclusions] }),
      'Requires ' + description + '.',
    )
  }
  assert.equal(
    restrictions({ ...base, ownerConflicts: ['gridCharging', 'storedSales', 'vpp'] }),
    'You declined grid charging, stored energy sales, and VPP membership.',
  )
})

it('distinguishes an estimated circuit fee from an explicit zero in the listing', () => {
  const row = example(10).find('Circuit')
  assert.equal(restrictions(row), 'This plan uses a separate circuit.')
  const estimate = 'The estimate assumes no extra daily fee for the separate circuit.'
  row.checks.push(circuitEstimate)
  assert.equal(restrictions(row), estimate)
  row.checks.pop()
  row.checks.push(listedCircuitEstimate)
  assert.equal(restrictions(row), estimate)
})
