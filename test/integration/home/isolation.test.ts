import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { compareHome } from '../../../src/engine.ts'
import { buildCatalogue } from '../../../src/ingest/catalogue.ts'
import { archivedInputs } from '../../fixtures/archived.ts'
import { at, createRequest } from '../../fixtures/home.ts'
import { aglRewards } from '../../fixtures/offers/agl-rewards.ts'
import { createCorrection } from '../../fixtures/pilot.ts'

// Compare results across catalogues. Each family's worked cases
// independently check its arithmetic and the mapping from published terms.
describe('Recurring results in a mixed catalogue', () => {
  const inputs = archivedInputs()
  const groups = Map.groupBy(inputs, ({ selection }) => selection.family)
  const quote = buildCatalogue(at, [], [], aglRewards())

  for (const corrected of [false, true]) {
    const active = corrected ? [createCorrection()] : []
    const mixed = buildCatalogue(at, inputs, active, aglRewards())
    assert.doesNotMatch(JSON.stringify(mixed), /exercise-only/)
    const separate = Array.from(groups, ([family, rows]) => ({
      family,
      catalogue: buildCatalogue(at, rows, family === 'free4' ? active : []),
    }))
    const credit = corrected ? 'test credit' : 'listed credits'
    for (const [name, solar, battery] of [
      ['both', true, true],
      ['battery', false, true],
      ['solar', true, false],
      ['neither', false, false],
    ] as const) {
      it(`preserves every revision, the quote and Free 4 picks for ${name} with ${credit}`, () => {
        for (const strategy of ['balanced', 'set-and-forget', 'maximise-earnings'] as const) {
          const q = createRequest({ home: { solar, battery }, strategy })
          const result = compareHome(mixed, q)
          assert.equal(Object.keys(result.versions).length, 19)
          assert.deepEqual(result.quote, compareHome(quote, q).quote, strategy)
          for (const { family, catalogue } of separate) {
            const alone = compareHome(catalogue, q)
            for (const v of catalogue.versions) {
              assert.ok(alone.versions[v.key], v.planId)
              assert.deepEqual(
                result.versions[v.key],
                alone.versions[v.key],
                v.planId + ' ' + strategy,
              )
            }
            if (family === 'free4') assert.deepEqual(result.free4, alone.free4, strategy)
          }
        }
      })
    }
  }

  for (const [choice, edit, affected] of [
    ['fixed AEST', { solarMaxClock: 'AEST' }, 'solarmax'],
    ['missed payment', { payment: { payOnTime: false } }, 'four4free'],
    ['declined control', { vpp: 'decline', retailerControl: 'decline' }, null],
  ] as const) {
    it('confines changes to applicable offers after ' + choice, () => {
      const c = buildCatalogue(at, inputs, [createCorrection()], aglRewards())
      const original = compareHome(c, createRequest())
      const edited = compareHome(c, createRequest(edit))
      for (const v of c.versions) {
        if (v.family === affected)
          assert.notDeepEqual(edited.versions[v.key], original.versions[v.key], v.planId)
        else assert.deepEqual(edited.versions[v.key], original.versions[v.key], v.planId)
      }
      assert.deepEqual(edited.quote, original.quote)
      assert.deepEqual(edited.free4, original.free4)
    })
  }
})
