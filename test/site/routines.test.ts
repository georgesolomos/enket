import { it } from 'node:test'
import assert from 'node:assert/strict'
import { createStaticCatalogue } from '../../src/national/snapshot.ts'
import { showcaseEdition } from '../fixtures/australia.ts'
import { at } from '../fixtures/national.ts'
import { initialSettings, queryFor } from '../../site/comparison.ts'
import { preset, type Preferences } from '../../site/ui/preferences.ts'
import { routineCosts } from '../../site/routine-costs.ts'
import { savingsSummary } from '../../site/ui/savings.ts'
import { planAdvice, planPicks } from '../../site/routines.ts'

const files = await showcaseEdition('filters')
const catalogue = createStaticCatalogue(async (path) => files.get(path)!)
await catalogue.refresh('5000')
function plans(preferences: Preferences, winterSolarPercent = 0, importLimitKW?: number) {
  const options = initialSettings()
  if (winterSolarPercent === 0) options.usage.winterSolarKWh = 0
  options.system.importLimitKW = importLimitKW
  const query = queryFor({ postcode: '5000', solar: true, battery: true }, options, at, preferences)
  const model = catalogue.compare(query).result!.comparison
  return {
    model,
    find: (label: string) => Object.values(model.versions).find((r) => r.label === label)!,
  }
}

const balanced = preset('balanced')
const simple = preset('set-and-forget')
it('identifies the paid timer in either direction when winter solar disappears', () => {
  const base = plans(balanced).find('Base')
  const other = plans(simple).find('Base')
  const expected = [
    { routine: 'Balanced', value: '$420.92', kind: 'cost', action: 'Paid top-up timer' },
    { routine: 'Set and forget', value: '$539.68', kind: 'cost', action: 'No paid top-ups' },
  ]
  assert.deepEqual(routineCosts(base, 'solar', 'balanced', other), expected)
  assert.deepEqual(routineCosts(other, 'solar', 'set-and-forget', base), expected.toReversed())
  assert.equal(
    routineCosts(
      plans(balanced, 100).find('Base'),
      'solar',
      'balanced',
      plans(simple, 100).find('Base'),
    ),
    undefined,
  )
  assert.deepEqual(
    routineCosts(base, 'winter', 'balanced', other)?.map((x) => x.action),
    ['Two timers', 'Midday timer only'],
  )
})

it('includes both changed actions and isolates the sale decision for Custom', () => {
  const discount = plans(balanced).find('Discount')
  const other = plans(simple).find('Discount')
  assert.deepEqual(
    routineCosts(discount, 'solar', 'balanced', other)?.map((x) => x.action),
    ['Paid top-up timer and evening sales', 'No paid top-ups or evening sales'],
  )
  const custom = { ...balanced, routine: 'custom', share: 25 } as const
  const sale = plans(custom).find('Discount')
  const noSale = plans({ ...custom, share: 0 }).find('Discount')
  assert.deepEqual(
    routineCosts(sale, 'solar', 'custom', noSale)?.map((x) => [x.routine, x.action]),
    [
      ['Custom', 'Evening sales'],
      ['Custom', 'No evening sales'],
    ],
  )
  assert.equal(routineCosts(discount, 'solar', 'balanced', plans(simple).find('Base')), undefined)
})

it('withholds advice and paired costs when the import limit blocks the routine', () => {
  const limited = plans(balanced, 0, 0)
  const base = limited.find('Base')
  assert.ok(base.blocks.includes('import-limit'))
  assert.equal(planAdvice(base, limited.model.assumptions), undefined)
  assert.equal(routineCosts(base, 'solar', 'balanced', plans(simple).find('Base')), undefined)
  assert.equal(routineCosts(plans(simple).find('Base'), 'solar', 'set-and-forget', base), undefined)
  assert.equal(
    planPicks(limited.model).facts.some((f) => f.cost),
    false,
  )
})

it('lists the three actions behind a Reward saving with a final comma', () => {
  const { find } = plans(balanced, 100)
  const options = initialSettings()
  options.current = find('Base').facts.key
  const query = queryFor({ postcode: '5000', solar: true, battery: true }, options, at)
  const model = catalogue.compare(query).result!.comparison
  const reward = model.versions[find('Reward').facts.key]!
  assert.equal(
    savingsSummary(model, reward)?.effort,
    'charge during free hours, sell stored solar, and avoid evening imports',
  )
})

it('explains battery sales on the reference separately from the alternative', () => {
  const { find } = plans(balanced, 100)
  const options = initialSettings()
  options.current = find('Reward').facts.key
  for (const preferences of [balanced, simple]) {
    const query = queryFor(
      { postcode: '5000', solar: true, battery: true },
      options,
      at,
      preferences,
    )
    const model = catalogue.compare(query).result!.comparison
    const summary = savingsSummary(model, model.versions[find('Base').facts.key]!)
    assert.equal(summary?.currentSale, preferences === balanced)
    assert.doesNotMatch(summary?.effort ?? '', /sell stored solar/)
  }
})

it('separates a close pair from a tie, a held price, and a wider gap', () => {
  const { model } = plans(balanced, 100)
  const pair = model.comparison.leadingPair
  assert.ok(pair.status === 'indicative')
  assert.equal(planPicks(model).closePair, undefined)
  assert.equal(planPicks(model).annualCredit, true)
  assert.equal(planPicks(plans(simple).model).annualCredit, false)
  const close = { ...pair, close: true, differenceAUD: '-0.001' }
  model.comparison.leadingPair = close
  assert.match(planPicks(model).closePair ?? '', /Under 1¢ less than Reward/)
  model.comparison.leadingPair = { ...close, tie: true, cheaperKey: null, differenceAUD: '0' }
  assert.equal(planPicks(model).closePair, undefined)
  assert.equal(planPicks(plans(balanced, 0, 0).model).closePair, undefined)
})

it('never promotes inspection prices when only restricted or ineligible plans remain', () => {
  const { model } = plans(balanced)
  const rows = Object.values(model.versions)
  for (const row of rows) row.blocks = ['restricted sign-up']
  rows[0]!.blocks = ['battery']
  model.comparison.annualPick = null
  const facts = planPicks(model).facts
  assert.equal(facts[0].value, 'No ordinary switch')
  assert.ok(facts.every((f) => !f.key && !f.cost))
})

it('keeps a usable summer day when the import limit only blocks winter', () => {
  const options = initialSettings()
  options.system.importLimitKW = 0
  const query = queryFor({ postcode: '5000', solar: true, battery: true }, options, at)
  const model = catalogue.compare(query).result!.comparison
  const [year, summer, winter] = planPicks(model).facts
  assert.equal(year.value, 'Unavailable')
  assert.equal(summer.value, 'Some daily costs available')
  assert.match(winter.value, /Demand exceeds import limit/)
})
