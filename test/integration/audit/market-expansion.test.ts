import { it } from 'node:test'
import assert from 'node:assert/strict'
import { mixed, recurring, coast } from '../../fixtures/national.ts'
import { scopedRows } from '../../../audit/market/expand.ts'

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
