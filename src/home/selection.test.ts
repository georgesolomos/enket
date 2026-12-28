import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { activeAt, lookupKeys } from './selection.ts'

describe('finding a live reference', () => {
  it('includes the first instant and excludes the last, independent of the displayed offset', () => {
    const revision = {
      effectiveFrom: '2026-10-01T00:00:00+10:00',
      effectiveTo: '2027-01-01T00:00:00+11:00',
    }
    const start = Date.parse('2026-09-30T14:00:00Z')
    const end = Date.parse('2026-12-31T13:00:00Z')
    assert.equal(activeAt(revision, start - 1), false)
    assert.equal(activeAt(revision, start), true)
    assert.equal(activeAt(revision, end - 1), true)
    assert.equal(activeAt(revision, end), false)
    assert.equal(activeAt({ ...revision, effectiveTo: null }, end), true)
  })
  it('keeps all endpoint alternatives unless the exact endpoint is specified', () => {
    const versions = [
      { planId: 'A@VEC', endpoint: 'one', key: 'x' },
      { planId: 'A@VEC', endpoint: 'two', key: 'y' },
    ]
    assert.equal(lookupKeys(versions, undefined), null)
    assert.deepEqual(lookupKeys(versions, { planId: 'A@EME' }), [])
    assert.deepEqual(lookupKeys(versions, { planId: 'A@VEC' }), ['x', 'y'])
    assert.deepEqual(lookupKeys(versions, { planId: 'A@VEC', endpoint: 'two' }), ['y'])
  })
})
