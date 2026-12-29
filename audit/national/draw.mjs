// Only public listing fields participate. Run from the root with the private
// 29 December listing pages. Never read a review, detail or comparison here.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

const seed = 'enket-20261229-f'
const instant = Date.parse('2026-12-29T04:00:00Z')
const digest = (value) => createHash('sha256').update(value).digest('hex')
const id = (p) => [p.endpoint, p.planId, p.lastUpdated].join('/')
function listings(endpoint) {
  const size = endpoint === 'red-energy' ? 950 : 1000
  const read = (i) => JSON.parse(readFileSync(`.enket/p11c/${endpoint}-${size}-${i}.json`))
  const { meta } = read(1)
  const rows = Array.from({ length: meta.totalPages }, (_, i) => read(i + 1).data.plans).flat()
  assert.equal(rows.length, meta.totalRecords)
  assert.equal(new Set(rows.map((p) => p.planId)).size, rows.length)
  return rows
    .filter((p) => p.fuelType === 'ELECTRICITY' && p.customerType === 'RESIDENTIAL')
    .map((p) => ({ ...p, endpoint }))
}
// Mutually exclusive title signals, never tariff or eligibility evidence.
function signal({ displayName: name }) {
  if (/battery|vpp|virtual power/i.test(name)) return 'battery'
  if (/free|happy hour|midday/i.test(name)) return 'window'
  if (/wholesale|spot price|subscription/i.test(name)) return 'variable'
  if (/demand/i.test(name)) return 'demand'
  if (/controlled|\bCL\d?|dedicated|off.peak hot water/i.test(name)) return 'circuit'
  if (/solar|feed.in|export/i.test(name)) return 'solar'
  if (/time.of.use|\bTOU\b|flexible/i.test(name)) return 'timed'
  if (/flat|single|anytime|continuous/i.test(name)) return 'flat'
  return 'other'
}
function network(p) {
  const names = new Set(
    p.geography.distributors.map((n) =>
      n.replace(/^Essential Energy (Standard|Far West)$/, 'Essential Energy'),
    ),
  )
  assert.equal(names.size, 1)
  return [...names][0]
}
const all = readFileSync('audit/discovery/endpoints.txt', 'utf8')
  .trim()
  .split('\n')
  .flatMap(listings)
const pool = all.filter(
  (p) =>
    Date.parse(p.effectiveFrom) <= instant &&
    (!p.effectiveTo || Date.parse(p.effectiveTo) > instant),
)
assert.equal(all.length, 11674)
assert.equal(pool.length, 10845)
assert.equal(new Set(pool.map(id)).size, pool.length)
const rank = (p) => digest(seed + '/' + id(p))
pool.sort((a, b) => rank(a).localeCompare(rank(b)))
const regions = Map.groupBy(pool, network)
const groups = Map.groupBy(pool, signal)
const selected = new Set()
for (const rows of regions.values()) {
  // Prefer ordinary single and timed imports. Fill thin strata without
  // guessing a tariff from an opaque title.
  for (const label of ['flat', 'timed']) {
    const match = rows.find((p) => signal(p) === label)
    if (match) selected.add(match)
  }
  for (const p of rows) {
    if (rows.filter((q) => selected.has(q)).length >= 2) break
    selected.add(p)
  }
}
for (const rows of groups.values()) for (const p of rows.slice(0, 2)) selected.add(p)
const endpoints = new Set([...selected].map((p) => p.endpoint))
const reserve = []
for (const p of pool) {
  if (endpoints.has(p.endpoint) || reserve.some((q) => network(q) === network(p))) continue
  reserve.push(p)
  endpoints.add(p.endpoint)
  if (reserve.length === 5) break
}
assert.equal(reserve.length, 5)
export const sample = [...selected]
export const validation = reserve
if (import.meta.main) {
  for (const map of [regions, groups, Map.groupBy(pool, (p) => p.type)]) {
    for (const [label, rows] of map)
      console.log(
        label,
        rows.length,
        rows.filter((p) => selected.has(p)).length,
        rows.filter((p) => reserve.includes(p)).length,
      )
  }
  for (const set of [pool, sample, reserve])
    console.log(set.length, digest(JSON.stringify(set.map(id))))
}
