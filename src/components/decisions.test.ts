import assert from 'node:assert/strict'
import { it } from 'node:test'
import { home } from '../../audit/sapn/pilot.ts'
import { verifyRecords } from './decisions.ts'
it('holds malformed or reversed decision intervals before looking up approvals', () => {
  const start = '2026-01-01T00:00:00Z'
  const end = '2026-01-02T00:00:00Z'
  const context = {
    mode: 'test' as const,
    site: home.site,
    source: { endpoint: 'test', planId: 'test', lastUpdated: start, sha256: 'a'.repeat(64) },
    start,
    end,
    at: start,
    read: () => Buffer.alloc(0),
  }
  for (const change of [
    { at: 'invalid' },
    { start: 'invalid' },
    { end: 'invalid' },
    { start: end, end: start },
  ])
    assert.equal(verifyRecords('supply', [], { ...context, ...change }), 'invalid-instant')
})
