// Private 29 December 2026 listing replay. No network calls or release authority.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { catalogue, endpoints } from './catalogue.mjs'
import { page, checkBlocks } from '../../src/ingest/source.ts'
import { activeAt } from '../../src/home/selection.ts'
import { hash } from '../../src/ingest/store.ts'
import { observe } from '../../src/ingest/credits.ts'
import { regionalLocations, regionalReviews } from '../../src/ingest/regional-reviews.ts'

const read = (name) => readFileSync('.enket/p11c/' + name)
function listings(endpoint, size) {
  const rows = []
  let pages = 1,
    expected
  for (let i = 1; i <= pages; i++) {
    const { data, meta } = JSON.parse(read(endpoint + '-' + size + '-' + i + '.json'))
    page.parse({ data, meta })
    expected ??= meta.totalRecords
    assert.equal(meta.totalRecords, expected)
    if (i === 1) pages = meta.totalPages
    assert.equal(meta.totalPages, pages)
    rows.push(...data.plans)
  }
  assert.equal(rows.length, expected)
  assert.equal(new Set(rows.map((p) => p.planId)).size, expected, 'Duplicate ID')
  return rows
    .filter((p) => p.customerType === 'RESIDENTIAL' && p.fuelType === 'ELECTRICITY')
    .map((p) => ({ ...p, endpoint }))
}
assert.throws(() => listings('red-energy', 1000), /Duplicate ID/)
const all = endpoints.flatMap((e) => listings(e, e === 'red-energy' ? 950 : 1000))
const { offers } = catalogue()
const index = new Map(all.map((p) => [p.endpoint + '/' + p.planId, p]))
assert.equal(index.size, 11674)
assert.equal(index.size, offers.length)
for (const p of offers) assert.deepEqual(index.get(p.endpoint + '/' + p.planId), p)

// The reporting group is safe only because every label on each record maps
// to one group. Never pass these collapsed labels into the household router.
const current = all.filter((p) =>
  activeAt({ ...p, effectiveTo: p.effectiveTo ?? null }, Date.parse('2026-12-29T03:25:30Z')),
)
assert.equal(current.length, 10845)
const regions = Map.groupBy(current, (p) => {
  const groups = new Set(
    p.geography.distributors.map((label) =>
      label.replace(/^Essential Energy (Standard|Far West)$/, 'Essential Energy'),
    ),
  )
  assert.equal(groups.size, 1)
  return [...groups][0]
})
assert.deepEqual(Object.fromEntries([...regions].map(([name, rows]) => [name, rows.length])), {
  Evoenergy: 575,
  Ausgrid: 1549,
  Endeavour: 1432,
  'Essential Energy': 1643,
  Energex: 1423,
  Ergon: 74,
  'SA Power Networks': 624,
  TasNetworks: 75,
  'AusNet Services (electricity)': 692,
  Citipower: 694,
  Jemena: 683,
  Powercor: 691,
  'United Energy': 690,
})

export function checkLocations(locations) {
  for (const { postcode, networks } of locations) {
    const candidates = current.filter(
      ({ geography: g }) =>
        g.includedPostcodes.includes(postcode) && !g.excludedPostcodes?.includes(postcode),
    )
    assert.deepEqual(
      new Set(candidates.flatMap((p) => p.geography.distributors)),
      new Set(networks),
      postcode,
    )
  }
}

export function currentDetail(
  { endpoint, planId, distributor, lastUpdated, sha256 },
  postcode,
  captured,
) {
  const listing = page.shape.data.shape.plans.element.parse(index.get(endpoint + '/' + planId))
  assert.ok(listing)
  const raw = captured ?? read(planId + '.json')
  assert.equal(hash(raw), sha256)
  checkBlocks(raw, listing)
  const { detail, scope } = observe({ endpoint, listing, raw, sha256 }, { distributor, postcode })
  assert.equal(scope.lastUpdated, lastUpdated)
  return detail
}

checkLocations(regionalLocations)
for (const row of regionalReviews)
  for (const postcode of Object.keys(row.keys)) currentDetail(row, postcode)
for (const id of ['AUR1119318RRE2@EME', 'AUR1119312RRE2@EME'])
  assert.throws(
    () => checkBlocks(read(id + '.json'), index.get('aurora/' + id)),
    /Detail mismatch .* brand/,
  )
console.log(
  'Matched',
  index.size,
  'residential listings across',
  endpoints.length,
  'endpoints and five dated details. Two Aurora brand mismatches excluded.',
)
