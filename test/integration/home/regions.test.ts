import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { canonical, hash } from '../../../src/ingest/store.ts'
import { compareHome, openRegion, resolveRegion } from '../../../src/engine.ts'
import { buildRegionalRelease, assembleAdelaide } from '../../../src/ingest/regional-release.ts'
import { regionalSample } from '../../../src/ingest/regional-reviews.ts'
import { createCatalogue, input } from '../../fixtures/catalogue.ts'
import { dodo } from '../../fixtures/offers/dodo.ts'
import { buildCatalogue } from '../../../src/ingest/catalogue.ts'
import {
  archivedInputs,
  studyDatedInputs,
  studySubscriptionInputs,
} from '../../fixtures/archived.ts'
import { at, createRequest } from '../../fixtures/home.ts'
import { createCorrection } from '../../fixtures/pilot.ts'
import { aglRewards } from '../../fixtures/offers/agl-rewards.ts'
import { sampleRelease, renewal } from '../../fixtures/regions.ts'
import { decimalNumber } from '../../helpers/assertions.ts'

const pilot = buildCatalogue(
  at,
  [...archivedInputs(), ...studyDatedInputs(), ...studySubscriptionInputs()],
  [createCorrection()],
  aglRewards(),
)
const { manifest, files } = await sampleRelease(pilot)
const adelaide = await openRegion(manifest, files['SA Power Networks']!)
const sydney = await openRegion(manifest, files['Ausgrid']!)
const visit = '2026-12-29T00:00:00Z'

describe('First visits through the static contract', () => {
  for (const [name, solar, battery, suggestions, annual] of [
    ['both', true, true, 9, 6],
    ['battery', false, true, 6, 4],
    ['solar', true, false, 5, 4],
    ['neither', false, false, 4, 4],
  ] as const) {
    it(name + ' retains the complete Adelaide journey including every held revision', () => {
      const query = createRequest({ home: { solar, battery } })
      const result = adelaide(query).comparison
      assert.deepEqual(result, compareHome(pilot, query))
      assert.equal(Object.keys(result.versions).length, 92)
      assert.equal(result.recommendations.suggestedKeys.length, suggestions)
      assert.equal(result.comparison.comparableKeys.length, annual)
    })
    for (const [postcode, network, planId, withSolar, solarHouse] of [
      ['2000', 'Ausgrid', 'COV1117995SRE2@EME', '9.136398891967', '1.62'],
      ['3075', 'AusNet Services (electricity)', 'ENG799830SR@VEC', '10.316398891967', '5.16'],
      ['4000', 'Energex', 'COV1117998SRE2@EME', '0', '0'],
    ] as const) {
      it(network + ' · ' + name + ' receives only the supported June example', async () => {
        const route = resolveRegion(manifest, postcode)
        assert.equal(route.status, 'available')
        assert.equal(route.distributor, network)
        const compare = await openRegion(manifest, files[network]!)
        const query = { at: visit, home: { postcode, solar, battery } }
        const result = compare(query).comparison
        assert.equal(result.coverage, 'dated')
        assert.equal(result.emptyReason, null)
        assert.equal(result.assumptions.solarKW, solar ? 10 : 0)
        assert.equal(result.assumptions.usableKWh, battery ? 32 : 0)
        assert.equal(result.assumptions.strategy, battery ? 'balanced' : null)
        assert.deepEqual(result.explanations.tracks, solar ? ['buy', 'sell'] : ['buy'])
        assert.equal(result.reference, null)
        assert.deepEqual(result.recommendations.suggestedKeys, [])
        assert.equal(result.comparison.picks, null)
        const row = Object.values(result.versions).find((r) => r.facts.planId === planId)
        assert.ok(row)
        assert.equal(row.gridPermission, 'unknown')
        assert.equal(row.storedExportPermission, 'unknown')
        assert.equal(row.eligibility, 'needs-confirmation')
        assert.ok(row.checks.includes('smart-meter'))
        const day = row.datedExamples.june
        assert.equal(day.status, 'indicative')
        const split = day.charging.conditional
        assert.ok(split)
        assert.equal(split.firstHouseKWh, solar ? solarHouse : '14.1')
        const expected = solar ? withSolar : '3.9'
        assert.equal(split.firstChargeKWh, battery ? expected : '0')
      })
    }
  }
})

it('keeps market and standing evidence separate even with a veto and a free-hours filter', async () => {
  const compare = await openRegion(manifest, files['AusNet Services (electricity)']!)
  const query = createRequest({
    at: visit,
    home: { postcode: '3075', solar: false },
    gridCharging: 'decline',
    freeHoursOnly: true,
    lookup: { planId: 'GLO803630MR@VEC' },
  })
  const result = compare(query).comparison
  assert.equal(result.coverage, 'dated')
  const key = result.lookup?.[0]
  assert.ok(key)
  const market = result.versions[key]!
  assert.equal(market.facts.window.unitPrice, '0.000001')
  assert.equal(market.facts.exportAUDPerKWh, null)
  assert.equal(market.datedExamples.june.status, 'physical-only')
  assert.equal(market.datedExamples.june.charging.conditional, null)
  const standing = Object.values(result.versions).find((r) => r.facts.offerType === 'STANDING')!
  const day = standing.datedExamples.june
  assert.equal(day.status, 'indicative')
  assert.equal(day.charging.conditional?.firstHouseKWh, '14.1')
  assert.equal(day.charging.conditional?.firstChargeKWh, '0')
  assert.deepEqual(compare({ ...query, current: key }).comparison.reference, {
    key,
    status: 'held',
    reasons: ['dated-example'],
  })
})

it('never substitutes a new postcode key for the same named version on the same network', () => {
  const query = createRequest({
    at: visit,
    home: { postcode: '2000' },
    lookup: { planId: 'COV1117995SRE2@EME' },
  })
  const current = sydney(query).comparison.lookup?.[0]
  assert.ok(current)
  const moved = { ...query, current, home: { ...query.home, postcode: '2250' } }
  const result = sydney(moved, 'Ausgrid').comparison
  assert.equal(result.lookup?.length, 1)
  assert.notEqual(result.lookup?.[0], current)
  assert.deepEqual(result.reference, {
    key: current,
    status: 'held',
    reasons: ['missing-revision'],
  })
  assert.equal(resolveRegion(manifest, '2250', 'Endeavour').status, 'no-reviewed-plans')
  assert.throws(() => sydney(moved, 'Endeavour'), /network/i)
})

it('restores the exact pin, savings, kept version, stars and crossover only on return to Adelaide', () => {
  const find = (planId: string) =>
    adelaide(createRequest({ lookup: { planId } })).comparison.lookup![0]!
  const current = find('GLO1127666MRE2@EME')
  const solar = find('COV1117616MRE3@EME')
  const quote = 'agl-battery-rewards-5000'
  const query = createRequest({
    current,
    keptKeys: [solar],
    starredKeys: [solar, quote],
    shortlistOnly: true,
    sort: 'annual',
    strategy: 'maximise-earnings',
    exportPair: [solar, quote],
  })
  const first = adelaide(query).comparison
  assert.equal(first.reference?.status, 'indicative')
  assert.equal(decimalNumber(first.reference.savingsAUD[quote]).toFixed(2), '296.27')
  assert.deepEqual(first.comparison.displayKeys, [current, quote, solar])
  assert.equal(first.crossovers.summer.status, 'indicative')
  assert.equal(decimalNumber(first.crossovers.summer.crossingsKWh[0]).toFixed(2), '10.29')
  const away = sydney({ ...query, home: { ...query.home, postcode: '2000' } }).comparison
  assert.deepEqual(away.reference, { key: current, status: 'held', reasons: ['missing-revision'] })
  assert.deepEqual(
    away.filters.retained.map((r) => r.status),
    ['unavailable', 'unavailable'],
  )
  assert.deepEqual(away.comparison.comparableKeys, [])
  assert.deepEqual(away.crossovers.summer, { status: 'held', reason: 'pair-unavailable' })
  assert.deepEqual(adelaide(query).comparison, first)
})

it('explains the original export dates and keeps missing Victorian credit units distinct from zero', async () => {
  const result = sydney(createRequest({ home: { postcode: '2000' } })).comparison
  assert.equal(result.coverage, 'dated')
  const covau = Object.values(result.versions).find((r) => r.facts.endpoint === 'covau')!
  assert.deepEqual(covau.facts.exportDates, { from: '2026-07-01', through: '2030-06-30' })
  assert.equal(covau.facts.exportAUDPerKWh, '0.00')
  assert.equal(covau.directExportPermission, 'unknown')
  const melbourne = await openRegion(manifest, files['AusNet Services (electricity)']!)
  const example = melbourne(createRequest({ home: { postcode: '3075' } })).comparison
  assert.equal(example.coverage, 'dated')
  const engie = Object.values(example.versions).find((r) => r.facts.endpoint === 'engie')!
  assert.equal(engie.facts.exportAUDPerKWh, null)
  assert.equal(engie.facts.listedExportUnitPrice, '0.01')
  assert.ok(engie.checks.includes('remotely-read-meter'))
})

it('rejects a rehashed SA file with a stale pilot ID or mismatched observation', async () => {
  const distributor = 'SA Power Networks'
  await assert.rejects(
    sampleRelease({ ...pilot, catalogueId: 'f'.repeat(64) }),
    /Pilot catalogue mismatch/,
  )
  const raw = JSON.stringify({
    ...JSON.parse(files[distributor]!),
    observedAt: manifest.generatedAt,
  })
  const changed = structuredClone(manifest)
  changed.files.find((f) => f.distributor === distributor)!.sha256 = hash(raw)
  await assert.rejects(openRegion(changed, raw), /Observation mismatch/)
})

describe('Adelaide refresh with recomputed transport and catalogue hashes', () => {
  for (const [name, family, change, reason] of [
    ['removed equipment condition', 'flow-sale', { requires: [] }, /Invalid input/],
    [
      'invented annual adjustment price',
      'happy-hour',
      { purchases: { peak: '0.52' } },
      /Invalid input/,
    ],
    [
      'valid but unreviewed import model',
      'happy-hour',
      { usage: 'SINGLE_RATE' },
      /Unreviewed Adelaide terms/,
    ],
    ['general to separate circuit', 'dodo', { controlledLoad: true }, /Invalid input/],
    ['changed household price', 'solarmax', { supplyAUD: '0.1' }, /Unreviewed Adelaide terms/],
    [
      'new eligibility limit',
      'origin',
      { inverterOrExportLimitKW: 90 },
      /Unreviewed Adelaide terms/,
    ],
    [
      'unverified participation',
      'zerohero',
      { vpp: { participation: 'not-indicated' } },
      /Invalid input/,
    ],
    ['private review notes', 'daily-24kWh', { approval: 'private' }, /approval/],
    [
      'new update with the earlier source key',
      'agl-standing',
      { lastUpdated: '2026-12-10T14:00:00Z' },
      /key mismatch/,
    ],
    ['future revision', 'radian', { lastUpdated: '2026-12-28T00:00:00Z' }, /after observation/],
    [
      'changed home business restriction',
      'seasonal-timer',
      { homeBusinessOnly: true },
      /Unreviewed Adelaide terms/,
    ],
    ['unsupported EASYEV endpoint', 'easyev', { endpoint: 'dodo' }, /Invalid input/],
    ['unreviewed sibling circuit', 'evmax', { controlledLoad: true }, /Invalid input/],
    [
      'subscription turned into fixed purchases',
      'managed-subscription',
      { family: 'anytime' },
      /Invalid input/,
    ],
  ] as const)
    it('rejects ' + name, async () => {
      const index = structuredClone(manifest)
      const data = JSON.parse(files['SA Power Networks']!)
      const { catalogueId, ...content } = data.pilot
      const row = content.versions.find((v: { family: string }) => v.family === family)
      Object.assign(row, change)
      data.pilot.catalogueId = hash(canonical(content))
      assert.notEqual(data.pilot.catalogueId, catalogueId)
      const raw = JSON.stringify(data)
      index.files.find((f) => f.distributor === 'SA Power Networks')!.sha256 = hash(raw)
      await assert.rejects(openRegion(index, raw), reason)
    })
})

it('ends the regulated Adelaide day half an hour after Sydney and rejects an unapproved extension', async () => {
  const current = adelaide(createRequest({ lookup: { planId: 'COV1117999SRE1@EME' } })).comparison
    .lookup?.[0]
  assert.ok(current)
  const june = adelaide(createRequest({ at: '2027-06-30T14:29:59.999Z' }))
  assert.deepEqual(june.regulation[current]?.window, {
    clock: 'LOCAL',
    from: '12:00',
    until: '15:00',
    dailyKWh: 24,
  })
  const july = adelaide(createRequest({ at: '2027-06-30T14:30:00Z' }))
  assert.equal(july.regulation[current]?.window, null)
  assert.equal(july.regulation[current]?.historicalExamples, true)
  assert.deepEqual(july.comparison.versions[current], june.comparison.versions[current])
  const network = 'SA Power Networks'
  const data = JSON.parse(files[network]!)
  data.successors = [
    { ...renewal, key: current, reviewedAt: manifest.generatedAt, from: '12:00', until: '15:00' },
  ]
  const changed = structuredClone(manifest)
  const raw = JSON.stringify(data)
  changed.files.find((f) => f.distributor === network)!.sha256 = hash(raw)
  await assert.rejects(openRegion(changed, raw), /Unreviewed Adelaide terms/)
})

it('can inspect a reviewed smaller Dodo tier regionally without extending the uplift for a year', async () => {
  const version = createCatalogue(dodo()).versions[0]!
  assert.equal(version.family, 'dodo')
  assert.equal(version.freeWindow?.listedDailyKWh, 24)
  version.freeWindow!.listedDailyKWh = 2
  const sa = assembleAdelaide(at, [{ version, sourceSha256: input(dodo()).capture.sha256 }])
  const release = await buildRegionalRelease({
    ...regionalSample,
    reviews: [],
    ...sa,
    termsSha256: hash(canonical([sa.pilot.catalogueId, []])),
  })
  const compare = await openRegion(release.manifest, release.files['SA Power Networks']!)
  const result = compare(createRequest({ at: '2027-01-01T00:00:00Z', home: { solar: false } }))
  assert.equal(result.regulation[version.key]?.window?.dailyKWh, 24)
  const row = result.comparison.versions[version.key]!
  assert.ok('annualAUD' in row)
  assert.deepEqual(row.annualAUD, { status: 'held', reasons: ['solar-sharer-end'] })
  assert.equal(result.comparison.comparison.comparableKeys.length, 0)
})
