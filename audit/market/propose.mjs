// Produce a private proposal without release pins. The independent check
// needs both the original capture and the resulting network projections.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applyOrdinaryReview } from '../../src/ingest/automatic-review.ts'
import { openEdition } from '../../src/ingest/edition.ts'
import { detailRequest, page } from '../../src/ingest/source.ts'
import { canonical } from '../../src/ingest/store.ts'
import { sameOfferPeriod } from './inventory.ts'
import { inventory } from './replay.mjs'

const [, , capture, root, snapshot, file] = process.argv
const { at, rows, failed, read } = await inventory(capture)
assert.deepEqual(failed, [])
assert.ok(rows.every((r) => !r.error))
const { manifest, networks, attribution } = await openEdition(root, snapshot)
sameOfferPeriod(rows, at, manifest.generatedAt)
const { generatedAt, reviews } = JSON.parse(readFileSync(file))
const when = Date.parse(generatedAt)
assert.ok(when > Date.parse(manifest.generatedAt) && reviews.length > 0)
sameOfferPeriod(rows, at, generatedAt)
for (const review of reviews) {
  assert.ok(Date.parse(review.reviewedAt) <= when)
  const { endpoint, planId, distributor } = review
  const item = rows.find(
    (r) => r.endpoint === endpoint && r.plan.planId === planId && r.status === 'current',
  )
  assert.ok(item)
  const listing = page.shape.data.shape.plans.element.parse(item.plan)
  const { raw, entry } = read(detailRequest(endpoint, planId))
  const source = { endpoint, listing, raw, sha256: entry.sha }
  const index = networks.findIndex((p) => p.distributor === distributor)
  assert.ok(index >= 0)
  networks[index] = applyOrdinaryReview(networks[index], source, review)
}
console.log(
  canonical({
    generatedAt,
    attribution,
    locations: manifest.locations,
    networks: networks.map((projection) => ({ projection })),
  }),
)
