import assert from 'node:assert/strict'
import { it } from 'node:test'
import { compareHome, openRegion } from '../../../src/engine.ts'
import { canonical, hash } from '../../../src/ingest/store.ts'
import { buildRegionalRelease } from '../../../src/ingest/regional-release.ts'
import { regionalSample } from '../../../src/ingest/regional-reviews.ts'
import { createCatalogue } from '../../fixtures/catalogue.ts'
import { createRequest } from '../../fixtures/home.ts'
import { dailyFixtures, dailyOffer } from '../../fixtures/offers/daily.ts'

function addition() {
  const original = createCatalogue(dailyOffer(dailyFixtures.globirdGeneral))
  const { catalogueId: _, ...content } = original
  const row = content.versions[0]!
  assert.equal(row.family, 'daily-24kWh')
  const planId = 'TEST1111111SRE1@EME'
  const lastUpdated = '2026-12-20T00:00:00Z'
  const { distributor, postcode } = content
  const scope = { distributor, postcode, endpoint: 'globird', planId, lastUpdated }
  const source = hash('synthetic noon listing')
  Object.assign(row, { planId, lastUpdated, key: hash(canonical([scope, source])) })
  const pilot = { ...content, catalogueId: hash(canonical(content)) }
  const daily = [
    {
      endpoint: 'globird',
      planId,
      lastUpdated,
      offerType: 'STANDING',
      effectiveFrom: '2026-07-03T00:00:00.000Z',
      effectiveTo: '2027-06-30T00:00:00.000Z',
      clock: 'LOCAL',
      season: { from: '07-01', through: '06-30' },
      controlledLoadTypes: [],
      meterTypes: ['Type 4'],
      tail: '0.178756',
      checks: ['type-4-meter', 'offer-end'],
    },
  ] as const
  return {
    pilot,
    sources: [source],
    daily,
    termsSha256: hash(canonical([pilot.catalogueId, daily])),
  }
}

it('adds a reviewed noon tier through the regional loader without extending the direct pilot', async () => {
  const additionData = addition()
  const query = createRequest({ home: { solar: false } })
  assert.throws(() => compareHome(additionData.pilot, query), { name: 'ZodError' })
  const { manifest, files } = await buildRegionalRelease({ ...regionalSample, ...additionData })
  const compare = await openRegion(manifest, files['SA Power Networks']!)
  const result = compare(query).comparison
  assert.equal(result.coverage, 'pilot')
  const row = result.versions[additionData.pilot.versions[0]!.key]!
  assert.ok('exampleKind' in row && row.exampleKind === 'charging')
  assert.ok(row.checks.includes('type-4-meter'))
  const day = row.datedExamples.saturday
  assert.equal(day.status, 'indicative')
  assert.equal(day.firstHouseKWh, '14.1')
  assert.equal(day.firstChargeKWh, '3.9')
  assert.equal(row.gridPermission, 'unknown')
})
