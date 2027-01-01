import { it } from 'node:test'
import assert from 'node:assert/strict'
import { mixed, recurring, coast } from '../../test/fixtures/national.ts'
import { refreshScopes } from './refresh-scopes.ts'
import { hash } from './store.ts'
import { keyInput } from '../national/regions.ts'

const r = recurring()
const source = {
  ...r,
  lastUpdated: r.lastUpdated!,
  offerType: 'MARKET' as const,
  networks: [coast.distributor],
  codes: [coast.postcode, '2114'],
}
const p = mixed([r])
p.sites.push({ ...p.sites[0]!, postcode: '2114' })

it('keeps exact corrections local and prices the neighbouring supply from this capture', () => {
  const changes = new Set<string>()
  const fresh = refreshScopes(p, [source], changes)
  assert.deepEqual(fresh.rows, [r])
  assert.deepEqual(fresh.listings?.[0]?.postcodes, ['2114'])
  assert.equal(changes.size, 0)
  const updated = refreshScopes(p, [{ ...source, sha256: hash('changed') }], changes)
  assert.deepEqual(updated.rows, [])
  assert.deepEqual(updated.notices, [{ postcode: r.postcode, key: r.key, reason: 'replaced' }])
  assert.deepEqual([...changes], [hash('changed')])
  assert.deepEqual(updated.listings?.[0]?.postcodes, ['2113', '2114'])
})
it('rekeys a retained neighbour and identifies each lost postcode independently', () => {
  const shared = { ...p, shared: [{ postcodes: ['2114'], keys: [r.key] }] }
  const scoped = refreshScopes(shared, [{ ...source, codes: ['2114'] }], new Set())
  assert.equal(scoped.rows[0]?.key, hash(keyInput(r, '2114')))
  assert.equal(scoped.listings, undefined)
  assert.equal(scoped.notices.length, 1)
  assert.deepEqual(
    refreshScopes(shared, [], new Set()).notices.map((n) => n.reason),
    ['withdrawn', 'withdrawn'],
  )
  assert.throws(() => refreshScopes(p, [{ ...source, codes: ['9999'] }], new Set()), /supply/)
  assert.throws(() => refreshScopes(p, [source, source], new Set()), /supply/)
})

it('does not clear a correction hold merely because a second capture agrees with the first', () => {
  const held = recurring()
  held.automatic = {
    holds: ['recheck changed reviewed terms'],
    circuits: [],
    membership: null,
    metering: null,
    guaranteed: null,
    changes: null,
  }
  const changed = new Set<string>()
  const next = refreshScopes({ ...p, rows: [held] }, [source], changed)
  assert.deepEqual([...changed], [source.sha256])
  assert.deepEqual(next.listings?.[0]?.postcodes, source.codes)
  assert.equal(next.rows.length, 0)
})
