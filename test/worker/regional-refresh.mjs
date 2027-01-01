// One offline session. Only the synthetic test revision and its successor
// change. The same ID must not transfer a reference or star.
import assert from 'node:assert/strict'
import { openRegion } from '../../src/engine.ts'
import { buildRegionalRelease } from '../../src/ingest/regional-release.ts'
import { regionalSample } from '../../src/ingest/regional-reviews.ts'
import { hash } from '../../src/ingest/store.ts'
import { renewal, continuing, synthetic } from '../fixtures/regions.ts'

const key = synthetic.keys['2250']
const successor = {
  ...synthetic,
  lastUpdated: '2027-01-02T00:00:00Z',
  reviewedOn: '2027-01-02',
  effectiveFrom: '2027-01-03T00:00:00Z',
  sha256: '93dd6c72185bb7aca34ed6ce328b53ed623db638f0f7ddc909b398aae04e0ecd',
  keys: { 2250: '7e87e1e0a2d71ea85c70401b9cdcc70bb500134be709b56209b21a929ae2c490' },
}
const visit = {
  at: '2026-12-30T00:00:00Z',
  home: { postcode: '2250', solar: false, battery: true },
  lookup: { planId: synthetic.planId },
}
const saved = { ...visit, current: key, starredKeys: [key] }
const later = { ...saved, at: '2027-01-04T00:00:00Z' }

async function step(inputs, query) {
  const { manifest, files } = await buildRegionalRelease(inputs)
  return { manifest, raw: files.Ausgrid, query }
}

export async function refreshCases() {
  const added = await step(
    {
      ...regionalSample,
      reviews: [...regionalSample.reviews, synthetic],
      observedAt: '2026-12-29T02:00:00Z',
      generatedAt: '2026-12-29T03:00:00Z',
      reviewAfter: later.at,
    },
    saved,
  )
  const next = {
    ...regionalSample,
    reviews: [...regionalSample.reviews, successor],
    observedAt: '2027-01-03T02:00:00Z',
    generatedAt: '2027-01-03T03:00:00Z',
    reviewAfter: '2027-01-10T00:00:00Z',
  }
  const withdrawn = await step(next, later)
  // A correctly hashed refresh still cannot price a missing unit.
  const bad = structuredClone(withdrawn)
  const data = JSON.parse(bad.raw)
  data.reviews.at(-1).window.unit = null
  bad.raw = JSON.stringify(data)
  bad.manifest.files.find((f) => f.distributor === 'Ausgrid').sha256 = hash(bad.raw)
  bad.query.gridCharging = 'decline'
  const locations = [...next.locations, { postcode: '9999', networks: ['Example network'] }]
  const mapped = await step({ ...next, locations }, later)
  assert.equal(mapped.raw, withdrawn.raw)
  const june = await step(
    {
      ...regionalSample,
      reviews: [continuing],
      generatedAt: '2027-06-25T00:00:00Z',
      reviewAfter: '2027-07-25T00:00:00Z',
    },
    { ...saved, current: renewal.key, at: '2027-06-30T13:59:59.999Z' },
  )
  const july = { ...saved, current: renewal.key, at: '2027-06-30T14:00:00Z' }
  const failed = { ...june, raw: june.raw + ' ', query: july }
  const renewed = await step(
    {
      ...regionalSample,
      reviews: [continuing],
      generatedAt: '2027-07-02T00:00:00Z',
      reviewAfter: '2027-08-02T00:00:00Z',
      successors: [renewal],
    },
    { ...saved, current: renewal.key, at: '2027-07-02T01:00:00Z' },
  )
  return [await step(regionalSample, visit), added, bad, withdrawn, mapped, june, failed, renewed]
}

export async function checkRefresh(cases, results) {
  const [initial, added, bad, withdrawn, mapped, june, failed, renewed] = cases
  const compare = async ({ manifest, raw }, query) => {
    const local = await openRegion(manifest, raw)
    return local(query, 'Ausgrid')
  }
  await assert.rejects(openRegion(bad.manifest, bad.raw), /unit/)
  const expected = [
    await compare(initial, visit),
    await compare(added, saved),
    await compare(added, bad.query),
    await compare(withdrawn, later),
    await compare(mapped, later),
    await compare(june, june.query),
    await compare(june, failed.query),
    await compare(renewed, renewed.query),
  ]
  assert.deepEqual(
    results.map((r) => r.result),
    expected,
  )
  assert.deepEqual(
    results.map((r) => r.error),
    [null, null, 'ZodError', null, null, null, 'Error', null],
  )
  for (const row of results) {
    assert.deepEqual(row.split, { status: 'choose-network', networks: ['Ausgrid', 'Endeavour'] })
    assert.equal(row.neighbour.status, 'no-reviewed-plans')
  }
  assert.equal(results[3].location.status, 'unsupported')
  assert.deepEqual(results[4].location, {
    status: 'no-reviewed-plans',
    distributor: 'Example network',
  })
  assert.deepEqual(results[3].result, results[4].result)

  const [lastDay, held, covered] = results.slice(5).map((r) => r.result)
  assert.equal(lastDay.regulation[renewal.key].window.dailyKWh, 24)
  assert.equal(held.regulation[renewal.key].window, null)
  assert.equal(held.regulation[renewal.key].historicalExamples, true)
  assert.equal(held.freshness.stale, false)
  assert.equal(held.sources[renewal.key].stale, false)
  assert.deepEqual(held.sources[renewal.key].observedAt, covered.sources[renewal.key].observedAt)
  assert.equal(covered.regulation[renewal.key].window.dailyKWh, 30)
  assert.deepEqual(
    covered.comparison.versions[renewal.key].datedExamples,
    lastDay.comparison.versions[renewal.key].datedExamples,
  )
  assert.equal(covered.comparison.versions[renewal.key].gridPermission, 'unknown')
  const [before, active, retained, after] = results.map((r) => r.result)
  assert.deepEqual(before.comparison.lookup, [])
  assert.deepEqual(active.comparison.lookup, [key])
  assert.deepEqual(active.comparison.reference, { key, status: 'held', reasons: ['dated-example'] })
  const timer = active.comparison.versions[key]
  assert.equal(timer.gridPermission, 'unknown')
  assert.equal(timer.eligibility, 'needs-confirmation')
  const day = timer.datedExamples.june
  assert.equal(day.charging.conditional.firstChargeKWh, '3.9')
  assert.equal(day.noonTimer.conditional.firstChargeKWh, '2.6')
  assert.equal(active.freshness.stale, false)
  assert.deepEqual(retained.freshness, { ...active.freshness, stale: false })
  assert.equal(retained.sha256, active.sha256)
  const edited = retained.comparison.versions[key].datedExamples.june
  assert.equal(edited.charging.conditional.firstChargeKWh, '0')
  assert.equal(edited.charging.conditional.firstHouseKWh, '14.1')
  assert.equal(after.comparison.versions[key], undefined)
  assert.deepEqual(after.comparison.lookup, [successor.keys['2250']])
  assert.deepEqual(after.comparison.reference, {
    key,
    status: 'held',
    reasons: ['missing-revision'],
  })
  assert.deepEqual(after.comparison.filters.retained, [
    { key, kept: false, starred: true, status: 'unavailable' },
  ])
  assert.deepEqual(after.comparison.recommendations.suggestedKeys, [])
}
