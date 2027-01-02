import { createStaticCatalogue } from '../../src/national/snapshot.ts'
import type { Revision } from '../../src/national/terms.ts'
import type { HomeRequest } from '../../src/national/request.ts'
import { calculate, openingQuery } from '../../site/comparison.ts'
import { area, shift, appliances, localEdition } from './editions.ts'
import { recurring } from '../fixtures/national.ts'
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { initialSettings, queryFor, restoreSettings } from '../../site/comparison.ts'
import { at } from '../fixtures/national.ts'

describe('One household per comparison', () => {
  const home = { postcode: '5000', solar: true, battery: true, usableKWh: 13.5 }
  it('starts with all rates and no controlled load for every equipment combination', () => {
    for (const solar of [true, false]) {
      for (const battery of [true, false]) {
        const query = queryFor({ postcode: '5000', solar, battery }, initialSettings(), at)
        assert.equal(openingQuery({ postcode: '5000', solar, battery }, at).circuit, 'no')
        assert.equal(query.usage, 'any')
        assert.equal(query.circuit, 'no')
      }
    }
  })
  it('keeps the custom charging veto, reserve, and reference when isolating sales', () => {
    const options = initialSettings()
    options.current = 'a'.repeat(64)
    options.starred = ['b'.repeat(64)]
    options.preferences = { routine: 'custom', grid: 'never', share: 25 }
    options.system.minimumPercent = 20
    const selected = queryFor(home, options, at)
    assert.equal(selected.gridCharging, 'decline')
    assert.equal(selected.home.reserveKWh, 2.7)
    assert.equal(selected.current, options.current)
    assert.equal(selected.saleSharePercent, 25)
    assert.equal(selected.storedSales, 'ask')
    assert.deepEqual(queryFor(home, options, at, { ...options.preferences, share: 0 }), {
      ...selected,
      storedSales: 'decline',
      saleSharePercent: 0,
    })
  })
  it('ignores inapplicable filters and limits without overwriting the saved choices', () => {
    const settings = initialSettings()
    settings.filters.eveningBoostOnly = settings.filters.noVppOnly = true
    settings.system.exportLimitKW = 0
    const query = queryFor({ ...home, battery: false, solar: false }, settings, at)
    assert.equal(query.noVppOnly, false)
    assert.equal(query.eveningBoostOnly, false)
    assert.equal(query.home.exportLimitKW, undefined)
    assert.equal(query.home.reserveKWh, undefined)
    assert.equal(queryFor(home, settings, at).home.exportLimitKW, 0)
    assert.equal(queryFor(home, settings, at).eveningBoostOnly, true)
    assert.equal(initialSettings().filters.noVppOnly, false)
  })
})

const home = { postcode: '5000', solar: true, battery: true }
async function fixture(rows: Revision[]) {
  const files = await localEdition(rows)
  const catalogue = createStaticCatalogue(async (path) => files.get(path)!)
  await catalogue.refresh('5000')
  function load(query: HomeRequest) {
    const response = catalogue.compare(query)
    return { response, result: response.result!, offline: false }
  }
  return { first: load({ at, home }), load }
}

it('ignores each hidden display filter on a limited supply without losing choices or vetoes', async () => {
  const move = appliances()
  const other = shift()
  const { first, load } = await fixture([move, other])
  for (const flag of [
    'noVppOnly',
    'freeHoursOnly',
    'eveningBoostOnly',
    'shortlistOnly',
    'rates',
  ] as const) {
    const options = initialSettings()
    options.current = move.key
    options.starred = [other.key]
    options.preferences = { routine: 'custom', grid: 'never', share: 0 }
    if (flag === 'rates') options.rates = 'single'
    else options.filters[flag] = true
    const before = structuredClone(options)
    const queries: HomeRequest[] = []
    const result = await calculate(
      {
        load: async (q) => {
          queries.push(q)
          return load(q)
        },
      },
      first,
      home,
      undefined,
      options,
      at,
    )
    assert.deepEqual(
      queries,
      [
        {
          ...queryFor(home, before, at),
          usage: 'any',
          noVppOnly: false,
          freeHoursOnly: false,
          eveningBoostOnly: false,
          shortlistOnly: false,
        },
      ],
      flag,
    )
    assert.deepEqual(options, before)
    assert.deepEqual(new Set(result?.model.comparison.matchingKeys), new Set([move.key, other.key]))
    assert.equal(result?.model.versions[move.key]?.saved.pin, true)
    assert.equal(result?.model.versions[other.key]?.saved.starred, true)
  }
})

it('drops cancellations and rejects a change of edition or supply during a routine comparison', async () => {
  const { first, load } = await fixture([recurring(area)])
  for (const fault of ['cancel', 'snapshot', 'supply']) {
    let calls = 0
    const result = calculate(
      {
        load: async (q) => {
          const reply = load(q)
          if (++calls === 1) return reply
          if (fault === 'cancel') return
          if (fault === 'snapshot') reply.response.snapshot = '0'.repeat(64)
          else reply.result.distributor = 'Different'
          return reply
        },
      },
      first,
      home,
      undefined,
      initialSettings(),
      at,
    )
    const loaded = await result
    assert.equal(calls, 1)
    assert.ok(loaded?.loadAlternative)
    const details = loaded.loadAlternative()
    if (fault === 'cancel') assert.equal(await details, undefined)
    else await assert.rejects(details, /Comparison unavailable/)
    assert.equal(calls, 2)
  }
})

it('keeps selected keys in order and stops before a filtered or cancelled pair reaches the page', async () => {
  const a = recurring(area, 'One'),
    b = recurring(area, 'Two')
  const { first, load } = await fixture([a, b])
  const options = initialSettings()
  options.comparing = true
  options.filters.shortlistOnly = true
  options.starred = [a.key, b.key]
  options.selected = [b.key, a.key]
  const run = (cancel = false) =>
    calculate(
      { load: async (q) => (cancel && q.exportPair ? undefined : load(q)) },
      first,
      home,
      undefined,
      options,
      at,
    )
  const pair = (await run())?.selection
  assert.deepEqual(
    pair?.rows.map((row) => row.facts.key),
    [b.key, a.key],
  )
  assert.equal(await run(true), undefined)
  options.filters.eveningBoostOnly = true
  assert.equal((await run())?.selection, undefined)
})

it('keeps daily use but clears solar generation edits after a panel resize', async () => {
  const files = await localEdition([recurring(area, 'PLAIN')])
  const catalogue = createStaticCatalogue(async (path) => files.get(path)!)
  await catalogue.refresh(area.postcode)
  const load = (solarKW: number) =>
    catalogue.compare({
      at,
      home: { postcode: area.postcode, solar: true, battery: true, solarKW },
    }).result!.comparison
  const start = restoreSettings(load(10))
  start.usage.winterDailyKWh = 19
  start.usage.summerSolarKWh = 60
  assert.equal(restoreSettings(load(10), start), start)
  const next = restoreSettings(load(5), start)
  assert.equal(next.usage.winterDailyKWh, 19)
  assert.equal(next.usage.summerSolarKWh, undefined)
  assert.equal(start.usage.summerSolarKWh, 60)
})

it('uses the first annual order without another calculation, even with fractional storage', async () => {
  const { load } = await fixture([recurring(area)])
  for (const battery of [true, false])
    for (const solar of [true, false]) {
      const entry = { ...home, battery, solar, ...(battery && { usableKWh: 13.51 }) }
      const first = load(openingQuery(entry, at))
      const options = initialSettings(first.result.comparison)
      const expected = load(queryFor(entry, options, at)).result.comparison
      const result = await calculate(
        { load: async () => assert.fail('Unnecessary price calculation') },
        first,
        entry,
        undefined,
        options,
        at,
        'submit',
      )
      assert.deepEqual(result?.model.versions, expected.versions)
      assert.deepEqual(result?.model.comparison, expected.comparison)
    }
})

it('applies a restored battery veto before showing the first result again', async () => {
  const { load } = await fixture([recurring(area)])
  const first = load(openingQuery(home, at))
  const saved = initialSettings(first.result.comparison)
  saved.preferences = { routine: 'custom', grid: 'never', share: 0 }
  const result = await calculate(
    { load: async (q) => load(q) },
    first,
    home,
    undefined,
    saved,
    at,
    'submit',
  )
  assert.equal(result?.model.assumptions.gridCharging, 'decline')
  assert.equal(result?.model.assumptions.storedSales, 'decline')
})

it('checks a legacy separate circuit against the starting answer before ranking it', async () => {
  const { load } = await fixture([{ ...recurring(area), controlledLoad: true }])
  const first = load(openingQuery(home, at))
  const options = initialSettings(first.result.comparison)
  assert.equal(options.circuit, 'no')
  const result = await calculate(
    { load: async (q) => load(q) },
    first,
    home,
    undefined,
    options,
    at,
    'submit',
  )
  assert.deepEqual(result?.model.comparison.comparableKeys, [])
  assert.equal(result?.model.comparison.matchingKeys.length, 0)
  assert.ok(Object.values(result!.model.versions)[0]!.blocks.includes('circuit-mismatch'))
})
