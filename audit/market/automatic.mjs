// Private offline build. No operator pins, approvals, or active pointer.
import assert from 'node:assert/strict'
import { storedBenefits } from '../../src/ingest/benefits.ts'
import { readFileSync, writeFileSync } from 'node:fs'
import { openEdition, stageEdition } from '../../src/ingest/edition.ts'
import { canonical, hash } from '../../src/ingest/store.ts'
import { shareTerms } from '../../src/ingest/share.ts'
import { priceListings } from '../../src/ingest/market.ts'
import { processMarket } from './process.mjs'
import { inventory } from './replay.mjs'
import { sameOfferPeriod } from './inventory.ts'
const [capture, store, snapshot, destination, generatedAt, benefits] = process.argv.slice(2)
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
const approve = storedBenefits(benefits ? JSON.parse(readFileSync(benefits)) : [])
const proposal = networks.map((p) => {
  const projection = priceListings(p.shared ? p : shareTerms(p), sources, generatedAt, approve)
  const bytes = canonical(projection)
  console.log(p.distributor, projection.rows.length, Buffer.byteLength(bytes))
  return { projection, termsSha256: hash(bytes) }
})
const input = { generatedAt, locations: manifest.locations, attribution, networks: proposal }
const id = await stageEdition(destination, input)
writeFileSync(destination + '-id', id, { flag: 'wx' })
console.log(id)
