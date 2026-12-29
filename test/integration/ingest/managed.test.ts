import { openRegion, compareHome } from '../../../src/engine.ts'
import { canonical, hash } from '../../../src/ingest/store.ts'
import { buildRegionalRelease } from '../../../src/ingest/regional-release.ts'
import { regionalSample } from '../../../src/ingest/regional-reviews.ts'
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { record } from '../../../src/ingest/history.ts'
import { managedRegion, managedBuild, receipt } from '../../../src/ingest/managed.ts'
import { refresh } from '../../../src/ingest/snapshot.ts'
import { createTempDirectory } from '../../helpers/temp-directory.ts'
import { exercise } from '../../fixtures/decision.ts'
import { input } from '../../fixtures/catalogue.ts'
import { versions } from '../../fixtures/pilot.ts'
import { at, createRequest } from '../../fixtures/home.ts'

const initial = '2026-11-30T00:00:00.000Z'
const selection = versions()[0].selection
async function collect(
  root: string,
  source: ReturnType<typeof input> | 'failed' | null,
  time = initial,
) {
  return refresh({
    root,
    endpoints: ['ovo-energy'],
    delayMs: 0,
    force: true,
    now: () => new Date(time),
    reader: async (spec) => {
      if (source === 'failed') throw Error('Offline')
      if (spec.version === 3) {
        assert.ok(source)
        return source.capture.raw
      }
      const plans = source ? [source.capture.listing] : []
      return Buffer.from(
        JSON.stringify({ data: { plans }, meta: { totalRecords: plans.length, totalPages: 1 } }),
      )
    },
  })
}
describe('Private review across collections', () => {
  it('changes the release but keeps the exact pin and keeps review material private', async (t) => {
    const root = createTempDirectory(t)
    const source = input(versions()[0])
    const d = exercise(root)
    await collect(root, source)
    const before = await managedBuild(root, [selection], at)
    const revision = await record(root, d)
    const after = await managedBuild(root, [selection], at)
    assert.equal(after.revision, revision)
    assert.notEqual(before.catalogue?.catalogueId, after.catalogue?.catalogueId)
    assert.equal(before.catalogue?.versions[0]?.key, after.catalogue?.versions[0]?.key)
    assert.equal(after.catalogue?.versions[0]?.retailer.basis, 'corrected')
    assert.doesNotMatch(
      JSON.stringify(after.catalogue),
      /two cents|reviewer|proposal|citation|sha256|test-only/,
    )
    const row = receipt(root, after.receipt).reports[0]
    assert.equal(row.current.sha256, d.sha256)
    assert.equal(row.approval.original[0].through, '2024-06-30')
    assert.equal(row.approval.proposal, 'Use two cents')
    assert.deepEqual(row.approval.citations, d.citations)
    assert.deepEqual(row.effective, d.value)
    assert.deepEqual(receipt(root, before.receipt).catalogue, before.catalogue)
  })
  it('reports a contradiction and uses the refreshed price at expiry', async (t) => {
    const root = createTempDirectory(t)
    const d = exercise(root)
    await record(root, d)
    const changed = versions()[0]
    changed.electricityContract.solarFeedInTariff[0]!.singleTariff.rates[0]!.unitPrice = '0.09'
    await collect(root, input(changed), at)
    const current = await managedBuild(root, [selection], at)
    assert.equal(current.reports[0]?.status, 'conflict')
    assert.deepEqual(current.catalogue?.versions[0]?.retailer, d.value)
    const expired = await managedBuild(root, [selection], d.expires)
    assert.equal(expired.reports[0]?.status, 'source')
    assert.deepEqual(expired.catalogue?.versions[0]?.retailer, {
      basis: 'listed',
      audPerKWh: '0.09',
      applies: { from: '2023-07-01', through: '2024-06-30' },
    })
  })
  it('preserves the last good capture on failure and removes it only on complete withdrawal', async (t) => {
    const root = createTempDirectory(t)
    await collect(root, input(versions()[0]))
    await record(root, exercise(root))
    const before = await managedBuild(root, [selection], at)
    await collect(root, 'failed', at)
    const stale = await managedBuild(root, [selection], at)
    assert.match(stale.reports[0]?.error ?? '', /Offline/)
    assert.equal(stale.catalogue?.observedAt, initial)
    assert.deepEqual(stale.catalogue, before.catalogue)
    await collect(root, null, at)
    const withdrawn = await managedBuild(root, [selection], at)
    assert.equal(withdrawn.reports[0]?.status, 'withdrawn')
    assert.equal(withdrawn.catalogue, null)
    assert.deepEqual(receipt(root, before.receipt).catalogue, before.catalogue)
  })
  it('flags a new revision and requires a fresh selection and approval', async (t) => {
    const root = createTempDirectory(t)
    await record(root, exercise(root))
    const changed = versions()[0]
    changed.selection.scope.lastUpdated = '2026-12-04T00:00:00Z'
    await collect(root, input(changed), at)
    const old = await managedBuild(root, [selection], at)
    assert.equal(old.reports[0]?.status, 'new-revision')
    assert.equal(old.catalogue, null)
    const next = await managedBuild(root, [changed.selection], at)
    assert.equal(next.catalogue?.versions[0]?.retailer.basis, 'listed')
  })
})

it('rechecks a retained Free 4 pin offline at credit expiry and loses it on confirmed withdrawal', async (t) => {
  const root = createTempDirectory(t)
  const d = exercise(root)
  await record(root, d)
  await collect(root, input(versions()[0]), at)
  await collect(root, 'failed', '2026-12-27T00:00:00Z')
  const generatedAt = '2026-12-28T00:00:00Z'
  const preview = await managedBuild(root, [selection], generatedAt)
  const { catalogue: pilot, releaseEvidence } = preview
  assert.ok(pilot && releaseEvidence)
  const key = pilot.versions[0]!.key
  const release = await buildRegionalRelease({
    ...regionalSample,
    reviews: [],
    generatedAt,
    reviewAfter: '2027-01-28T00:00:00Z',
    pilot,
    daily: [],
    ...releaseEvidence,
    termsSha256: hash(canonical([pilot.catalogueId, [], releaseEvidence.creditReviews])),
  })
  const raw = release.files[pilot.distributor]!
  assert.doesNotMatch(raw, /private reviewer|test-only|two cents|citation|Offline/)
  const compare = await openRegion(release.manifest, raw)
  const query = createRequest({
    current: key,
    home: { battery: false },
    at: '2026-12-31T23:59:59.999Z',
  })
  const before = compare(query)
  assert.equal(before.sources[key]?.failed, true)
  assert.equal(before.sources[key]?.observedAt, new Date(at).toISOString())
  assert.equal(before.comparison.reference?.status, 'indicative')
  const expired = compare({ ...query, at: d.expires })
  assert.equal(expired.freshness.stale, false)
  assert.equal(expired.creditReviews[0]?.active, false)
  assert.deepEqual(expired.comparison.reference, {
    key,
    status: 'held',
    reasons: ['retailer-applicability'],
  })
  const battery = compare(createRequest({ at: d.expires, current: key, home: { solar: false } }))
  assert.equal(battery.comparison.reference?.status, 'indicative')
  const changed = JSON.parse(raw)
  changed.creditReviews[0].until = '2027-02-01T00:00:00Z'
  const altered = JSON.stringify(changed)
  release.manifest.files[0]!.sha256 = hash(altered)
  await assert.rejects(openRegion(release.manifest, altered), /Unreviewed Adelaide terms/)
  assert.deepEqual(compare(query), before)
  const sibling = versions()[2]
  const withdrawn = await collect(root, input(sibling), d.expires)
  assert.deepEqual(withdrawn.data.retailers['ovo-energy']?.withdrawn, [selection.scope.planId])
  const next = await managedBuild(root, [selection, sibling.selection], d.expires)
  assert.ok(next.catalogue)
  assert.deepEqual(compareHome(next.catalogue, { ...query, at: d.expires }).reference, {
    key,
    status: 'held',
    reasons: ['missing-revision'],
  })
})

it('shortens the offline grant for a known revocation', async (t) => {
  const root = createTempDirectory(t)
  const d = exercise(root)
  await collect(root, input(versions()[0]), at)
  await record(root, d)
  const stop = '2026-12-30T00:00:00Z'
  await record(root, {
    action: 'revoke',
    id: 'stop',
    actor: d.actor,
    reason: 'Withdraw test',
    decision: d.id,
    at: stop,
  })
  const prior = await managedBuild(root, [selection], at)
  assert.equal(prior.releaseEvidence?.creditReviews[0]?.until, stop)
  const after = await managedBuild(root, [selection], stop)
  assert.deepEqual(after.releaseEvidence?.creditReviews, [])
  assert.equal(after.catalogue?.versions[0]?.retailer.basis, 'listed')
})

it('distinguishes a listing that changed customer class from a missing ID', async (t) => {
  const root = createTempDirectory(t)
  const original = input(versions()[0])
  await collect(root, original)
  const changed = input(versions()[0])
  changed.capture.listing.customerType = 'BUSINESS'
  const refreshed = await collect(root, changed, at)
  const retailer = refreshed.data.retailers['ovo-energy']!
  assert.equal(retailer.error, null)
  assert.deepEqual(retailer.withdrawn, [])
  assert.deepEqual(retailer.reclassified, [selection.scope.planId])
  assert.deepEqual(retailer.plans, [])
  const result = await managedBuild(root, [selection], at)
  assert.equal(result.catalogue, null)
  assert.equal(result.reports[0]?.status, 'outside-residential')
})

it('keeps exact scope and observed time with each selected capture across omissions and reordering', async (t) => {
  const root = createTempDirectory(t)
  const [a, b, c] = versions().map(input)
  assert.ok(a && b && c)
  const captures = [a.capture, c.capture]
  const plans = captures.map((c) => c.listing)
  await refresh({
    root,
    endpoints: ['ovo-energy'],
    delayMs: 0,
    now: () => new Date(initial),
    reader: async (spec) => {
      if (spec.version === 1)
        return Buffer.from(
          JSON.stringify({ data: { plans }, meta: { totalRecords: 2, totalPages: 1 } }),
        )
      return (
        captures.find((c) => decodeURIComponent(spec.url).endsWith('/' + c.listing.planId))?.raw ??
        assert.fail()
      )
    },
  })
  const built = await managedBuild(root, [c.selection, b.selection, a.selection], at)
  assert.deepEqual(
    built.reports.map((r) => r.status),
    ['source', 'withdrawn', 'source'],
  )
  assert.deepEqual(built.releaseEvidence?.sources, [c.capture.sha256, a.capture.sha256])
  for (const source of [a, c]) {
    const key = hash(canonical([source.selection.scope, source.capture.sha256]))
    assert.equal(built.releaseEvidence?.observations[key]?.observedAt, initial)
  }
  const request = { scope: { ...a.selection.scope, lastUpdated: initial }, date: '2027-01-01' }
  const changed = await managedRegion(root, request, at)
  const report = receipt(root, changed.receipt)
  assert.equal(report.status, 'new-revision')
  assert.deepEqual(report.current.scope, a.selection.scope)
  assert.equal(report.approval, undefined)
  await assert.rejects(
    managedRegion(root, request, '2026-11-29T00:00:00Z'),
    /Build before snapshot/,
  )
})
