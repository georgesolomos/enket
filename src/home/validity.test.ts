import assert from 'node:assert/strict'
import { it } from 'node:test'
import { createCorrection, pilot } from '../../test/fixtures/pilot.ts'
import { creditResolver, creditReview, sourceAges, validateObservations } from './validity.ts'

const at = '2026-12-26T00:00:00Z'
const stale = { observedAt: '2026-12-19T00:00:00Z', failed: false }
const current = { observedAt: at, failed: false }
it('ages neighbouring observations separately and rejects incomplete or retimed evidence', () => {
  const rows = [{ key: 'old' }, { key: 'new', lastUpdated: at }]
  const records = { old: stale, new: current }
  validateObservations(records, rows, at)
  const ages = sourceAges(records, Date.parse(at))
  assert.equal(ages['old']?.stale, false)
  assert.equal(ages['new']?.ageMs, 0)
  assert.equal(ages['new']?.stale, false)
  assert.throws(() => validateObservations({ old: stale }, rows, at), /count/)
  assert.throws(() => validateObservations({ old: stale, new: stale }, rows, at), /chronology/)
  assert.throws(() => validateObservations(records, rows, stale.observedAt), /chronology/)
})

it('only uses a correction within the exact interval and restores a listed zero on expiry', () => {
  const catalogue = pilot([createCorrection()])
  const reviews = catalogue.versions.slice(0, 4).map((v) =>
    creditReview.parse({
      key: v.key,
      from: at,
      until: '2026-12-27T00:00:00Z',
      fallback: {
        basis: 'listed',
        audPerKWh: '0',
        applies: { from: '2026-12-01', through: '2027-01-31' },
      },
    }),
  )
  const resolve = creditResolver(catalogue, reviews)
  const start = Date.parse(at)
  const read = (time: number) => resolve(time).versions[0]!.retailer
  assert.deepEqual(read(start - 1), reviews[0]!.fallback)
  assert.equal(read(start).basis, 'corrected')
  assert.equal(read(start + 86400000 - 1).basis, 'corrected')
  assert.deepEqual(read(start + 86400000), reviews[0]!.fallback)
  assert.equal(read(start).basis, 'corrected')
  assert.throws(() => creditResolver(catalogue, []), /mismatch/)
  assert.throws(() => creditResolver(catalogue, [reviews[1]!, ...reviews.slice(1)]), /mismatch/)
  assert.throws(() => creditReview.parse({ ...reviews[0], until: at }))
  assert.throws(() => creditReview.parse({ ...reviews[0], fallback: read(start) }))
})

it('never accepts inherited observations even if the key count matches', () => {
  const sources = Object.assign(Object.create({ missing: current }), { unrelated: stale })
  assert.throws(
    () => validateObservations(sources, [{ key: 'missing' }], at),
    /Missing source observation/,
  )
})
