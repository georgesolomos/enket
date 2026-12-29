import assert from 'node:assert/strict'
import { it } from 'node:test'
import { canonical } from '../canonical.ts'
import { buildRegionalRelease } from '../ingest/regional-release.ts'
import { nationalSample } from '../ingest/national-sample.ts'
import { hash } from '../ingest/store.ts'
import { createStaticCatalogue } from './snapshot.ts'

const { manifest, files } = await buildRegionalRelease(nationalSample)
const home = { postcode: '6725', solar: true, battery: true }
const query = { home, at: manifest.generatedAt }
const town = 'Horizon Power'
const latest = '/v1/latest.json'
function service() {
  const index = { schema: 'static-1', coverage: 'partial', attribution: ['Example'], manifest }
  const raw = canonical(index)
  const id = hash(raw)
  const edition = { schema: 'static-1', sequence: 1, snapshot: id, previous: null }
  const responses = new Map([
    [latest, JSON.stringify(edition)],
    ['/v1/objects/' + id, raw],
  ])
  for (const file of Object.values(files)) responses.set('/v1/objects/' + hash(file), file)
  const paths: string[] = []
  const catalogue = createStaticCatalogue(async (path) => {
    paths.push(path)
    const body = responses.get(path)
    if (!body) throw Error('Missing file')
    return body
  })
  return { catalogue, responses, paths, index, edition }
}

it('requests only opaque artefacts, waits for town confirmation and recalculates through expiry offline', async () => {
  const { catalogue, paths, edition } = service()
  assert.throws(() => catalogue.compare(query), /No verified release/)
  assert.deepEqual(await catalogue.refresh('6725'), {
    status: 'choose-network',
    networks: [town],
    confirmArea: 'Broome town supply',
  })
  assert.deepEqual(paths, [latest, '/v1/objects/' + edition.snapshot])
  assert.equal(catalogue.compare(query).result, null)
  paths.length = 0
  await catalogue.refresh('6725', town)
  assert.equal(catalogue.compare(query).result, null)
  const active = catalogue.compare(query, town)
  active.attribution[0] = 'mutated'
  assert.equal(active.result?.freshness.stale, false)
  const stale = catalogue.compare({ ...query, at: manifest.reviewAfter }, town)
  assert.deepEqual(stale.attribution, ['Example'])
  assert.equal(stale.result?.freshness.stale, true)
  const expired = catalogue.compare({ ...query, at: '2027-02-01T00:00:00Z' }, town)
  const comparison = expired.result?.comparison
  assert.equal(comparison?.coverage, 'strategy')
  assert.equal(Object.values(comparison.versions)[0]?.day, null)
  assert.deepEqual(paths, [
    latest,
    '/v1/objects/' + edition.snapshot,
    '/v1/objects/' + hash(files[town]!),
  ])
})

it('keeps the previous comparison on a missing, substituted or incompatible download', async () => {
  const { catalogue, responses, edition, index } = service()
  await catalogue.refresh('6725', town)
  const before = catalogue.compare(query, town)
  const file = '/v1/objects/' + hash(files[town]!)
  responses.set(file, files['Western Power']!)
  await assert.rejects(catalogue.refresh('6725', town), /Wrong network file/)
  responses.delete(file)
  await assert.rejects(catalogue.refresh('6725', town), /Missing file/)
  responses.set('/v1/objects/' + edition.snapshot, '{}')
  await assert.rejects(catalogue.refresh('6725', town), /Snapshot digest mismatch/)
  const incompatible = canonical({ ...index, manifest: { ...manifest, schema: 'regional-2' } })
  responses.set(
    latest,
    JSON.stringify({
      ...edition,
      sequence: 2,
      previous: edition.snapshot,
      snapshot: hash(incompatible),
    }),
  )
  responses.set('/v1/objects/' + hash(incompatible), incompatible)
  await assert.rejects(catalogue.refresh('6725', town), /regional-5/)
  assert.deepEqual(catalogue.compare(query, town), before)
})

it('rejects stale or conflicting pointers and overlapping refreshes while accepting a verified coverage loss', async () => {
  const { catalogue, responses, edition, index } = service()
  const first = catalogue.refresh('6725', town)
  await assert.rejects(catalogue.refresh('6000'), /in progress/)
  await first
  const removed = canonical({
    ...index,
    manifest: { ...manifest, files: manifest.files.filter((f) => f.distributor !== town) },
  })
  const snapshot = hash(removed)
  responses.set('/v1/objects/' + snapshot, removed)
  responses.set(latest, JSON.stringify({ ...edition, snapshot }))
  await assert.rejects(catalogue.refresh('6725', town), /Conflicting/)
  const update = { ...edition, snapshot, sequence: 2, previous: edition.snapshot }
  responses.set(latest, JSON.stringify({ ...update, previous: '1'.repeat(64) }))
  await assert.rejects(catalogue.refresh('6725', town), /Broken publication link/)
  assert.ok(catalogue.compare(query, town).result)
  responses.set(latest, JSON.stringify(update))
  assert.deepEqual(await catalogue.refresh('6725', town), {
    status: 'no-reviewed-plans',
    distributor: town,
  })
  responses.set(latest, JSON.stringify(edition))
  await assert.rejects(catalogue.refresh('6725', town), /Older publication/)
  assert.equal(catalogue.compare(query, town).result, null)
})

it('keeps the last confirmed pair if the next town file fails after another area prompt', async () => {
  const { catalogue, responses, edition, index } = service()
  await catalogue.refresh('6725', town)
  const first = catalogue.compare(query, town)
  const next = canonical({
    ...index,
    manifest: { ...manifest, reviewAfter: '2027-01-04T00:00:00Z' },
  })
  responses.set(
    latest,
    JSON.stringify({ ...edition, sequence: 2, previous: edition.snapshot, snapshot: hash(next) }),
  )
  responses.set('/v1/objects/' + hash(next), next)
  assert.equal((await catalogue.refresh('6725')).status, 'choose-network')
  assert.equal(catalogue.compare(query).result, null)
  responses.delete('/v1/objects/' + hash(files[town]!))
  await assert.rejects(catalogue.refresh('6725', town), /Missing file/)
  assert.deepEqual(catalogue.compare(query, town), first)

  // A different supply condition cannot borrow the previous town confirmation.
  const revised = next.replace('Broome town supply', 'Other supply')
  responses.set(
    latest,
    JSON.stringify({ ...edition, sequence: 3, previous: hash(next), snapshot: hash(revised) }),
  )
  responses.set('/v1/objects/' + hash(revised), revised)
  await catalogue.refresh('6725')
  assert.equal(catalogue.compare(query, town).result, null)
})
