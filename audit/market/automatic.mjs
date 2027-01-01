// Private offline build. No operator pins, approvals, or active pointer.
import { ownerPlans } from '../../src/ingest/owner-plans.ts'
import assert from 'node:assert/strict'
import { dailyAllowances } from '../../src/ingest/allowances.ts'
import { storedBenefits } from '../../src/ingest/benefits.ts'
import { readFileSync, writeFileSync } from 'node:fs'
import { openEdition, stageEdition } from '../../src/ingest/edition.ts'
import { canonical, hash } from '../../src/ingest/store.ts'
import { refreshScopes } from '../../src/ingest/refresh-scopes.ts'
import { priceListings } from '../../src/ingest/market.ts'
import { processMarket } from './process.mjs'
import { inventory } from './replay.mjs'
import { sameOfferPeriod } from './inventory.ts'
const [capture, store, snapshot, destination, generatedAt, benefits, ownerFile] =
  process.argv.slice(2)
assert.ok(/^\.enket\/[\w/-]+$/.test(destination) && destination !== store)
const { manifest, networks, attribution } = await openEdition(store, snapshot)
assert.ok(Date.parse(generatedAt) > Date.parse(manifest.generatedAt))
const { at, rows } = await inventory(capture)
sameOfferPeriod(rows, at, generatedAt)
const { summary, records } = await processMarket(capture)
assert.deepEqual(summary.failed, [])
assert.equal(summary.missingDetails, 0)
const sources = new Map(records.map((r) => [r.sha256, r]))
assert.equal(sources.size, records.length)
const changed = new Set()
const decisions = benefits ? JSON.parse(readFileSync(benefits)) : []
assert.ok(Array.isArray(decisions))
const stored = storedBenefits(
  decisions.filter((d) => !('overnightExcess' in d)),
  changed,
)
const daily = dailyAllowances(
  decisions.filter((d) => 'overnightExcess' in d),
  changed,
)
const approve = (r) => {
  daily(r)
  stored(r)
}
const known = new Set(networks.map((p) => p.distributor))
assert.ok(
  records.every((r) => r.networks.length && r.networks.every((n) => known.has(n))),
  'Unmapped network',
)

const quotes = ownerFile ? JSON.parse(readFileSync(ownerFile)) : undefined
const proposal = ownerPlans(networks, quotes, generatedAt).map((p) => {
  const pending = new Set()
  const base = refreshScopes(p, records, pending)
  const projection = priceListings(base, sources, generatedAt, approve)
  for (const row of projection.rows) {
    if (!pending.has(row.sha256)) continue
    assert.ok(row.automatic)
    row.automatic.holds.push('recheck changed reviewed terms')
    changed.add(row.sha256)
  }
  const bytes = canonical(projection)
  console.log(p.distributor, projection.rows.length, Buffer.byteLength(bytes))
  return { projection, termsSha256: hash(bytes) }
})
console.log('Changed dependencies', JSON.stringify([...changed]))
const input = { generatedAt, locations: manifest.locations, attribution, networks: proposal }
const id = await stageEdition(destination, input)
writeFileSync(destination + '-id', id, { flag: 'wx' })
console.log(id)
