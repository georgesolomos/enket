// Replay the private selection through the shipped module worker. The private
// price ledger remains a separate check. Do not print household results here.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { hash, canonical } from '../../src/ingest/store.ts'
import { scopeOf } from '../../src/national/regions.ts'
import { buildRegionalRelease } from '../../src/national/build.ts'
import { launchTestBrowser } from '../../test/helpers/chromium.ts'
import { edition } from '../../test/helpers/edition.ts'
import { localFiles } from '../../test/site/private.ts'
import {
  closeStaticPage,
  nationalWorker,
  staticPage,
  staticVisits,
} from '../../test/worker/static-refresh.mjs'

const responses = await localFiles()
const { snapshot } = JSON.parse(responses.get('/v1/latest.json'))
const { manifest } = JSON.parse(responses.get('/v1/objects/' + snapshot))
const at = manifest.generatedAt
const networks = manifest.files.map(({ sha256, termsSha256 }) => {
  const { projection } = JSON.parse(responses.get('/v1/objects/' + sha256))
  return { projection, termsSha256 }
})
const homes = [
  [true, true],
  [false, true],
  [true, false],
  [false, false],
]
const results = homes.map(() => ({ routes: 0, pairs: 0, retailerPairs: 0, single: 0, none: 0 }))
const revisions = new Set()
const annual = new Set()

function count(tally, model) {
  const rows = model.comparison.comparableKeys.map((key) => model.versions[key])
  tally.routes++
  if (rows.length >= 2) tally.pairs++
  else if (rows.length) tally.single++
  else tally.none++
  if (new Set(rows.map((r) => r.facts.endpoint)).size >= 2) tally.retailerPairs++
}

function checkRows(model, changed, expected) {
  assert.deepEqual(Object.keys(model.versions).sort(), expected.map((r) => r.key).sort())
  for (const r of expected) {
    const id = canonical([r.endpoint, r.planId, r.lastUpdated])
    revisions.add(id)
    const v = model.versions[r.key],
      edit = changed.versions[r.key]
    assert.equal(v.facts.sha256, r.sha256)
    assert.equal(v.gridPermission, 'unknown')
    assert.equal(v.storedExportPermission, 'unknown')
    if (v.annualAUD.status === 'indicative') annual.add(id)
    if (r.kind !== 'recurring') assert.equal(v.annualAUD.status, 'held')
    if (r.kind === 'strategy') {
      assert.equal(edit.day.gridRefill, null)
      assert.equal(edit.day.unchangedAUD, v.day.unchangedAUD)
      assert.equal(edit.day.moveAppliances.purchasesAUD, v.day.moveAppliances.purchasesAUD)
      assert.ok(v.day.unchangedAUD && v.day.moveAppliances.purchasesAUD)
      if (r.timing === 'no-time-discount')
        assert.equal(v.day.unchangedAUD, v.day.moveAppliances.purchasesAUD)
    }
    if (r.kind === 'recurring')
      for (const day of [edit.summer, edit.winter]) {
        assert.ok(!day?.effort.includes('stored-sale'))
        assert.ok(!day?.effort.includes('paid-refill'))
        assert.ok(!day?.effort.includes('free-refill'))
      }
  }
}

// A changed capture of the same named offer must invalidate both the pin
// and the star. The invented digest and notice exist only during this test.
async function replacement(visit, site) {
  const revised = structuredClone(networks)
  const network = revised.find((n) => n.projection.rows.some((r) => r.kind === 'recurring'))
  const r = network.projection.rows.find((r) => r.kind === 'recurring')
  const { postcode, distributor, key } = r
  const q = { at, home: { postcode, solar: true, battery: true }, current: key, starredKeys: [key] }
  const original = await visit(q, true, distributor)
  assert.equal(original.result.comparison.filters.retained[0].status, 'active')
  r.sha256 = hash('Disposable version challenge')
  r.key = hash(canonical([scopeOf(r), r.sha256]))
  network.projection.notices.push({ postcode, key, reason: 'replaced' })
  network.termsSha256 = hash(canonical(network.projection))
  const test = await buildRegionalRelease({ ...manifest, networks: revised })
  for (const [path, body] of edition(test, snapshot)) responses.set(path, body)
  const next = await visit(q, true, distributor)
  const model = next.result.comparison
  assert.equal(model.filters.retained[0].status, 'replaced')
  assert.deepEqual(model.reference.reasons, ['replaced'])
  assert.ok(model.versions[r.key] && !model.versions[key])
  await site.setOffline(true)
  const offline = await visit(q, false, distributor)
  assert.deepEqual(offline.result.comparison, model)
}

async function sweep(site) {
  const visit = await staticVisits(site, responses, nationalWorker)
  for (const location of manifest.locations) {
    const { postcode, confirmArea } = location
    for (const distributor of location.networks) {
      const choice = confirmArea ? { distributor, confirmArea } : distributor
      const expected = networks
        .find((n) => n.projection.distributor === distributor)
        .projection.rows.filter((r) => r.postcode === postcode)
      assert.ok(expected.length)
      for (const [i, [solar, battery]] of homes.entries()) {
        await site.setOffline(false)
        const home = { postcode, solar, battery }
        const first = await visit({ at, home }, true, choice)
        assert.equal(first.result.distributor, distributor)
        const model = first.result.comparison
        count(results[i], model)
        const reads = site.calls.length
        await site.setOffline(true)
        const changed = await visit(
          { at, home, storedSales: 'decline', gridCharging: 'decline' },
          false,
          choice,
        )
        assert.equal(site.calls.length, reads)
        checkRows(model, changed.result.comparison, expected)
      }
    }
  }
  await site.setOffline(false)
  await replacement(visit, site)
}

const worker = readdirSync('dist/assets').filter((f) => /^worker-.*\.js$/.test(f))
assert.equal(worker.length, 1)
const browser = await launchTestBrowser()
try {
  const site = await staticPage(
    browser,
    readFileSync('dist/assets/' + worker[0], 'utf8'),
    responses,
  )
  try {
    await sweep(site)
  } finally {
    await closeStaticPage(site.page)
  }
} finally {
  await browser.close()
}
console.log({
  networks: networks.length,
  postcodes: manifest.locations.length,
  revisions: revisions.size,
  annual: annual.size,
})
console.table(
  Object.fromEntries(
    ['Both', 'Battery', 'Solar', 'Neither'].map((label, i) => [label, results[i]]),
  ),
)
