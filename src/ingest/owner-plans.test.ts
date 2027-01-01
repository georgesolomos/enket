import { it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { mixed, coast, observedAt, recurring } from '../../test/fixtures/national.ts'
import { ownerPlans } from './owner-plans.ts'
import { refreshScopes } from './refresh-scopes.ts'
import { buildRegionalRelease } from '../national/build.ts'
import { openRegion } from '../national/compare.ts'
import { canonical, hash } from './store.ts'
const [offer] = JSON.parse(
  readFileSync(new URL('../../examples/owner-plans.json', import.meta.url), 'utf8'),
)
const input = [mixed([])]
const add = (items: unknown) => ownerPlans(input, items, observedAt)
it('compares an owner quote offline on its declared supply only, without its private evidence', async () => {
  const projection = refreshScopes(add([offer])[0]!, [], new Set())
  const row = projection.rows[0]!
  assert.equal(row.offerType, 'manual')
  assert.equal(row.lastUpdated, null)
  assert.ok(!canonical(row).includes(offer.evidence))
  const { manifest, files } = await buildRegionalRelease({
    generatedAt: observedAt,
    locations: [{ postcode: coast.postcode, networks: [coast.distributor] }],
    networks: [{ projection, termsSha256: hash(canonical(projection)) }],
  })
  const run = await openRegion(manifest, files[coast.distributor]!)
  const compare = (battery: boolean) =>
    run(
      {
        at: observedAt,
        home: { postcode: coast.postcode, solar: true, solarYieldKWhPerKW: 5, battery },
      },
      coast.distributor,
    ).comparison.comparison.comparableKeys
  assert.deepEqual(compare(true), [row.key])
  assert.deepEqual(compare(false), [])
})
it('keeps unchanged terms and records replacements and withdrawals without touching feed offers', () => {
  const original = recurring()
  const before = ownerPlans([mixed([original])], [offer], observedAt)
  assert.deepEqual(ownerPlans(before, undefined, observedAt), before)
  assert.deepEqual(ownerPlans(before, [offer], observedAt), before)
  const changed = ownerPlans(before, [{ ...offer, supplyAUD: '2.00' }], observedAt)
  assert.equal(changed[0]?.notices[0]?.reason, 'replaced')
  assert.notEqual(changed[0]?.rows[1]?.key, before[0]?.rows[1]?.key)
  const end = ownerPlans(changed, [], observedAt)
  assert.deepEqual(end[0]?.rows, [original])
  assert.equal(end[0]?.notices[1]?.reason, 'withdrawn')
  assert.throws(() => ownerPlans(end, [offer], observedAt), /withdrawn/)
})
it('rejects wider scope, duplicates, unreviewed prices, and unsupported fields', () => {
  assert.throws(() => add([offer, offer]), /Duplicate/)
  for (const patch of [
    { postcode: '9999' },
    { distributor: 'Elsewhere' },
    { evidence: '' },
    { supplyAUD: null },
    { controlledLoad: true },
    { reviewedAt: '2099-01-01T00:00:00Z' },
    { address: 'private' },
  ])
    assert.throws(() => add([{ ...offer, ...patch }]))
})

it('retains only explicitly listed supplies and keeps independent removal history', () => {
  const network = mixed([])
  network.sites.push({ ...network.sites[0]!, postcode: '2114' })
  const extra = { ...offer, additionalPostcodes: ['2114'] }
  const previous = ownerPlans([network], [extra], observedAt)
  assert.deepEqual(previous[0]?.shared, [
    { keys: [previous[0]?.rows[0]?.key], postcodes: ['2114'] },
  ])
  const next = ownerPlans(previous, [offer], observedAt)
  assert.deepEqual(next[0]?.rows, previous[0]?.rows)
  assert.equal(next[0]?.shared, undefined)
  assert.equal(next[0]?.notices.length, 1)
  assert.equal(next[0]?.notices[0]?.postcode, '2114')
  assert.throws(() => ownerPlans(next, [extra], observedAt), /withdrawn/)
  assert.throws(
    () => ownerPlans(previous, [extra, { ...offer, postcode: '2114' }], observedAt),
    /Duplicate/,
  )
  assert.throws(() => add([extra]), /Unknown owner postcode/)
})
