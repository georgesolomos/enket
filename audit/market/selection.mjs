import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { canonical, hash } from '../../src/ingest/store.ts'
import { detailRequest } from '../../src/ingest/source.ts'
import { buildRegionalRelease } from '../../src/national/build.ts'
import { inventory } from './replay.mjs'

// The original pass and the independent raw-page sets are immutable inputs.
// New captures need their own reconciliation and commitments.
export function routeDigests() {
  const routes = JSON.parse(readFileSync('.enket/p13a/routes.json'))
  assert.equal(
    hash(canonical(routes)),
    '98a956958a86f953a21008501242abbaad60ec78b57036a4b9831e8c1ef62f41',
  )
  return routes
}
async function sources() {
  assert.equal(
    hash(readFileSync('.enket/market-dec31/events.ndjson')),
    '2bde2442d18923d80e5e676031001ca2b5ce3094222f7ffc2c040beca5ba98a8',
  )
  const { at, rows, failed, read } = await inventory('market-dec31')
  assert.deepEqual(failed, [])
  assert.ok(rows.every((r) => !r.error))
  const raw = readFileSync('.enket/beta/selection.json')
  assert.equal(hash(raw), readFileSync('.enket/beta/selection.json.sha256', 'utf8').trim())
  const beta = JSON.parse(raw)
  await buildRegionalRelease(beta)
  const routes = routeDigests()
  const locations = new Map()
  for (const key of Object.keys(routes).sort()) {
    const [name, code] = key.split('/')
    if (!locations.has(code)) locations.set(code, { postcode: code, networks: [] })
    locations.get(code).networks.push(name)
  }
  return { at, beta, read, locations, active: rows.filter((r) => r.status === 'current') }
}

function listing(item, read) {
  const { endpoint, plan, sha } = item
  const { raw, entry } = read(detailRequest(endpoint, plan.planId))
  const { electricityContract } = JSON.parse(raw).data
  assert.equal(entry.sha, sha)
  return {
    endpoint,
    planId: plan.planId,
    name: plan.displayName.trim(),
    offerType: plan.type,
    lastUpdated: plan.lastUpdated,
    observedAt: entry.time,
    sha256: sha,
    effectiveFrom: plan.effectiveFrom,
    effectiveTo: plan.effectiveTo ?? null,
    controlledLoad: electricityContract.controlledLoad !== undefined,
  }
}

export const triple = (r) => [r.endpoint, r.planId, r.lastUpdated]
const byText = (a, b) => (a === b ? 0 : a < b ? -1 : 1)
function grouped(reviews, items, read) {
  const groups = new Map()
  const pending = new Set(reviews)
  for (const item of items) {
    const offer = listing(item, read)
    const codes = new Set(item.codes)
    for (const r of pending) {
      if (r.endpoint !== offer.endpoint || r.planId !== offer.planId) continue
      assert.equal(r.lastUpdated, offer.lastUpdated)
      assert.equal(r.sha256, offer.sha256)
      assert.ok(codes.delete(r.postcode), 'Review outside supply')
      pending.delete(r)
    }
    if (!codes.size) continue
    const key = [...codes].sort().join(',')
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(offer)
  }
  assert.equal(pending.size, 0, 'Missing review source')
  return [...groups.keys()].sort().map((key) => ({
    postcodes: key.split(','),
    offers: groups
      .get(key)
      .sort((a, b) => byText(a.endpoint, b.endpoint) || byText(a.planId, b.planId)),
  }))
}

// Keep the measured 2113 comparison and the full neighbour prompts. Do
// not transfer any of these six reviewed rows to another postcode.
export async function denseSelection() {
  const { at, beta, read, active, locations } = await sources()
  const distributor = 'Ausgrid'
  const { projection } = beta.networks.find((n) => n.projection.distributor === distributor)
  const routes = [...locations.values()].filter((l) => l.networks.includes(distributor))
  const sites = routes.map(
    ({ postcode }) =>
      projection.sites.find((s) => s.postcode === postcode) ?? {
        postcode,
        zone: 'Australia/Sydney',
        solarYield: null,
      },
  )
  const listings = grouped(
    projection.rows,
    active.filter((r) => r.networks.includes(distributor)),
    read,
  )
  return {
    generatedAt: at,
    reviewAfter: '2027-01-01T00:00:00Z',
    locations: routes,
    networks: [
      {
        projection: { ...projection, sites, listings },
        termsSha256: '35ea34c05911775ac847809700c04accf22c745b98d6682788ef1714d189317c',
      },
    ],
  }
}
