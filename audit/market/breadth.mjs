// Private, offline comparison of a complete feed capture and its staged edition.
import assert from 'node:assert/strict'
import { openEdition } from '../../src/ingest/edition.ts'
import { detailRequest } from '../../src/ingest/source.ts'
import { read } from '../../src/ingest/store.ts'
import { openRegion } from '../../src/national/compare.ts'
import { objectLimit } from '../../src/static.ts'
import { homes } from './classify.ts'
import { exactDetail, sameOfferPeriod } from './inventory.ts'
import { inventory } from './replay.mjs'
import { annualTotals, reconcileNetwork, reviewQueue } from './breadth.ts'

const [, , capture, root, snapshot] = process.argv
const { at: capturedAt, rows, failed, read: response } = await inventory(capture)
assert.deepEqual(failed, [], 'Incomplete feed')
assert.ok(
  rows.every((r) => !r.error),
  'Missing or mismatched detail',
)
const { manifest, networks } = await openEdition(root, snapshot)
const at = manifest.generatedAt
sameOfferPeriod(rows, capturedAt, at)
const current = rows.filter((r) => r.status === 'current')
const sources = current.map(({ endpoint, plan, codes, networks, sha }) => {
  const { raw } = response(detailRequest(endpoint, plan.planId))
  const { planId, lastUpdated, type } = plan
  const signals = reviewQueue(exactDetail(plan, raw))
  return {
    endpoint,
    planId,
    lastUpdated,
    type,
    sha256: sha,
    codes,
    networks,
    ...signals,
    supplies: [],
  }
})
for (const [i, projection] of networks.entries()) {
  const raw = read(root, manifest.files[i].sha256, objectLimit).toString('utf8')
  const run = await openRegion(manifest, raw)
  const { distributor } = projection
  for (const { source, listed, rows } of reconcileNetwork(sources, projection, run, at))
    source.supplies.push({ distributor, listed, rows })
}
const ledger = sources.map(({ codes, networks, supplies, ...facts }) => {
  assert.deepEqual(supplies.map((s) => s.distributor).sort(), networks.toSorted())
  return { ...facts, supplies }
})
function counts(items, key) {
  return Object.fromEntries(
    Object.entries(Object.groupBy(items, key)).map(([k, v]) => [k, v.length]),
  )
}
const unreviewed = ledger.filter((r) => r.supplies.every((s) => !s.rows.length))
const summary = {
  capture,
  snapshot,
  ...(at !== capturedAt && { capturedAt }),
  at,
  dates: counts(rows, (r) => r.status),
  revisionsByClass: counts(ledger, (r) => r.type),
  unreviewed: unreviewed.length,
  queues: counts(unreviewed, (r) => r.queue),
  singleMissingUnit: unreviewed.filter((r) => r.singleMissingUnit).length,
  homes: homes.map((home, i) => ({ ...home, ...annualTotals(ledger, i) })),
}
console.log(JSON.stringify(summary))
for (const entry of ledger) console.log(JSON.stringify(entry))
