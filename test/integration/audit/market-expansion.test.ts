import { it } from 'node:test'
import assert from 'node:assert/strict'
import { mixed, recurring, coast } from '../../fixtures/national.ts'
import { scopedRows, reviewedAdditions } from '../../../audit/market/expand.ts'

const row = recurring()
const source = {
  endpoint: row.endpoint,
  sha: row.sha256,
  networks: [row.distributor],
  codes: ['2113', '2000'],
  plan: { planId: row.planId, lastUpdated: row.lastUpdated! },
}
const sites = ['2113', '2000', '2001'].map((postcode) => ({ ...mixed().sites[0]!, postcode }))
it('keeps the exact supply key and excludes the next postcode even with identical terms', () => {
  assert.deepEqual(scopedRows(row, source, sites), [row, recurring({ ...coast, postcode: '2000' })])
})
for (const [name, change] of Object.entries({
  'changed bytes': { sha: 'a'.repeat(64) },
  neighbour: { networks: ['Other'] },
  'ambiguous network': { networks: [row.distributor, 'Other'] },
  'renamed endpoint': { endpoint: 'other' },
  'revised offer': { plan: { ...source.plan, lastUpdated: row.observedAt } },
  'missing original postcode': { codes: ['2000'] },
}))
  it('stops scope expansion on ' + name, () =>
    assert.throws(() => scopedRows(row, { ...source, ...change }, sites), /Changed review target/),
  )

const shared = { ...source, networks: [row.distributor, 'Other'] }
const review = { site: sites[0]!, reviews: [{ facts: row, postcodes: ['2000'] }] }
it('adds only the reviewed network and postcode on a shared detail', () => {
  assert.deepEqual(reviewedAdditions(review, row.distributor, [shared], sites), [
    recurring({ ...coast, postcode: '2000' }),
  ])
  assert.throws(() => reviewedAdditions(review, 'Other', [shared], sites), /price review/)
})

it('stops a new annual price at a changed clock, exclusion, or same-ID update', () => {
  const apply = (detail: typeof shared) =>
    reviewedAdditions(review, row.distributor, [detail], sites)
  assert.throws(() => apply({ ...shared, codes: ['2113'] }), /reviewed supply/)
  assert.throws(() => apply({ ...shared, sha: 'a'.repeat(64) }), /price review/)
  assert.throws(
    () => apply({ ...shared, plan: { ...shared.plan, lastUpdated: row.observedAt } }),
    /price review/,
  )
  const neighbour = { ...review, site: { ...review.site, zone: 'Australia/Perth' as const } }
  assert.throws(
    () => reviewedAdditions(neighbour, row.distributor, [shared], sites),
    /reviewed supply/,
  )
})
