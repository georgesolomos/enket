import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { request } from './day.ts'
import { compareStrategies, strategyReview, verifyStrategies } from './strategy-region.ts'
import { canonical, hash } from '../ingest/store.ts'

const scope = {
  postcode: '0800',
  distributor: 'Power and Water',
  endpoint: 'jacana',
  planId: 'example',
}
const sha256 = 'b'.repeat(64)
const row = strategyReview.parse({
  ...scope,
  sha256,
  key: hash(canonical([scope, sha256])),
  source: 'manual',
  name: 'Domestic example',
  reviewedAt: '2026-12-15T00:00:00Z',
  expiresAt: '2027-02-01T00:00:00Z',
  effectiveFrom: '2026-07-01T00:00:00+09:30',
  effectiveTo: '2027-07-01T00:00:00+09:30',
  schedule: 'domestic-tou',
  zone: 'Australia/Darwin',
  rates: { dailyAUD: '1', middayAUDPerKWh: '0.2', eveningAUDPerKWh: '0.4', nightAUDPerKWh: '0.4' },
})
function compare(at: string) {
  return compareStrategies(
    [row],
    request.parse({
      at,
      home: { postcode: '0800', solar: false, battery: true },
      current: row.key,
    }),
  )
}
describe('Exact strategy authority', () => {
  it('keeps example prices after the review date without backdating a review', () => {
    assert.equal(compare('2026-12-14T23:59:59.999Z').versions[row.key]?.day, null)
    assert.equal(compare(row.reviewedAt).versions[row.key]?.day?.unchangedAUD, '6.2')
    assert.equal(
      compare('2027-01-31T23:59:59.999Z').versions[row.key]?.day?.gridRefill?.purchasesAUD,
      '5.234',
    )
    const expired = compare(row.expiresAt)
    assert.equal(expired.versions[row.key]?.status, 'conditional')
    assert.equal(expired.versions[row.key]?.day?.gridRefill?.purchasesAUD, '5.234')
    assert.deepEqual(expired.comparison.comparableKeys, [])
  })
  it('removes expired domestic offers at Darwin midnight and explains the exact pin', () => {
    assert.ok(compare('2027-06-30T14:29:59.999Z').versions[row.key])
    const expired = compare('2027-06-30T14:30:00Z')
    assert.deepEqual(expired.versions, {})
    assert.deepEqual(expired.reference, {
      key: row.key,
      status: 'held',
      reasons: ['outside-effective-dates'],
    })
  })
  for (const [name, patch] of [
    ['trimmed name', { name: ' Example' }],
    ['line feed', { name: 'Two\nlines' }],
    ['carriage return', { name: 'Two\rlines' }],
    ['WA clock', { zone: 'Australia/Perth' }],
    ['wrong network', { distributor: 'Western Power' }],
    ['no order end', { effectiveTo: null }],
    ['empty effective interval', { effectiveTo: row.effectiveFrom }],
    ['empty review', { expiresAt: row.reviewedAt }],
    ['inconsistent schedule', { schedule: 'flat' }],
    ['invented battery access', { permission: true }],
    ['wrong retailer', { endpoint: 'synergy' }],
  ] as const)
    it('rejects ' + name, () =>
      assert.equal(strategyReview.safeParse({ ...row, ...patch }).success, false),
    )
  it('rejects duplicate targets, borrowed keys and changed terms independently', async () => {
    const commitment = hash(canonical([row]))
    await assert.rejects(verifyStrategies([row, row], commitment), /Duplicate/)
    await assert.rejects(
      verifyStrategies([{ ...row, postcode: '0870' }], commitment),
      /key mismatch/,
    )
    await assert.rejects(
      verifyStrategies([{ ...row, expiresAt: '2027-03-01T00:00:00Z' }], commitment),
      /Unreviewed/,
    )
  })
})
