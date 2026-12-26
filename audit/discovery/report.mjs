import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import {
  catalogue,
  root,
  family,
  label,
  key,
  clean,
  deferred,
  select,
  network,
} from './catalogue.mjs'
import { inspect, wording } from './features.ts'

const distinct = (xs) => new Set(xs).size
const counts = (xs, fn) =>
  Object.fromEntries(
    Object.entries(Object.groupBy(xs, fn))
      .map(([name, rows]) => [name, rows.length])
      .sort(([a], [b]) => a.localeCompare(b)),
  )
const { offers, coverage } = catalogue()
for (const row of coverage) {
  assert.equal(row.expected, row.received, row.endpoint)
  if (!row.duplicateIds) continue
  const read = (n) =>
    JSON.parse(readFileSync(root + '/electric-' + row.endpoint + '.' + n + '.json'))
  const first = read(1)
  const all = [...first.data.plans]
  for (let i = 2; i <= first.meta.totalPages; i++) all.push(...read(i).data.plans)
  assert.equal(all.length, first.meta.totalRecords)
  assert.equal(distinct(all.map((p) => p.planId)), all.length)
  assert.deepEqual(
    all
      .filter((p) => p.customerType === 'RESIDENTIAL' && p.fuelType === 'ELECTRICITY')
      .map((p) => p.planId)
      .sort(),
    offers
      .filter((p) => p.endpoint === row.endpoint)
      .map((p) => p.planId)
      .sort(),
  )
  row.electricityReconciled = true
}
const selected = select(offers)
const sample = selected.map((p) => {
  const d = JSON.parse(
    readFileSync(root + '/' + p.endpoint + '-' + encodeURIComponent(p.planId) + '.json'),
  ).data
  assert.ok(d.electricityContract, key(p))
  for (const field of ['planId', 'lastUpdated', 'customerType', 'fuelType', 'displayName'])
    assert.equal(d[field], p[field], key(p))
  assert.equal(clean(d.brand), clean(p.brand))
  return { p, c: d.electricityContract, ...inspect(d.electricityContract) }
})
const pairs = Object.values(Object.groupBy(sample, (r) => family(r.p))).filter(
  (g) => g.length === 2,
)
for (const [a, b] of pairs) assert.notEqual(network(a.p), network(b.p))
const reuse = {}
for (const field of ['incentives', 'eligibility', 'discounts', 'terms']) {
  const words = (r) =>
    field === 'terms' ? [clean(r.c.terms)].filter(Boolean) : wording(r.c, field)
  const all = sample.flatMap(words)
  const comparable = pairs.filter(([a, b]) => words(a).length || words(b).length)
  reuse[field] = {
    offers: sample.filter((r) => words(r).length).length,
    instances: all.length,
    distinct: distinct(all),
    pairsWithEither: comparable.length,
    identicalPairs: comparable.filter(
      ([a, b]) => JSON.stringify(words(a).sort()) === JSON.stringify(words(b).sort()),
    ).length,
  }
}
const flags = Object.keys(sample[0].features)
const features = {}
for (const flag of flags) {
  const rows = sample.filter((r) => r.features[flag])
  features[flag] = { offers: rows.length, endpoints: distinct(rows.map((r) => r.p.endpoint)) }
}
const review = {}
for (const [text, structured] of [
  ['freeText', 'zeroImportWindow'],
  ['premiumText', 'differingTimedExportPrices'],
]) {
  const missing = sample.filter((r) => r.features[text] && !r.features[structured])
  review[text] = {
    withoutStructuredSignal: missing.length,
    examples: missing.slice(0, 5).map((r) => key(r.p)),
  }
}
const retail = offers.filter((p) => !deferred(p))
console.log(
  JSON.stringify(
    {
      directory: coverage.length,
      activeEndpoints: distinct(offers.map((p) => p.endpoint)),
      brands: distinct(offers.map((p) => clean(p.brand))),
      offers: offers.length,
      sources: counts(offers, (p) => p.planId.split('@').at(-1)),
      offerTypes: counts(offers, (p) => p.type),
      titles: distinct(offers.map(label)),
      families: distinct(offers.map(family)),
      deferred: counts(offers.filter(deferred), (p) => p.endpoint),
      retained: retail.length,
      retainedFamilies: distinct(retail.map(family)),
      sample: sample.length,
      sampleEndpoints: distinct(selected.map((p) => p.endpoint)),
      pricing: counts(sample, (r) => r.c.pricingModel),
      shapes: distinct(sample.map((r) => r.shape)),
      pairs: pairs.length,
      sameShape: pairs.filter(([a, b]) => a.shape === b.shape).length,
      reuse,
      features,
      review,
      coverage,
    },
    null,
    2,
  ),
)
