import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { compareHome } from '../../../src/engine.ts'
import { buildCatalogue } from '../../../src/ingest/catalogue.ts'
import { archivedInputs } from '../../fixtures/archived.ts'
import { at, createRequest } from '../../fixtures/home.ts'
import { aglRewards } from '../../fixtures/offers/agl-rewards.ts'
import { createCorrection } from '../../fixtures/pilot.ts'

const source = buildCatalogue(at, archivedInputs(), [createCorrection()], aglRewards())

describe('Adelaide action review with blank sizes', () => {
  for (const [solar, battery, strategy, tou, any] of [
    [true, true, 'balanced', 9, 11],
    [true, true, 'maximise-earnings', 9, 11],
    [true, true, 'set-and-forget', 8, 10],
    [false, true, 'balanced', 6, 7],
    [false, true, 'maximise-earnings', 6, 7],
    [false, true, 'set-and-forget', 4, 5],
    [true, false, undefined, 5, 7],
    [false, false, undefined, 4, 5],
  ] as const) {
    for (const usage of ['time-of-use', 'any'] as const) {
      it(`solar ${solar}, battery ${battery}, ${strategy ?? 'no strategy'}, ${usage}`, () => {
        const result = compareHome(
          source,
          createRequest({ home: { solar, battery }, strategy, usage }),
        )
        const { candidates, suggestedKeys, visibleKeys } = result.recommendations
        const omitted: string[] = []
        if (strategy === 'set-and-forget') {
          if (solar) omitted.push('happy-hour')
          else omitted.push('agl-rewards', 'origin')
        }
        if (!solar && usage === 'any') omitted.push('agl-standing')
        assert.deepEqual(
          candidates
            .filter((c) => c.omission)
            .map((c) => c.plan)
            .sort(),
          omitted.sort(),
        )
        assert.equal(suggestedKeys.length, usage === 'any' ? any : tou)
        assert.deepEqual(visibleKeys, suggestedKeys)
        assert.deepEqual(
          candidates.map((c) => c.key),
          result.filters.groupedAlternativeKeys,
        )
        if (!solar && battery && strategy !== 'set-and-forget') {
          assert.equal(candidates.find((c) => c.plan === 'agl-rewards')?.action, 'daytime-refill')
          assert.equal(candidates.find((c) => c.plan === 'origin')?.action, 'overnight-refill')
        }
      })
    }
  }

  it('restores an idle plan from zero suggestions via All matches, a choice or a star', () => {
    const input = createRequest({
      usage: 'single-rate',
      eveningBoostOnly: true,
      storedSales: 'decline',
    })
    const result = compareHome(source, input)
    const [happy] = result.filters.groupedAlternativeKeys
    assert.ok(happy)
    assert.deepEqual(result.recommendations.visibleKeys, [])
    for (const change of [
      { allMatches: true },
      { keptKeys: [happy] },
      { starredKeys: [happy] },
      { shortlistOnly: true, starredKeys: [happy] },
    ]) {
      const { recommendations } = compareHome(source, { ...input, ...change })
      assert.deepEqual(recommendations.visibleKeys, [happy])
      assert.deepEqual(recommendations.suggestedKeys, [])
    }
  })
})

describe('Table order', () => {
  it('sorts on the selected period without recosting or reselecting', () => {
    const request = createRequest({ strategy: 'maximise-earnings' })
    const initial = compareHome(source, request)
    assert.deepEqual(
      initial.comparison.displayKeys.map(
        (key) => initial.recommendations.candidates.find((row) => row.key === key)?.name,
      ),
      [
        'Battery Rewards',
        'SolarMax',
        'Solar Sharer',
        '4Free',
        'Happy Hour',
        'FOUR4FREE',
        'ZEROHERO',
        'Battery Earner',
        'Free 4',
      ],
    )
    for (const sort of ['name', 'annual', 'summer', 'winter'] as const) {
      const result = compareHome(source, { ...request, sort })
      assert.deepEqual(result.recommendations, initial.recommendations)
      assert.deepEqual(result.comparison.picks, initial.comparison.picks)
      assert.deepEqual(result.crossovers, initial.crossovers)
      assert.deepEqual(result.comparison.comparableKeys, initial.comparison.comparableKeys)
      assert.equal(result.comparison.sort, sort)
      assert.deepEqual(
        result.comparison.displayKeys.toSorted(),
        initial.comparison.displayKeys.toSorted(),
      )
    }
  })
})
