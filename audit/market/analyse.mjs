import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { inventory } from './replay.mjs'
import { classify, exclusions, homes, queueFor } from './classify.ts'
import { measures } from './outcomes.ts'
import { diagnosticRow } from './scope.ts'
import { inputs } from '../national/reviewed.mjs'
import { checkBlocks, detailRequest, page } from '../../src/ingest/source.ts'
import { observe } from '../../src/ingest/credits.ts'
import { canonical, hash } from '../../src/ingest/store.ts'
import { buildRegionalRelease } from '../../src/national/build.ts'
import { openRegion } from '../../src/national/compare.ts'
import { format, resolveRegion } from '../../src/national/regions.ts'
import { objectLimit } from '../../src/static.ts'

const raw = readFileSync('.enket/beta/selection.json')
assert.equal(hash(raw), readFileSync('.enket/beta/selection.json.sha256', 'utf8').trim())
const beta = JSON.parse(raw)
for (const s of [beta, inputs]) await buildRegionalRelease(s)
const { at, rows, failed, read } = await inventory(process.argv[2])
assert.equal(failed.length, 0, 'Incomplete listings, check endpoints before comparison')
const current = rows.filter((r) => r.status === 'current')
const triple = (r) => [r.endpoint, r.plan.planId, r.plan.lastUpdated]
const identity = (r) => canonical(triple(r))
const counts = (items, by) =>
  Object.fromEntries(Object.entries(Object.groupBy(items, by)).map(([k, v]) => [k, v.length]))
const emit = (data) => console.log(JSON.stringify(data))
const series = (items) =>
  Object.fromEntries(
    Object.keys(items.find((r) => r.flags)?.flags ?? {}).map((k) => [
      k,
      items.filter((r) => r.flags?.[k]).length,
    ]),
  )
const sources = new Map()
for (const row of current) {
  const { endpoint, plan, sha } = row
  if (row.error) continue
  const { raw, entry } = read(detailRequest(endpoint, plan.planId))
  const listing = page.shape.data.shape.plans.element.parse(plan)
  try {
    checkBlocks(raw, listing)
  } catch {
    row.blockFailure = true
  }
  try {
    // Only the area membership test varies by scope, rechecked below.
    const { detail } = observe(
      { endpoint, listing, raw, sha256: sha },
      { postcode: row.codes[0], distributor: row.networks[0] },
    )
    const interpreted = classify(detail)
    const { offer, shape, flags } = interpreted
    row.queue = queueFor(interpreted)
    const example = beta.networks.find((n) => n.projection.distributor === row.networks[0])
    const site = {
      postcode: row.codes[0],
      zone: example.projection.sites[0].zone,
      solarYield: null,
    }
    Object.assign(row, {
      shape,
      flags,
      excluded: exclusions(offer, site, row.networks[0], at),
      observedAt: entry.time,
    })
    sources.set(row, detail)
  } catch (e) {
    row.error = e.message
  }
}
const report = (items) => ({
  active: items.length,
  blockFailure: items.filter((r) => r.blockFailure).length,
  shapes: counts(items, (r) => r.shape ?? 'error'),
  queue: counts(items, (r) => r.queue ?? 'error'),
  flags: series(items),
  excluded: homes.map((_, i) => items.filter((r) => r.excluded?.[i].length).length),
})
emit({
  at,
  all: report(current),
  errors: counts(
    current.filter((r) => r.error),
    (r) => r.error.slice(0, 90),
  ),
})
const locations = new Map()
const routes = new Map()
for (const row of current)
  for (const code of row.codes) {
    if (!locations.has(code)) locations.set(code, new Set())
    for (const network of row.networks) {
      locations.get(code).add(network)
      const key = network + '/' + code
      if (!routes.has(key)) routes.set(key, [])
      routes.get(key).push(row)
    }
  }
const routeHashes = {}
for (const [key, items] of routes) {
  const keys = items.map(triple).sort(([e, p], [f, q]) => (e === f ? compare(p, q) : compare(e, f)))
  routeHashes[key] = hash(JSON.stringify(keys))
}
function compare(a, b) {
  return a === b ? 0 : a < b ? -1 : 1
}
const digest = hash(canonical(routeHashes))
emit({ digest })
assert.equal(digest, process.argv[3], 'Independent supply inventory differs')

const reviews = beta.networks.map((n) => structuredClone(n.projection))
for (const { projection: p } of inputs.networks) {
  const n = reviews.find((n) => n.distributor === p.distributor)
  for (const r of p.rows) {
    if (r.offerType === 'manual') continue
    assert.ok(!n.rows.some((a) => a.key === r.key))
    n.rows.push(r)
  }
  for (const site of p.sites)
    if (!n.sites.some((s) => s.postcode === site.postcode)) n.sites.push(site)
}
const areas = new Map()
for (const p of reviews)
  for (const site of p.sites) {
    const code = site.postcode
    if (site.confirmArea) areas.set(code, site.confirmArea)
    if (!locations.has(code)) {
      assert.ok(p.rows.every((r) => r.offerType === 'manual'))
      locations.set(code, new Set([p.distributor]))
    }
    assert.ok(locations.get(code).has(p.distributor))
  }
const index = [...locations].map(([postcode, set]) => ({
  postcode,
  networks: [...set],
  ...(areas.has(postcode) && { confirmArea: areas.get(postcode) }),
}))
const metadata = { locations: index, generatedAt: at, reviewAfter: beta.reviewAfter }
assert.ok(Date.parse(at) < Date.parse(beta.reviewAfter), 'Recheck source reviews first')
const seen = new Set()
function project(p, postcode, items) {
  const { distributor } = p
  const reviewed = p.rows.filter((r) => r.postcode === postcode)
  if (reviewed.some((r) => r.offerType === 'manual')) return reviewed
  const byId = new Map(reviewed.map((r) => [canonical([r.endpoint, r.planId, r.lastUpdated]), r]))
  const result = []
  for (const item of items) {
    const detail = sources.get(item)
    if (!detail) continue
    const { endpoint, sha: sha256, observedAt } = item
    const accepted = byId.get(identity(item))
    try {
      const row = diagnosticRow(
        detail,
        { endpoint, sha256, observedAt },
        { distributor, postcode },
        at,
        accepted,
      )
      result.push(row)
      if (accepted) seen.add(accepted)
    } catch (e) {
      emit({ failure: 'projection', distributor, postcode, error: e.message.slice(0, 120) })
    }
  }
  return result
}
const bytes = (x) => Buffer.byteLength(canonical(x))
async function visit(projection, denominator) {
  const {
    distributor,
    sites: [{ postcode }],
    rows,
  } = projection
  const start = performance.now()
  const network = { projection, termsSha256: hash(canonical(projection)) }
  const { manifest, files } = await buildRegionalRelease({ ...metadata, networks: [network] })
  const built = performance.now()
  const file = files[distributor]
  const compare = await openRegion(manifest, file)
  const opened = performance.now()
  const results = [],
    milliseconds = []
  let payload
  for (const home of homes) {
    const before = performance.now()
    const result = compare({ at, home: { ...home, postcode } }, distributor)
    milliseconds.push(Math.round(performance.now() - before))
    if (!payload) payload = Buffer.byteLength(JSON.stringify(result))
    assert.equal(Object.keys(result.comparison.versions).length, rows.length)
    results.push(measures(result.comparison, denominator))
  }
  const route = resolveRegion(manifest, postcode)
  assert.equal(
    route.status,
    locations.get(postcode).size > 1 || areas.has(postcode) ? 'choose-network' : 'available',
  )
  return {
    results,
    build: Math.round(built - start),
    open: Math.round(opened - built),
    milliseconds,
    payload,
    size: Buffer.byteLength(file),
  }
}
function groupsFor(p) {
  const groups = new Map()
  for (const { postcode, networks } of index) {
    if (!networks.includes(p.distributor)) continue
    const key = p.distributor + '/' + postcode
    // Each reviewed supply runs separately. Otherwise the set of source
    // revisions, distributor, absent yield, and clock must all agree.
    const id = p.sites.some((s) => s.postcode === postcode) ? key : routeHashes[key]
    if (!groups.has(id)) groups.set(id, [])
    groups.get(id).push(postcode)
  }
  return groups.values()
}
async function measure(p) {
  const { distributor } = p
  const plans = current.filter((r) => r.networks.includes(distributor))
  const reviewed = new Set(p.rows.map((r) => canonical([r.endpoint, r.planId, r.lastUpdated])))
  const sites = []
  let total = 0,
    rowBytes = 0,
    unreviewedScopes = 0
  const exceptions = new Set()
  const distinct = new Set()
  for (const group of groupsFor(p)) {
    const postcode = group[0]
    const candidates = routes.get(distributor + '/' + postcode) ?? []
    const rows = project(p, postcode, candidates)
    const site = p.sites.find((s) => s.postcode === postcode)
    const groupSites = group.map(
      (code) => site ?? { postcode: code, zone: p.sites[0].zone, solarYield: null },
    )
    sites.push(...groupSites)
    for (const code of group) {
      const first = resolveRegion({ ...format, ...metadata, files: [] }, code)
      assert.equal(
        first.status,
        locations.get(code).size > 1 || areas.has(code) ? 'choose-network' : 'no-reviewed-plans',
      )
    }
    const projection = { distributor, sites: [groupSites[0]], rows, notices: [] }
    const metrics = await visit(projection, candidates.length || rows.length)
    const length = bytes(rows) - 2
    const base = bytes({ ...format, generatedAt: at, projection: { ...projection, rows: [] } })
    assert.equal(metrics.size, base + length)
    // A four-digit postcode and fixed hexadecimal key change bytes but
    // never their length. No reviewed row is extrapolated.
    rowBytes += (length + 1) * group.length
    total += rows.length * group.length
    unreviewedScopes += rows.filter((r) => r.failed).length * group.length
    for (const row of rows) distinct.add(canonical([row.endpoint, row.planId, row.lastUpdated]))
    for (const item of candidates) if (!sources.has(item)) exceptions.add(identity(item))
    emit({
      distributor,
      postcode,
      repeat: group.length,
      candidates: candidates.length,
      rows: rows.length,
      reviewed: rows.filter((r) => !r.failed).length,
      ...metrics,
    })
  }
  const size =
    bytes({
      ...format,
      generatedAt: at,
      projection: { distributor, sites, rows: [], notices: [] },
    }) +
    rowBytes -
    1
  emit({
    network: distributor,
    ...report(plans),
    ended: rows.filter((r) => r.status === 'ended' && r.networks.includes(distributor)).length,
    reviewed: reviewed.size,
    sites: sites.length,
    total,
    unreviewedScopes,
    distinct: distinct.size,
    exceptions: exceptions.size,
    size,
    over: size > objectLimit,
  })
}
if (process.argv.includes('--dense')) await dense()
else {
  for (const p of reviews) await measure(p)
  assert.equal(
    seen.size,
    reviews.flatMap((n) => n.rows).filter((r) => r.offerType !== 'manual').length,
  )
}
async function dense() {
  const { benchmark, rejectLarge } = await import('./dense.mjs')
  for (const distributor of ['Ausgrid', 'Energex']) {
    const p = reviews.find((n) => n.distributor === distributor)
    const site = p.sites[0]
    const selected = (code) => project(p, code, routes.get(distributor + '/' + code))
    const projection = { distributor, sites: [site], rows: selected(site.postcode), notices: [] }
    await benchmark(metadata, projection)
    const extra = index
      .filter(
        (l) => l.networks.includes(distributor) && !p.sites.some((s) => s.postcode === l.postcode),
      )
      .slice(0, 4)
    for (const { postcode } of extra) {
      projection.sites.push({ postcode, zone: site.zone, solarYield: null })
      projection.rows.push(...selected(postcode))
    }
    const size = bytes({ ...format, generatedAt: at, projection })
    assert.ok(size > objectLimit)
    await rejectLarge(metadata, projection)
    emit({ distributor, oversize: size, rows: projection.rows.length })
  }
}
