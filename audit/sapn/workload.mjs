// Recheck the exact study cohort, never the population of current offers.
import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { versions } from '../../test/fixtures/pilot.ts'
import { compareHome } from '../../src/engine.ts'
import { record, preserve } from '../../src/ingest/history.ts'
import { managedBuild } from '../../src/ingest/managed.ts'
import { refresh } from '../../src/ingest/snapshot.ts'
import { canonical, hash, read } from '../../src/ingest/store.ts'
import { detailRequest, listRequest, page } from '../../src/ingest/source.ts'
import { observe } from '../../src/ingest/credits.ts'
import { loadStudy, outsideStudy } from './study.ts'
import { hasWindow } from '../discovery/population.ts'
import { discoveryCaptures } from '../discovery/captures.mjs'

const root = '.enket/p10-workload'
const archive = '.enket/p8a3'
const { at, captures } = loadStudy(
  archive,
  readFileSync(archive + '/capture.json'),
  'ce0ccec8bf7d36a534800a9018946c1cd5754e2e037294c78011bd7eb94606f6',
  [],
)
const sample = captures.filter(
  (r) => !outsideStudy(r, Date.parse(at)) && hasWindow(r.offer.interpretation),
)
assert.equal(sample.length, 90)
const earlier = discoveryCaptures()
const path = root + '/sample.json'
const bytes = readFileSync(path)
assert.equal(hash(bytes), '22726bb6e6e1f8ff9591b2d59edeb97efbd2a182799d82e362ec5e90f387748d')
const { started, retailers, rejected } = JSON.parse(bytes)
function listingIndex(endpoint, refs, size) {
  const rows = new Map()
  let count = 0
  let expected
  for (const [i, ref] of refs.entries()) {
    assert.equal(ref.version, 1)
    assert.equal(ref.url, listRequest(endpoint, i + 1).url.replace('1000', size))
    const result = page.parse(JSON.parse(read(root, ref.sha256)))
    expected ??= result.meta.totalRecords
    assert.equal(result.meta.totalRecords, expected)
    assert.equal(result.meta.totalPages, refs.length)
    count += result.data.plans.length
    for (const p of result.data.plans) rows.set(p.planId, p)
  }
  assert.equal(count, expected)
  assert.equal(rows.size, expected, 'Incomplete listing')
  return rows
}
assert.throws(() => listingIndex('red-energy', rejected.pages, '1000'), /Incomplete listing/)
const indexes = {}
let reuse = 0,
  repeated = 0
for (const { capture } of sample) {
  const { endpoint, listing, sha256 } = capture
  const { planId } = listing
  const prior = earlier.find(
    (r) => r.capture.endpoint === endpoint && r.capture.listing.planId === planId,
  )
  if (prior && prior.capture.sha256 === sha256) repeated++
  const retailer = retailers[endpoint]
  assert.ok(!retailer.error)
  const index = (indexes[endpoint] ??= listingIndex(
    endpoint,
    retailer.pages,
    endpoint === 'red-energy' ? '950' : '1000',
  ))
  const ref = retailer.details[planId]
  const current = index.get(planId)
  if (!current) {
    assert.equal(ref, null)
    continue
  }
  assert.equal(ref.url, detailRequest(endpoint, planId).url)
  assert.equal(ref.version, 3)
  const o = observe(
    { endpoint, listing: current, raw: read(root, ref.sha256), sha256: ref.sha256 },
    { distributor: 'SA Power Networks', postcode: '5000' },
  )
  if (
    o.sha256 === sha256 &&
    canonical(current) === canonical(listing) &&
    Date.parse(o.availability.effectiveFrom) <= Date.parse(started) &&
    (!o.availability.effectiveTo || Date.parse(o.availability.effectiveTo) > Date.parse(started))
  )
    reuse++
}
console.log({
  started,
  endpoints: Object.keys(indexes).length,
  repeated,
  reuse,
  inspect: sample.length - reuse,
})
assert.deepEqual([Object.keys(indexes).length, repeated, reuse], [21, 13, 90])

// Run the real pair of captures through the private workflow, without
// importing a live decision or changing either archive.
const selections = versions().map((v) => v.selection)
const endpoint = 'ovo-energy'
const source = retailers[endpoint]
const scratch = mkdtempSync(join(tmpdir(), 'enket-workload-'))
try {
  const details = new Map()
  for (const { scope } of selections) {
    const { capture } = sample.find((r) => r.capture.listing.planId === scope.planId)
    const ref = source.details[scope.planId]
    details.set(ref.url, ref.sha256)
    await record(scratch, {
      ...preserve(scratch, capture, scope),
      id: scope.planId,
      actor: 'exercise',
      action: 'approve',
      at,
      expires: '2026-12-30T00:00:00Z',
      supersedes: null,
      reason: 'Hypothetical applicability only',
      proposal: 'Apply the retailer rate across this revision',
      citations: [
        {
          source: ref.url,
          locator: '/data/electricityContract/solarFeedInTariff',
          quote: 'RETAILER',
          sha256: capture.sha256,
        },
      ],
      field: 'retailer',
      offerType: 'MARKET',
      slot: 'RETAILER/OTHER/singleTariff/P1Y',
      unit: 'AUD/KWH',
      value: { basis: 'corrected', gst: 'excluded', applies: 'revision', audPerKWh: '0.01' },
    })
  }
  const refreshed = '2026-12-29T02:00:00Z'
  const plans = selections.map((s) => indexes[endpoint].get(s.scope.planId))
  await refresh({
    root: scratch,
    endpoints: [endpoint],
    delayMs: 0,
    now: () => new Date(refreshed),
    reader: async (spec) =>
      spec.version === 3
        ? read(root, details.get(spec.url))
        : Buffer.from(
            JSON.stringify({ data: { plans }, meta: { totalPages: 1, totalRecords: 4 } }),
          ),
  })
  const build = (time) => managedBuild(scratch, selections, time)
  const result = await build(refreshed)
  assert.deepEqual(
    result.reports.map((r) => r.status),
    Array(4).fill('retained'),
  )
  const expired = await build('2026-12-30T00:00:00Z')
  const choice = (catalogue, home, strategy = 'balanced') => {
    const r = compareHome(catalogue, {
      at: refreshed,
      home: { postcode: '5000', ...home },
      strategy,
    })
    return r.free4.keys.map((key) => r.versions[key].facts.planId)
  }
  const solar = { solar: true, battery: false }
  const battery = { solar: false, battery: true }
  assert.deepEqual(choice(result.catalogue, solar), ['OVO704473MRE26@EME'])
  assert.deepEqual(choice(expired.catalogue, solar), [])
  for (const { catalogue } of [result, expired]) {
    assert.deepEqual(choice(catalogue, battery), ['OVO704475MRE26@EME'])
    assert.deepEqual(choice(catalogue, battery, 'set-and-forget'), ['OVO704473MRE26@EME'])
  }
  console.log('Four hypothetical credits retained, expiry and battery-only reversal verified')
} finally {
  rmSync(scratch, { recursive: true, force: true })
}
