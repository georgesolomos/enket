// P8b design experiment only. No writes, live decisions or settlement.
// See p8b.md. The fixtures describe one decision instant and one fact.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { read } from '../src/ingest/store.ts'
import { extract } from '../src/interpret/bands.ts'

const area = { endpoint: 'ovo-energy', distributor: 'SA Power Networks', postcode: '5000' }
const revisions = [
  ['OVO704473MRE26@EME', '2026-09-30T14:07:51.065Z'],
  ['OVO704474MRE26@EME', '2026-09-30T14:07:45.942Z'],
  ['OVO704475MRE26@EME', '2026-09-30T14:07:42.209Z'],
  ['OVO704476MRE26@EME', '2026-09-30T14:07:42.394Z'],
].map(([planId, lastUpdated]) => ({
  ...area,
  planId,
  lastUpdated,
}))

// Reduced observations. A slot is identified by its meaning, never array position.
const retailer = {
  payer: 'RETAILER',
  scheme: 'OTHER',
  unitPrice: '0.01',
  applies: { from: '2023-07-01', through: '2024-06-30' },
}
const government = { ...retailer, payer: 'GOVERNMENT', scheme: 'PREMIUM', unitPrice: '0.44' }
const observations = [retailer, government]
const correction = {
  id: 'exercise',
  targets: revisions,
  value: { ...retailer, applies: 'this-revision' },
}

const scopeFields = ['endpoint', 'distributor', 'postcode', 'planId', 'lastUpdated']
const retailerCredit = (fact) => fact.payer === 'RETAILER' && fact.scheme === 'OTHER'

function resolve(key, observed, active) {
  const matches = active.filter((entry) =>
    entry.targets.some((target) => scopeFields.every((k) => key[k] === target[k])),
  )
  if (!matches.length) return observed
  assert.equal(matches.length, 1, 'Overlapping decisions')
  const slots = observed.filter(retailerCredit)
  assert.equal(slots.length, 1, 'Check changed structure')
  return observed.map((f) => (f === slots[0] ? matches[0].value : f))
}

// Only the illustrative direct-solar price. The government scheme cannot substitute.
function exampleRate(facts) {
  const fact = facts.find(retailerCredit)
  const date = '2026-12-26'
  return fact &&
    (fact.applies === 'this-revision' ||
      (fact.applies.from <= date && date <= fact.applies.through))
    ? fact.unitPrice
    : null
}

const root = '.enket/p8a3'
const regional = process.argv.includes('--regional')
  ? JSON.parse(readFileSync(root + '/capture.json'))
  : null

function regionalObservations(key) {
  const ref = regional.details[key.endpoint + '/' + key.planId]
  const { data: d } = JSON.parse(read(root, ref.sha256))
  assert.equal(d.planId, key.planId)
  assert.equal(d.lastUpdated, key.lastUpdated)
  assert.equal(d.customerType, 'RESIDENTIAL')
  assert.equal(d.fuelType, 'ELECTRICITY')
  assert.equal(d.effectiveFrom, '2026-10-01T00:00:00.000Z')
  assert.ok(d.geography.distributors.includes(key.distributor))
  assert.ok(d.geography.includedPostcodes.includes(key.postcode))
  assert.ok(!d.geography.excludedPostcodes?.includes(key.postcode))
  const { bands, issues } = extract(d.electricityContract, 'export')
  assert.deepEqual(issues, [])
  return bands.map((b) => {
    assert.equal(b.windows, null)
    assert.equal(b.period, 'P1Y')
    assert.equal(b.rates.length, 1)
    assert.equal(b.rates[0].measureUnit, 'KWH')
    assert.equal(b.rates[0].volume, undefined)
    return {
      payer: b.payerType,
      scheme: b.scheme,
      unitPrice: b.rates[0].unitPrice,
      applies: { from: b.startDate, through: b.endDate },
    }
  })
}

const active = [correction]
const withdrawn = active.filter((d) => d.id !== correction.id)
for (const key of revisions) {
  const raw = regional ? regionalObservations(key) : structuredClone(observations)
  assert.deepEqual(raw, observations)
  assert.equal(exampleRate(raw), null)
  const facts = resolve(key, raw, active)
  assert.deepEqual(facts, [correction.value, government])
  assert.equal(exampleRate(facts), '0.01')
  const missing = { ...retailer, unitPrice: null }
  assert.deepEqual(resolve(key, [missing, government], active), facts)
  // A later fetch of the same revision contradicts the owned field and reorders entries.
  const refreshed = [government, { ...retailer, unitPrice: '0.09' }]
  assert.deepEqual(resolve({ ...key }, refreshed, active), [government, correction.value])
  assert.deepEqual(resolve(key, refreshed, withdrawn), [
    government,
    { ...retailer, unitPrice: '0.09' },
  ])
  assert.deepEqual(resolve(key, raw, withdrawn), observations)
  assert.equal(exampleRate(resolve(key, raw, withdrawn)), null)
  assert.deepEqual(resolve(key, raw, active), facts)
}

const key = revisions[0]
for (const changed of [
  { planId: 'OTHER@EME' },
  { lastUpdated: '2026-10-02T00:00:00Z' },
  { endpoint: 'other' },
  { distributor: 'Other' },
  { postcode: '5001' },
]) {
  assert.deepEqual(resolve({ ...key, ...changed }, observations, active), observations)
}
assert.throws(
  () => resolve(key, observations, [...active, { ...correction, id: 'second' }]),
  /Overlapping/,
)
assert.throws(() => resolve(key, [...observations, retailer], active), /changed structure/)
assert.throws(() => resolve(key, [government], active), /changed structure/)
console.log(
  'Four scoped examples passed, including refresh, drift, overlap, withdrawal and replay.',
)
