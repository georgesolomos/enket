import assert from 'node:assert/strict'
import { it } from 'node:test'
import { sourceAge, cacheAge } from './freshness.ts'

const observed = '2026-12-01T10:30:00+10:30'
const week = Date.parse('2026-12-08T00:00:00Z')
it('distinguishes cache refetch from a failed check at any age', () => {
  assert.equal(sourceAge(observed, week - 1).stale, false)
  assert.equal(sourceAge(observed, week).stale, false)
  assert.equal(sourceAge(observed, week + 365 * 86400000).stale, false)
  assert.equal(cacheAge(observed, week - 1).stale, false)
  assert.equal(cacheAge(observed, week).stale, true)
  assert.deepEqual(sourceAge(observed, week - 1, true), {
    observedAt: observed,
    ageMs: 604799999,
    failed: true,
    stale: true,
  })
})
for (const date of [null, '2026-12-01', '2026-12-08T00:00:00.001Z']) {
  it('cannot rely on an observation at ' + date, () => {
    const age = sourceAge(date, week)
    assert.equal(age.ageMs, null)
    assert.equal(age.stale, true)
  })
}
