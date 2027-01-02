// Private annual, partial, access, and gap reconciliation. Count each
// revision once nationally using its strongest available answer. Preserve
// every different local outcome and the exact scope in the input ledger.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { priceGaps, priceReview } from './price-gaps.ts'
import { investigation } from './monitor.ts'
import { inventory } from './replay.mjs'
import { sameOfferPeriod } from './inventory.ts'
import { homes } from './classify.ts'
import { hash } from '../../src/ingest/store.ts'

const [capture, root, id, folder] = process.argv.slice(2)
const snapshot = readFileSync(root + '/objects/' + id)
assert.equal(hash(snapshot), id)
const { manifest } = JSON.parse(snapshot)
const { at, rows, failed } = await inventory(capture)
assert.deepEqual(failed, [])
assert.ok(rows.every((r) => !r.error))
sameOfferPeriod(rows, at, manifest.generatedAt)
const current = rows.filter((r) => r.status === 'current')
const key = (r) => JSON.stringify([r.endpoint, r.planId, r.lastUpdated, r.sha256])
const expected = new Map()
for (const r of current) {
  const { planId, lastUpdated, type } = r.plan
  const k = key({ endpoint: r.endpoint, planId, lastUpdated, sha256: r.sha })
  assert.ok(!expected.has(k))
  expected.set(k, { ...r, type, remaining: new Map(r.networks.map((n) => [n, new Set(r.codes)])) })
}
const orders = ['annual', 'partial', 'excluded', 'gap']
const groups = homes.map(() => ({
  review: [],
  annual: new Set(),
  entries: [],
  all: new Map(),
  reasons: new Map(),
}))
const supplementary = []
for (const [i, { distributor, sha256 }] of manifest.files.entries()) {
  const raw = readFileSync(root + '/objects/' + sha256)
  assert.equal(hash(raw), sha256)
  const circuits = new Map(JSON.parse(raw).projection.rows.map((r) => [key(r), r.controlledLoad]))
  const [head, ...lines] = readFileSync(folder + '/' + i, 'utf8')
    .trim()
    .split('\n')
    .map((x) => JSON.parse(x))
  assert.deepEqual(head, { id, at: manifest.generatedAt, distributor, count: lines.length })
  for (const row of lines) {
    assert.equal(row.distributor, distributor)
    assert.equal(row.homes.length, 4)
    const circuit = circuits.get(key(row))
    assert.equal(typeof circuit, 'boolean')
    for (const [j, outcome] of row.homes.entries()) {
      const group = groups[j]
      if (outcome.status === 'annual') {
        for (const code of row.codes) group.annual.add(JSON.stringify([distributor, code, circuit]))
      } else {
        const { restricted, gaps } = priceGaps(outcome.reasons)
        if (gaps.length)
          group.review.push({
            revision: key(row),
            distributor,
            circuit,
            codes: row.codes,
            restricted,
            gaps,
          })
      }
    }
    if (row.offerType === 'manual') {
      supplementary.push(row)
      continue
    }
    const k = key(row)
    const target = expected.get(k)
    assert.equal(target?.type, row.offerType)
    for (const code of row.codes)
      assert.ok(target.remaining.get(distributor)?.delete(code), 'Extra scope')
    for (const [j, outcome] of row.homes.entries()) {
      const { status, reasons = [] } = outcome
      const group = groups[j]
      assert.ok(orders.includes(status))
      group.entries.push({
        k,
        endpoint: row.endpoint,
        type: row.offerType,
        distributor,
        status,
        count: row.codes.length,
      })
      if (!group.all.has(k) || orders.indexOf(group.all.get(k)) > orders.indexOf(status))
        group.all.set(k, status)
      if (status === 'excluded') continue
      for (const reason of reasons) {
        if (!group.reasons.has(reason)) group.reasons.set(reason, new Set())
        group.reasons.get(reason).add(k)
      }
    }
  }
}
for (const r of expected.values())
  for (const area of r.remaining.values()) assert.equal(area.size, 0, 'Missing scope')
function totals(entries) {
  const ids = new Set(entries.map((r) => r.k))
  const count = (type) => [...ids].filter((k) => expected.get(k).type === type).length
  return {
    revisions: ids.size,
    endpoints: new Set(entries.map((r) => r.endpoint)).size,
    // Formatting whitespace can differ within a single retailer. A brand
    // can also appear on two feeds. Keep the original source unchanged.
    brands: new Set([...ids].map((k) => expected.get(k).plan.brand.trim())).size,
    networks: new Set(entries.map((r) => r.distributor)).size,
    market: count('MARKET'),
    standing: count('STANDING'),
    regulated: count('REGULATED'),
  }
}
console.log(
  JSON.stringify({
    id,
    at: manifest.generatedAt,
    capture,
    revisions: expected.size,
    endpoints: new Set(current.map((r) => r.endpoint)).size,
    brands: new Set(current.map((r) => r.plan.brand.trim())).size,
    supplementary,
  }),
)
for (const [i, { entries, all, reasons, review, annual }] of groups.entries()) {
  assert.equal(all.size, current.length)
  const counts = {}
  for (const status of orders) {
    const local = entries.filter((r) => r.status === status)
    counts[status] = {
      ...totals(local.filter((r) => all.get(r.k) === status)),
      matches: local.reduce((n, r) => n + r.count, 0),
    }
  }
  const networks = {}
  for (const [name, network] of Object.entries(Object.groupBy(entries, (r) => r.distributor))) {
    networks[name] = Object.fromEntries(
      orders.map((s) => [s, totals(network.filter((r) => r.status === s))]),
    )
  }
  const gaps = [...reasons]
    .map(([reason, ids]) => ({
      reason,
      count: ids.size,
      unranked: [...ids].filter((k) => all.get(k) !== 'annual').length,
      ...investigation(reason),
      example: expected.get(ids.values().next().value).plan.planId,
    }))
    .sort((a, b) => b.unranked - a.unranked || b.count - a.count)
  console.log(
    JSON.stringify({
      home: homes[i],
      counts,
      networks,
      gaps,
      priceReview: priceReview(review, annual),
    }),
  )
}
