import { assembleAdelaide } from '../../../src/ingest/regional-release.ts'
import { buildCatalogue } from '../../../src/ingest/catalogue.ts'
import { aglRewards } from '../../fixtures/offers/agl-rewards.ts'
import { flowEV } from '../../fixtures/offers/flow.ts'
import { at } from '../../fixtures/home.ts'
import { decimalNumber } from '../../helpers/assertions.ts'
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

it('never gives a changed quote the original supplementary reference', async () => {
  const { key, ...originalTerms } = aglRewards()
  const terms = { ...originalTerms, supplyAUD: '1.94603' }
  const releaseFor = (quoteKey: string) => {
    const data = assembleAdelaide(at, [], { key: quoteKey, ...terms })
    return buildRegionalRelease({
      ...regionalSample,
      ...data,
      termsSha256: hash(canonical([data.pilot.catalogueId, []])),
    })
  }
  await assert.rejects(releaseFor(key), /quote key mismatch/)
  const next = hash(canonical(terms))
  const { manifest, files } = await releaseFor(next)
  const compare = await openRegion(manifest, files['SA Power Networks']!)
  const result = compare(createRequest({ current: key })).comparison
  assert.equal(result.coverage, 'pilot')
  assert.deepEqual(result.reference, { key, status: 'held', reasons: ['missing-revision'] })
  assert.equal(result.quote?.facts.key, next)
  const current = compare(createRequest({ current: next })).comparison.reference
  assert.equal(current?.status, 'indicative')
  const original = compareHome(
    buildCatalogue(at, [], [], aglRewards()),
    createRequest({ current: key }),
  ).reference
  assert.equal(original?.status, 'indicative')
  // Twenty cents more supply per day, quoted GST inclusive.
  assert.equal(
    (decimalNumber(current.annualAUD) - decimalNumber(original.annualAUD)).toFixed(2),
    '73.00',
  )
})

it('keeps the access restrictions on a familiar new Flow EV revision and isolates later edits', async () => {
  const original = createCatalogue(flowEV('single'))
  const v = original.versions[0]!
  const scope = {
    endpoint: v.endpoint,
    distributor: original.distributor,
    postcode: original.postcode,
    planId: 'TEST777MRE1@EME',
    lastUpdated: '2026-12-24T00:00:00Z',
  }
  const sourceSha256 = hash('synthetic EV revision')
  const key = hash(canonical([scope, sourceSha256]))
  const version = { ...v, planId: scope.planId, lastUpdated: scope.lastUpdated, key }
  const data = assembleAdelaide(at, [{ version, sourceSha256 }])
  const { manifest, files } = await buildRegionalRelease({
    ...regionalSample,
    ...data,
    termsSha256: hash(canonical([data.pilot.catalogueId, []])),
  })
  const compare = await openRegion(manifest, files['SA Power Networks']!)
  const query = createRequest({ usage: 'any', home: { solar: false } })
  const read = () => compare(query).comparison.versions[key]!
  const row = read()
  assert.ok(row.checks.includes('requires-ev'))
  assert.ok(row.checks.includes('closed-to-new-customers'))
  assert.ok('exclusions' in row)
  assert.deepEqual(row.exclusions, ['requires-solar'])
  row.facts.planId = 'EDIT@EME'
  assert.equal(read().facts.planId, scope.planId)
})
