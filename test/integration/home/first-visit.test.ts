import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { compareHome } from '../../../src/engine.ts'
import { buildCatalogue } from '../../../src/ingest/catalogue.ts'
import {
  archivedInputs,
  studyDatedInputs,
  studySubscriptionInputs,
} from '../../fixtures/archived.ts'
import { at, createRequest } from '../../fixtures/home.ts'
import { aglRewards } from '../../fixtures/offers/agl-rewards.ts'
import { createCorrection } from '../../fixtures/pilot.ts'

describe('First visit with the test credit correction and supplementary quote', () => {
  // With both systems, the battery needs 12 / 0.95² kWh of input less 3.9 kWh of solar.
  // Without solar, 4.7 kW of heating leaves 1.3 kW for three hours.
  for (const [name, solar, battery, pick, refill, quoteHolds] of [
    ['both systems', true, true, 'OVO704475MRE26@EME', '9.396398891967', []],
    ['battery only', false, true, 'OVO704475MRE26@EME', '3.9', ['access-without-solar']],
    ['solar only', true, false, 'OVO704473MRE26@EME', '0', ['requires-battery']],
    [
      'neither system',
      false,
      false,
      'OVO704473MRE26@EME',
      '0',
      ['requires-battery', 'access-without-solar'],
    ],
  ] as const) {
    it(name + ' keeps the Free 4 choice separate from quote access and disputed charging', () => {
      const catalogue = buildCatalogue(
        at,
        [...archivedInputs(), ...studyDatedInputs(), ...studySubscriptionInputs()],
        [createCorrection()],
        aglRewards(),
      )
      const result = compareHome(catalogue, createRequest({ home: { solar, battery } }))

      assert.equal(result.free4.period, 'annual')
      assert.deepEqual(
        result.free4.keys.map((key) => result.versions[key]!.facts.planId),
        [pick],
      )
      const quote = result.quote?.annualAUD
      if (quoteHolds.length) assert.deepEqual(quote, { status: 'held', reasons: quoteHolds })
      else assert.equal(quote?.status, 'indicative')

      const charging = (planId: string) => {
        const matches = Object.values(result.versions).filter((v) => v.facts.planId === planId)
        assert.equal(matches.length, 1, planId)
        const [row] = matches
        assert.ok(row && 'datedExamples' in row && row.exampleKind === 'charging')
        return row
      }
      const standing = charging('OVO1110158SRE3@EME')
      assert.ok(standing.checks.includes('missing-excess-price'))
      const ovo = standing.datedExamples.saturday
      assert.equal(ovo.status, 'indicative')
      assert.equal(ovo.firstChargeKWh, refill)
      assert.equal(ovo.permission, 'unknown')
      const disputed = charging('GLO1176090MRE3@EME').datedExamples.saturday
      assert.equal(disputed.status, 'held')
      assert.equal(disputed.reason, 'conflicting-hours')
      assert.ok(!('firstChargeKWh' in disputed))
    })
  }
})
