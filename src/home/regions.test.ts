import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { sampleRelease, synthetic } from '../../test/fixtures/regions.ts'
import { createRequest } from '../../test/fixtures/home.ts'
import { hash } from '../ingest/store.ts'
import { resolveRegion, openRegion } from './regions.ts'

describe('local network choice', async () => {
  const { manifest } = await sampleRelease()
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
    ['previous pilot envelope', { schema: 'regional-3' }],
    ['unknown schema', { schema: 'regional-1' }],
    ['wrong rules', { rulesId: 'new' }],
    [
      'empty candidates',
      { locations: [...manifest.locations, { postcode: '0800', networks: [] }] },
    ],
    ['duplicate postcode', { locations: [...manifest.locations, ...manifest.locations] }],
    [
      'duplicate network',
      { locations: [...manifest.locations, { postcode: '0800', networks: ['Ergon', 'Ergon'] }] },
    ],
    ['unreachable file', { locations: manifest.locations.filter((l) => l.postcode !== '3075') }],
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
    const { manifest, files } = await sampleRelease()
    await assert.rejects(openRegion(manifest, files['Ausgrid'] + ' '), /digest/i)
  })
  for (const [label, patch] of [
    ['previous pilot format', { schema: 'regional-2' }],
    ['previous format', { schema: 'regional-1' }],
    ['wrong network', { distributor: 'Energex' }],
    ['different generation', { generatedAt: '2026-12-27T23:00:00Z' }],
    ['later observation', { observedAt: '2026-12-29T00:00:00Z' }],
    ['new rules', { rulesId: 'future' }],
    ['missing records', { reviews: [] }],
    ['old key list', { keys: ['0'.repeat(64)] }],
    ['private material', { terms: 'text' }],
  ] as const)
    it('rejects a matching digest with ' + label, async () => {
      const { manifest, files } = await sampleRelease()
      const raw = JSON.stringify({ ...JSON.parse(files['Ausgrid']!), ...patch })
      manifest.files.find((f) => f.distributor === 'Ausgrid')!.sha256 = hash(raw)
      await assert.rejects(openRegion(manifest, raw))
    })
  it('keeps an older sample offline and refuses to reuse it on a network change', async () => {
    const { manifest, files } = await sampleRelease()
    const compare = await openRegion(manifest, files['Ausgrid']!)
    const visit = createRequest({ home: { postcode: '2000' }, at: '2027-01-04T23:59:59.999Z' })
    assert.equal(compare(visit).freshness.stale, false)
    const result = compare({ ...visit, at: manifest.reviewAfter })
    assert.equal(result.freshness.stale, false)
    assert.equal(result.freshness.observedAt, '2026-12-28T22:00:00Z')
    assert.throws(() => compare(createRequest({ home: { postcode: '2250' } })), /network/i)
    assert.throws(() => compare(visit, 'Endeavour'), /network/i)
    assert.throws(() => compare(createRequest({ home: { postcode: '4000' } })), /network/i)
  })
})

it('keeps the last good file usable after failed refresh and never lends a withdrawn key its replacement', async () => {
  const { manifest, files } = await sampleRelease()
  const raw = files['Ausgrid']!
  const old = await openRegion(manifest, raw)
  const query = createRequest({
    home: { postcode: '2250', solar: false },
    lookup: { planId: synthetic.planId },
    at: '2026-12-29T00:00:00Z',
  })
  assert.deepEqual(old(query, 'Ausgrid').comparison.lookup, [])
  const current = synthetic.keys['2250']
  const data = JSON.parse(raw)
  const entry = manifest.files.find((f) => f.distributor === 'Ausgrid')!
  data.observations[current] = { observedAt: data.observedAt, failed: false }
  data.reviews.push(synthetic)
  entry.sha256 = hash(JSON.stringify(data))
  const added = await openRegion(manifest, JSON.stringify(data))
  assert.deepEqual(added(query, 'Ausgrid').comparison.lookup, [current])
  data.reviews.push(synthetic)
  entry.sha256 = hash(JSON.stringify(data))
  await assert.rejects(openRegion(manifest, JSON.stringify(data)), /Duplicate regional revision/)
  assert.deepEqual(added(query, 'Ausgrid').comparison.lookup, [current])
  entry.sha256 = hash(raw)
  const refreshed = await openRegion(manifest, raw)
  assert.deepEqual(refreshed({ ...query, current }, 'Ausgrid').comparison.reference, {
    key: current,
    status: 'held',
    reasons: ['missing-revision'],
  })
})

it('does not accept a release whose source observation predates the selected update', async () => {
  const { manifest, files } = await sampleRelease()
  const raw = JSON.stringify({
    ...JSON.parse(files['Energex']!),
    observedAt: '2026-09-08T14:05:20.774Z',
  })
  manifest.files.find((f) => f.distributor === 'Energex')!.sha256 = hash(raw)
  await assert.rejects(openRegion(manifest, raw), /after observation/)
})

describe('identity inside a rehashed file', () => {
  for (const [label, change, error] of [
    ['unknown source digest', { sha256: 'b'.repeat(64) }, /key mismatch/],
    ['different endpoint', { endpoint: 'example' }, /key mismatch/],
    ['other full plan ID', { planId: synthetic.planId }, /key mismatch/],
    ['different update', { lastUpdated: '2026-09-08T14:05:20.762Z' }, /key mismatch/],
    ['review after generation', { reviewedOn: '2026-12-29' }, /after generation/],
    ['wrong postcode key', { keys: { '2250': synthetic.keys['2250'] } }, /key mismatch/],
    ['unrouted scope', { keys: { '4000': 'a'.repeat(64) } }, /Outside reviewed network/],
    ['missing scope', { keys: {} }, /keys/],
    ['private notes', { notes: 'approval' }, /notes/],
    ['reclassified tariff', { offerType: 'MARKET' }, /offerType/],
  ] as const)
    it('rejects ' + label, async () => {
      const { manifest, files } = await sampleRelease()
      const data = JSON.parse(files['Ausgrid']!)
      Object.assign(data.reviews[0], change)
      const raw = JSON.stringify(data)
      manifest.files.find((f) => f.distributor === 'Ausgrid')!.sha256 = hash(raw)
      await assert.rejects(openRegion(manifest, raw), error)
    })
})

it('keeps June history through a failed July refresh without renewing the allowance or a closed offer', async () => {
  const { manifest, files } = await sampleRelease()
  const raw = files['Ausgrid']!
  const compare = await openRegion(manifest, raw)
  const [open, closing] = JSON.parse(raw).reviews.map(
    (r: { keys: Record<string, string> }) => r.keys['2000'],
  )
  const at = '2027-06-30T00:00:00Z'
  const query = createRequest({ home: { postcode: '2000', solar: false }, current: closing, at })
  assert.ok(compare({ ...query, at: '2027-06-29T23:59:59.999Z' }).comparison.versions[closing])
  const expired = compare(query)
  assert.equal(expired.comparison.versions[closing], undefined)
  assert.deepEqual(expired.comparison.reference, {
    key: closing,
    status: 'held',
    reasons: ['outside-effective-dates'],
  })
  assert.equal(expired.regulation[open]?.window?.dailyKWh, 24)
  await assert.rejects(openRegion(manifest, raw + ' '), /digest/)
  const july = compare({ ...query, at: '2027-06-30T14:00:00Z' })
  assert.equal(july.freshness.stale, false)
  assert.equal(july.regulation[open]?.historicalExamples, true)
  assert.equal(july.regulation[open]?.window, null)
  assert.equal(july.comparison.coverage, 'dated')
  assert.equal(july.comparison.versions[open]!.datedExamples.june.status, 'indicative')
})
