import assert from 'node:assert/strict'
import { openRegion } from '../../src/home/regions.ts'
import { dailyProfile } from '../../src/home/pilot-daily.ts'
import { assembleAdelaide, buildRegionalRelease } from '../../src/ingest/regional-release.ts'
import { regionalSample } from '../../src/ingest/regional-reviews.ts'
import { canonical, hash } from '../../src/ingest/store.ts'
import { createCatalogue, input } from '../fixtures/catalogue.ts'
import { createRequest } from '../fixtures/home.ts'
import { aglRewards } from '../fixtures/offers/agl-rewards.ts'
import { solarMax } from '../fixtures/offers/solarmax.ts'
import { zerohero } from '../fixtures/offers/zerohero.ts'
import { dailyOffer, dailyFixtures } from '../fixtures/offers/daily.ts'
import { decimalNumber } from '../helpers/assertions.ts'

const network = 'SA Power Networks'
const planId = 'TEST1211111MRE1@EME'
const quote = aglRewards()
const hero = {
  version: createCatalogue(zerohero()).versions[0],
  sourceSha256: input(zerohero()).capture.sha256,
}
function recurring(lastUpdated, supply) {
  const offer = solarMax()
  Object.assign(offer.selection.scope, { planId, lastUpdated })
  offer.electricityContract.tariffPeriod[0].dailySupplyCharge = supply
  // Exercise the manual projection path. The historical adapter is revision-specific.
  const {
    capture,
    selection: { scope },
  } = input(offer)
  const key = hash(canonical([scope, capture.sha256]))
  return {
    version: {
      ...createCatalogue(solarMax()).versions[0],
      planId,
      lastUpdated,
      key,
      supplyAUD: supply,
    },
    sourceSha256: capture.sha256,
  }
}

function noon() {
  const previous = dailyOffer(dailyFixtures.globirdGeneral)
  const offer = dailyOffer({ ...dailyFixtures.globirdGeneral, planId: 'TEST2222222SRE1@EME' })
  const {
    capture,
    selection: { scope },
  } = input(offer)
  const key = hash(canonical([scope, capture.sha256]))
  return {
    version: { ...createCatalogue(previous).versions[0], planId: scope.planId, key },
    daily: { ...dailyProfile(previous.selection.scope), planId: scope.planId },
    sourceSha256: capture.sha256,
  }
}
const daily = noon()
const first = recurring('2026-12-29T00:00:00Z', '1.5636')
const second = recurring('2027-01-02T00:00:00Z', '1.3636')
const old = first.version.key
const key = second.version.key
const current = hero.version.key
const later = '2027-01-05T00:00:00Z'
const query = createRequest({
  at: '2026-12-30T05:00:00Z',
  current,
  lookup: { planId },
  starredKeys: [old, quote.key],
  keptKeys: [old],
  shortlistOnly: true,
  strategy: 'maximise-earnings',
  sort: 'annual',
  exportPair: [old, quote.key],
})
const saved = { ...query, at: later, current: old }
const inspect = {
  ...query,
  at: later,
  starredKeys: [key, quote.key],
  keptKeys: [key],
  exportPair: [key, quote.key],
}

// Independent of the incoming bytes, including for the failed refresh.
const expected = {
  '2026-12-29': '1112c2dd0b5b42a0927463992dfbc9284f5d83085c706b4fe3aca6ae985b5b31',
  '2026-12-30': '76c0ec135b4d7be82057d1948e2aa4f58ffa9a9834577b10a6f0f09427fb8e6f',
  '2027-01-03': '663ce1122eb1071d0ce962d4ff4895720c44bf1e99967aaeea7bd2b62b1fee80',
  '2027-01-04': 'a8ae3f6823efe2c5fdbf75b24b1746e859b9ac723a6157f47bd30cd7deeb7d22',
}
async function step(date, rows, queries) {
  const observedAt = date + 'T02:00:00Z'
  const data = assembleAdelaide(observedAt, rows, quote)
  const release = await buildRegionalRelease({
    ...regionalSample,
    ...data,
    generatedAt: date + 'T03:00:00Z',
    reviewAfter: date.startsWith('2026') ? later : '2027-01-12T00:00:00Z',
    termsSha256: expected[date],
  })
  return {
    manifest: release.manifest,
    raw: release.files[network],
    queries,
    ausgrid: release.files.Ausgrid,
  }
}

export async function adelaideCases() {
  const initial = await step('2026-12-29', [hero], [query])
  const added = await step(
    '2026-12-30',
    [hero, first, daily],
    [query, createRequest({ home: { solar: false }, at: query.at })],
  )
  const revised = await step('2027-01-03', [hero, second, daily], [saved, inspect])
  const bad = structuredClone(revised)
  const data = JSON.parse(bad.raw)
  const { catalogueId: _, ...content } = data.pilot
  content.versions[1].supplyAUD = '0.10'
  data.pilot.catalogueId = hash(canonical(content))
  bad.raw = JSON.stringify(data)
  bad.manifest.files.find((f) => f.distributor === network).sha256 = hash(bad.raw)
  bad.queries = [{ ...saved, freeHoursOnly: true }]
  const away = {
    manifest: revised.manifest,
    raw: revised.ausgrid,
    queries: [{ ...inspect, home: { ...inspect.home, postcode: '2000' } }],
  }
  const withdrawn = await step('2027-01-04', [hero], [{ ...inspect, current: key }])
  return [initial, added, bad, revised, away, { ...revised, queries: [inspect] }, withdrawn]
}

export async function checkAdelaide(steps, results) {
  const [initial, added, bad, revised, away, back, withdrawn] = steps
  await assert.rejects(openRegion(bad.manifest, bad.raw), /Unreviewed Adelaide terms/)
  assert.deepEqual(
    results.map((r) => r.error),
    [null, null, 'Error', null, null, null, null],
  )
  // Select the last good release explicitly for each set of Node expectations.
  for (const [i, step] of [initial, added, added, revised, away, back, withdrawn].entries()) {
    const compare = await openRegion(step.manifest, step.raw)
    assert.deepEqual(
      results[i].visits,
      steps[i].queries.map((q) => compare(q)),
    )
  }
  const [before, active, battery, stale, missing, updated, moved, returned, end] = results.flatMap(
    (r) => r.visits,
  )
  assert.deepEqual(before.comparison.lookup, [])
  assert.equal(before.comparison.filters.retained[0].status, 'unavailable')
  const comparison = active.comparison
  assert.deepEqual(comparison.lookup, [old])
  assert.deepEqual(comparison.recommendations.suggestedKeys, [old, quote.key])
  assert.equal(comparison.filters.groups.find((g) => g.plan === 'solarmax').keptKey, old)
  assert.deepEqual(comparison.comparison.picks.annual, [quote.key])
  assert.equal(decimalNumber(comparison.reference.savingsAUD[quote.key]).toFixed(2), '296.27')
  assert.equal(decimalNumber(comparison.crossovers.summer.crossingsKWh[0]).toFixed(2), '10.29')
  const noon = battery.comparison.versions[daily.version.key]
  assert.equal(noon.datedExamples.saturday.firstChargeKWh, '3.9')
  assert.equal(noon.gridPermission, 'unknown')
  assert.equal(active.freshness.stale, false)
  assert.deepEqual(stale.freshness, { ...active.freshness, stale: false })
  assert.equal(stale.sha256, active.sha256)
  assert.equal(stale.comparison.reference.status, 'indicative')
  assert.deepEqual(stale.comparison.filters.byKey[quote.key].reasons, ['no-free-hours'])
  assert.deepEqual(stale.comparison.recommendations.suggestedKeys, [])
  assert.deepEqual(missing.comparison.lookup, [key])
  assert.deepEqual(missing.comparison.reference, {
    key: old,
    status: 'held',
    reasons: ['missing-revision'],
  })
  assert.deepEqual(missing.comparison.filters.retained[0], {
    key: old,
    kept: true,
    starred: true,
    status: 'unavailable',
  })
  assert.deepEqual(missing.comparison.crossovers.summer, {
    status: 'held',
    reason: 'pair-unavailable',
  })
  assert.deepEqual(missing.comparison.recommendations.suggestedKeys, [quote.key])
  // Twenty cents less each day plus 10% uplift gives another $80.30 a year.
  const gain =
    decimalNumber(updated.comparison.reference.savingsAUD[key]) -
    decimalNumber(comparison.reference.savingsAUD[old])
  assert.equal(gain.toFixed(2), '80.30')
  assert.deepEqual(updated.comparison.comparison.picks.annual, [key])
  assert.equal(
    decimalNumber(updated.comparison.crossovers.summer.crossingsKWh[0]).toFixed(2),
    '11.71',
  )
  assert.equal(moved.comparison.coverage, 'dated')
  assert.deepEqual(
    moved.comparison.filters.retained.map((r) => r.status),
    ['unavailable', 'unavailable'],
  )
  assert.deepEqual(returned, updated)
  assert.deepEqual(end.comparison.lookup, [])
  assert.equal(end.comparison.versions[daily.version.key], undefined)
  assert.deepEqual(end.comparison.reference, { key, status: 'held', reasons: ['missing-revision'] })
  assert.deepEqual(end.comparison.recommendations.suggestedKeys, [quote.key])
}
