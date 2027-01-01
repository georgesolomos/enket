import { scopedRows, reviewedAdditions } from './expand.ts'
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

// Only the separately reconciled, single-distributor timed schedules.
// Keep multi-area evidence and Victorian corrections on their original sites.
const extended = new Set([
  'Ausgrid',
  'Endeavour',
  'Energex',
  'Evoenergy',
  'SA Power Networks',
  'TasNetworks',
  'Ergon',
])
function feedProjection(p, extra, items, locations, read, additions) {
  const { distributor } = p
  const codes = [...locations.values()]
    .filter((l) => l.networks.includes(distributor))
    .map((l) => l.postcode)
    .sort()
  const template = p.sites[0]
  const sites = new Map([...(extra?.sites ?? []), ...p.sites].map((s) => [s.postcode, s]))
  const reviews = new Map([...p.rows, ...(extra?.rows ?? [])].map((r) => [r.key, r]))
  if (extended.has(distributor)) {
    const candidates = codes.map((postcode) => ({ ...template, postcode }))
    for (const row of p.rows) {
      if (row.postcode !== template.postcode || row.kind !== 'recurring') continue
      const source = items.find((i) => i.endpoint === row.endpoint && i.plan.planId === row.planId)
      assert.ok(source)
      for (const r of scopedRows(row, source, candidates)) {
        sites.set(r.postcode, { ...template, postcode: r.postcode })
        if (!reviews.has(r.key)) reviews.set(r.key, r)
      }
    }
  }
  if (additions) {
    const targets = codes.map(
      (postcode) => sites.get(postcode) ?? { postcode, zone: template.zone },
    )
    for (const row of reviewedAdditions(additions, distributor, items, targets)) {
      assert.ok(!reviews.has(row.key), 'Cannot overwrite a prior review')
      reviews.set(row.key, row)
      if (!sites.has(row.postcode))
        sites.set(row.postcode, { ...additions.site, postcode: row.postcode })
    }
  }
  const rows = [...reviews.values()].sort(
    (a, b) =>
      byText(a.postcode, b.postcode) ||
      byText(a.endpoint, b.endpoint) ||
      byText(a.planId, b.planId),
  )
  return {
    ...p,
    rows,
    sites: codes.map(
      (postcode) => sites.get(postcode) ?? { postcode, zone: template.zone, solarYield: null },
    ),
    listings: grouped(rows, items, read),
  }
}

function verified(name, digest) {
  const data = JSON.parse(readFileSync('.enket/' + name + '.json'))
  assert.equal(hash(canonical(data)), digest)
  return data
}

export async function marketSelection({ prices = false } = {}) {
  const { inputs } = await import('../national/reviewed.mjs')
  await buildRegionalRelease(inputs)
  const { at, beta, read, active, locations } = await sources()
  const pins = prices
    ? verified('p13c/pins', 'c6bb09af92500a682fdf1637093552d49ab4257b2a4c34994b521fbd97156812')
    : verified('p13b/pins', 'f31d99e316e7ea27b7628098e0e5f2a26aa014e85a121665c01e23f947397e60')
  const additions = prices
    ? verified('p13c/additions', 'f23e860cd177b3d1327d310adfc937e4533376829e530a6832e29dc1c4a0698e')
    : {}
  const notes = JSON.parse(readFileSync('.enket/p13b/notes.json'))
  const routes = [...locations.values()].sort((a, b) => byText(a.postcode, b.postcode))
  const networks = beta.networks.map(({ projection: p }) => {
    const { distributor } = p
    const termsSha256 = pins[distributor]
    assert.ok(termsSha256)
    if (p.rows.every((r) => r.offerType === 'manual')) {
      assert.equal(p.sites.length, 1)
      const site = p.sites[0]
      const route = beta.locations.find((l) => l.postcode === site.postcode)
      assert.deepEqual(route.networks, [distributor])
      routes.push(route)
      return { termsSha256, projection: { ...p, sites: [{ ...site, gaps: notes[distributor] }] } }
    }
    const extra = inputs.networks.find((n) => n.projection.distributor === distributor)?.projection
    const items = active.filter((r) => r.networks.includes(distributor))
    const projection = feedProjection(p, extra, items, locations, read, additions[distributor])
    return { termsSha256, projection }
  })
  assert.deepEqual(networks.map((n) => n.projection.distributor).sort(), Object.keys(pins).sort())
  assert.equal(
    hash(canonical(routes)),
    'f2ba3c89eb9030489a23ede7b066347fc8b5ef9b228081e6788ec5f327f64f7a',
  )
  // The live confirmation and unit evidence postdate the inventory.
  const generatedAt = prices ? '2026-12-31T23:04:00Z' : at
  return { generatedAt, reviewAfter: '2027-01-01T00:00:00Z', locations: routes, networks }
}

// Apply the separately checked usage mapping to the private preview only.
// The original P13c study retains its fixed household and price expectations.
export async function regionalHouseholds() {
  const input = await marketSelection({ prices: true })
  await buildRegionalRelease(input)
  const pins = {}
  // Reviewed distributor groups for this selection. No inferred mapping for
  // a new distributor, a clock exclusion, or an unpriced neighbour.
  const groups = {
    NSW: [
      'Ausgrid',
      'Endeavour',
      'Essential Energy',
      'Essential Energy Standard',
      'Essential Energy Far West',
    ],
    VIC: ['AusNet Services (electricity)', 'Citipower', 'Jemena', 'Powercor', 'United Energy'],
    ACT: ['Evoenergy'],
    QLD: ['Energex', 'Ergon'],
    SA: ['SA Power Networks'],
    TAS: ['TasNetworks'],
  }
  for (const entry of input.networks) {
    const { distributor, sites } = entry.projection
    const region = Object.keys(groups).find((key) => groups[key].includes(distributor))
    // The reserved sites also belong to the original study in this process.
    if (region)
      entry.projection.sites = sites.map((site) =>
        site.solarCity ? { ...site, usageRegion: region } : site,
      )
    pins[distributor] = hash(canonical(entry.projection))
  }
  // Independent reconstruction from raw listings and site profiles.
  // See household-use.md. Check the complete set before binding any entry.
  assert.equal(
    hash(canonical(pins)),
    '7fc7b8a391e0373f78ebd622f2d8031a7527021966cf627a19bed27871171965',
  )
  for (const entry of input.networks) entry.termsSha256 = pins[entry.projection.distributor]
  return input
}
