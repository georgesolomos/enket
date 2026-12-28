import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { sampleRelease } from '../../test/fixtures/regions.ts'
import { createRequest } from '../../test/fixtures/home.ts'
import { hash } from '../ingest/store.ts'
import { resolveRegion, openRegion } from './regions.ts'

describe('local network choice', () => {
  const { manifest } = sampleRelease()
  it('requires a choice even when only one file exists', () => {
    assert.deepEqual(resolveRegion(manifest, '2250'), {
      status: 'choose-network',
      networks: ['Ausgrid', 'Endeavour'],
    })
    assert.equal(resolveRegion(manifest, '2250', 'Ausgrid').status, 'available')
    assert.equal(resolveRegion(manifest, '2250', 'Endeavour').status, 'no-reviewed-plans')
    assert.equal(resolveRegion(manifest, '2250', 'Energex').status, 'network-mismatch')
  })
  it('separates source gaps from limited choice and ordinary tariffs', () => {
    for (const postcode of ['0800', '6000', '9999'])
      assert.equal(resolveRegion(manifest, postcode).status, 'unsupported')
    assert.deepEqual(resolveRegion(manifest, '4870'), {
      status: 'no-reviewed-plans',
      distributor: 'Ergon',
    })
    assert.equal(resolveRegion(manifest, '7000').status, 'no-reviewed-plans')
    assert.throws(() => resolveRegion(manifest, '800'))
  })
  it('returns only a distributor and opaque file identity for either matching postcode', () => {
    const route = resolveRegion(manifest, '2000')
    assert.equal(route.status, 'available')
    assert.match(route.sha256, /^[a-f0-9]{64}$/)
    assert.deepEqual(route, resolveRegion(manifest, '2250', 'Ausgrid'))
  })
  for (const [label, change] of [
    ['unknown schema', { schema: 'regional-2' }],
    ['wrong rules', { rulesId: 'new' }],
    ['suppressed network', { locations: manifest.locations.filter((l) => l.postcode !== '2250') }],
    [
      'invented territory',
      { locations: [...manifest.locations, { postcode: '0800', networks: ['Ausgrid'] }] },
    ],
    ['duplicate file', { files: [...manifest.files, ...manifest.files] }],
    ['bad chronology', { reviewAfter: manifest.generatedAt }],
    ['private fields', { notes: 'hold' }],
  ] as const)
    it('rejects ' + label, () =>
      assert.throws(() => resolveRegion({ ...manifest, ...change }, '2000')),
    )
})
describe('opening an immutable regional file', () => {
  it('rejects altered bytes even with a well-formed unchanged revision', async () => {
    const { manifest, files } = sampleRelease()
    await assert.rejects(openRegion(manifest, files['Ausgrid'] + ' '), /digest/i)
  })
  for (const [label, patch] of [
    ['wrong network', { distributor: 'Energex' }],
    ['different generation', { generatedAt: '2026-12-27T23:00:00Z' }],
    ['later observation', { observedAt: '2026-12-29T00:00:00Z' }],
    ['new rules', { rulesId: 'future' }],
    ['missing records', { keys: [] }],
    ['unreviewed revision', { keys: ['0'.repeat(64)] }],
    ['private material', { terms: 'text' }],
  ] as const)
    it('rejects a matching digest with ' + label, async () => {
      const { manifest, files } = sampleRelease()
      const raw = JSON.stringify({ ...JSON.parse(files['Ausgrid']!), ...patch })
      manifest.files.find((f) => f.distributor === 'Ausgrid')!.sha256 = hash(raw)
      await assert.rejects(openRegion(manifest, raw))
    })
  it('keeps a stale sample offline and refuses to reuse it on a network change', async () => {
    const { manifest, files } = sampleRelease()
    const compare = await openRegion(manifest, files['Ausgrid']!)
    const visit = createRequest({ home: { postcode: '2000' }, at: '2027-01-04T23:59:59.999Z' })
    assert.equal(compare(visit).freshness.stale, false)
    const result = compare({ ...visit, at: manifest.reviewAfter })
    assert.equal(result.freshness.stale, true)
    assert.equal(result.freshness.observedAt, '2026-12-28T22:00:00Z')
    assert.throws(() => compare(createRequest({ home: { postcode: '2250' } })), /network/i)
    assert.throws(() => compare(visit, 'Endeavour'), /network/i)
    assert.throws(() => compare(createRequest({ home: { postcode: '4000' } })), /network/i)
  })
})

it('keeps the last good file usable after failed refresh and never lends a withdrawn key its replacement', async () => {
  const { manifest, files } = sampleRelease()
  const raw = files['Ausgrid']!
  const old = await openRegion(manifest, raw)
  const query = createRequest({
    home: { postcode: '2000' },
    lookup: { planId: 'COV1117995SRE2@EME' },
  })
  const current = old(query).comparison.lookup?.[0]
  assert.ok(current)
  const data = JSON.parse(raw)
  data.keys = [current, current]
  const entry = manifest.files.find((f) => f.distributor === 'Ausgrid')!
  entry.sha256 = hash(JSON.stringify(data))
  await assert.rejects(openRegion(manifest, JSON.stringify(data)))
  assert.deepEqual(old(query).comparison.lookup, [current])
  data.keys = JSON.parse(raw).keys.filter((key: string) => key !== current)
  const replaced = JSON.stringify(data)
  entry.sha256 = hash(replaced)
  const refreshed = await openRegion(manifest, replaced)
  assert.deepEqual(refreshed({ ...query, current }).comparison.reference, {
    key: current,
    status: 'held',
    reasons: ['missing-revision'],
  })
  assert.deepEqual(old(query).comparison.lookup, [current])
})

it('does not accept a release whose source observation predates the selected update', async () => {
  const { manifest, files } = sampleRelease()
  const raw = JSON.stringify({
    ...JSON.parse(files['Energex']!),
    observedAt: '2026-09-08T14:05:20.774Z',
  })
  manifest.files.find((f) => f.distributor === 'Energex')!.sha256 = hash(raw)
  await assert.rejects(openRegion(manifest, raw), /after observation/)
})
