import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { activeAt } from './authority.ts'
import { versions } from '../../test/fixtures/pilot.ts'

const first = {
  action: 'approve',
  id: 'first',
  at: '2026-12-01T00:00:00Z',
  expires: '2027-01-01T00:00:00Z',
  supersedes: null,
  field: 'retailer',
  scope: versions()[0].selection.scope,
} as const
const next = {
  ...first,
  id: 'next',
  at: '2026-12-02T00:00:00Z',
  expires: '2026-12-03T00:00:00Z',
  supersedes: first.id,
}
describe('Authority over a single offer field', () => {
  it('replays a replacement at the instant of approval without reviving the original at expiry', () => {
    const events = [first, next]
    assert.deepEqual(activeAt(events, '2026-12-01T23:59:59.999Z'), [first])
    assert.deepEqual(activeAt(events, next.at), [next])
    assert.deepEqual(activeAt(events, '2026-12-02T23:59:59.999Z'), [next])
    assert.deepEqual(activeAt(events, next.expires), [])
  })
  it('rejects implicit overlap and replacement of a different revision', () => {
    assert.throws(() => activeAt([first, { ...next, supersedes: null }], next.at), /Overlap/)
    assert.throws(
      () => activeAt([first, { ...next, scope: versions()[1].selection.scope }], next.at),
      /supersession/,
    )
  })
  it('permits a new approval at expiry without claiming a replacement', () => {
    const renewed = { ...first, id: 'renewed', at: first.expires, expires: '2027-01-02T00:00:00Z' }
    assert.deepEqual(activeAt([first, renewed], first.expires), [renewed])
  })
})
