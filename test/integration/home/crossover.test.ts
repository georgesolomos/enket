import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { compareHome } from '../../../src/engine.ts'
import { buildCatalogue } from '../../../src/ingest/catalogue.ts'
import { archivedInputs } from '../../fixtures/archived.ts'
import { at, createRequest } from '../../fixtures/home.ts'
import { aglRewards } from '../../fixtures/offers/agl-rewards.ts'
import { decimalNumber } from '../../helpers/assertions.ts'

const source = buildCatalogue(at, archivedInputs(), [], aglRewards())
const solar = source.versions.find((v) => v.family === 'solarmax')!.key
const hero = source.versions.find((v) => v.planId === 'GLO1127666MRE2@EME')!.key
const quote = source.quote!.key
const pair = createRequest({
  current: hero,
  starredKeys: [quote, solar],
  shortlistOnly: true,
  exportPair: [solar, quote],
})

describe('What changes the summer export choice?', () => {
  it('prices the 10.29 kWh switch after displaced daytime credits, with the same pair on every sort', () => {
    const input = { ...pair, strategy: 'maximise-earnings' as const }
    const result = compareHome(source, input)
    const { summer, winter, optionKeys } = result.crossovers
    assert.deepEqual(optionKeys, [hero, solar, quote])
    assert.equal(summer.status, 'indicative')
    assert.deepEqual(
      summer.crossingsKWh.map((x) => decimalNumber(x).toFixed(2)),
      ['10.29'],
    )
    assert.equal(summer.points[0]?.leaderKey, solar)
    assert.equal(summer.points.at(-1)?.leaderKey, quote)
    assert.equal(summer.active.offeredKWh, '16.5')
    assert.equal(summer.active.first.netAUD, '-1.79293329092')
    assert.equal(summer.active.second.netAUD, '-2.751548658184')
    assert.equal(summer.active.second.soldKWh, '16.5')
    assert.equal(winter.status, 'indicative')
    assert.deepEqual(winter.crossingsKWh, [])
    assert.equal(winter.active.leaderKey, solar)
    assert.deepEqual(
      compareHome(source, { ...input, sort: 'winter' }).crossovers,
      result.crossovers,
    )
    const balanced = compareHome(source, pair).crossovers.summer
    assert.equal(balanced.status, 'indicative')
    assert.equal(balanced.active.offeredKWh, '8.25')
    assert.equal(balanced.active.leaderKey, solar)
    assert.deepEqual(balanced.points, summer.points)
  })
  it('reverses near 1.60 kWh at 5 kW, has no spare winter solar and never flips at 10 kW', () => {
    const input = createRequest({ exportPair: [hero, solar] })
    const small = compareHome(source, { ...input, home: { ...input.home, solarKW: 5 } }).crossovers
    assert.deepEqual(small.winter, { status: 'held', reason: 'insufficient-surplus' })
    assert.equal(small.summer.status, 'indicative')
    assert.deepEqual(
      small.summer.crossingsKWh.map((x) => decimalNumber(x).toFixed(2)),
      ['1.60'],
    )
    assert.equal(small.summer.active.leaderKey, hero)
    const full = compareHome(source, input).crossovers.summer
    assert.equal(full.status, 'indicative')
    assert.deepEqual(
      full.points.map((p) => p.offeredKWh),
      ['0', '15', '16.5'],
    )
    assert.ok(full.points.every((p) => p.leaderKey === solar))
    assert.deepEqual(full.crossingsKWh, [])
  })
  it('withholds a common axis when the shifted timer changes inverter headroom', () => {
    const home = { ...pair.home, inverterKW: 5 }
    const local = compareHome(source, { ...pair, home }).crossovers.summer
    assert.equal(local.status, 'indicative')
    assert.equal(local.points.at(-1)?.offeredKWh, '11')
    const shifted = compareHome(source, { ...pair, home, solarMaxClock: 'AEST' })
    assert.deepEqual(shifted.crossovers.summer, { status: 'held', reason: 'different-sale-limits' })
    assert.equal(shifted.quote?.summer.availableStoredSolarKWh, '11')
    const row = shifted.versions[solar]!
    assert.ok('availableStoredSolarKWh' in row.summer)
    assert.equal(row.summer.availableStoredSolarKWh, '12')
  })
  it('clips a priced Balanced comparison at the unverified tail and drops an unpriced full sale', () => {
    const partial = structuredClone(source)
    const zero = partial.versions.find((v) => v.key === hero)
    assert.ok(zero?.family === 'zerohero')
    zero.retailer.base.audPerKWh = null
    const input = createRequest({ exportPair: [solar, hero] })
    const balanced = compareHome(partial, input).crossovers.summer
    assert.equal(balanced.status, 'indicative')
    assert.equal(balanced.points.at(-1)?.offeredKWh, '15')
    assert.deepEqual(balanced.truncated, { key: hero, reason: 'tail-price' })
    const full = compareHome(partial, { ...input, strategy: 'maximise-earnings' })
    assert.deepEqual(full.crossovers.summer, { status: 'held', reason: 'pair-unavailable' })
    assert.ok(!full.comparison.comparableKeys.includes(hero))
  })
  it('keeps a requested pair exact through filter changes, stale prices and vetoes', () => {
    for (const [change, reason] of [
      [{ strategy: 'set-and-forget' }, 'set-and-forget'],
      [{ storedSales: 'decline' }, 'declined'],
      [{ circuit: 'yes' }, 'controlled-load'],
      [{ freeHoursOnly: true }, 'pair-unavailable'],
      [{ home: { ...pair.home, solar: false } }, 'requires-solar-and-battery'],
      [{ home: { ...pair.home, usableKWh: 2 } }, 'insufficient-surplus'],
    ] as const) {
      const result = compareHome(source, { ...pair, ...change })
      assert.deepEqual(result.crossovers.summer, { status: 'held', reason })
    }
    const partial = structuredClone(source)
    partial.quote!.retailer.evening = null
    const result = compareHome(partial, pair)
    assert.deepEqual(result.crossovers.optionKeys, [hero, solar])
    assert.deepEqual(result.crossovers.summer, { status: 'held', reason: 'pair-unavailable' })
    assert.equal(result.quote?.summer.netAUD.status, 'held')
    assert.throws(() => compareHome(source, { ...pair, exportPair: [quote, quote] }))
  })
})
