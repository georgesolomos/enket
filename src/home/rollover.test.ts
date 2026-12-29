import assert from 'node:assert/strict'
import { it } from 'node:test'
import { renewal, continuing, synthetic } from '../../test/fixtures/regions.ts'
import { ausnet } from '../ingest/regional-reviews.ts'
import { regulation, standingTargets, successor } from './rollover.ts'

const generated = '2027-06-25T00:00:00Z'
const midnight = Date.parse('2027-06-30T14:00:00Z')
const { key } = renewal
const entry = { key, postcode: '2250', review: continuing }
const targets = standingTargets([entry])

it('switches only at local midnight and stops a higher reviewed quantity at exact expiry', () => {
  const evaluate = regulation(targets, [renewal], generated)
  const get = (at: number) => evaluate(at, '2250')[key]!
  assert.equal(get(midnight - 1).window?.dailyKWh, 24)
  assert.deepEqual(get(midnight), {
    date: '2027-07-01',
    historicalExamples: true,
    status: 'conditional',
    reason: null,
    window: { clock: 'LOCAL', from: '11:00', until: '14:00', dailyKWh: 30 },
  })
  const end = Date.parse(renewal.expiresAt)
  assert.equal(get(end - 1).window?.dailyKWh, 30)
  assert.equal(get(end).window, null)
  assert.deepEqual(evaluate(midnight, '2000'), {})
  assert.equal(regulation(targets, [], generated)(midnight, '2250')[key]?.window, null)
})
it('never extends a review beyond the regulatory period', () => {
  const evaluate = regulation(
    targets,
    [{ ...renewal, expiresAt: '2028-08-01T00:00:00Z' }],
    generated,
  )
  const end = Date.parse('2028-06-30T14:00:00Z')
  assert.equal(evaluate(end - 1, '2250')[key]?.window?.dailyKWh, 30)
  assert.equal(evaluate(end, '2250')[key]?.window, null)
})
it('holds a partial final day and excludes the offer at its exact end', () => {
  const effectiveTo = '2027-07-02T01:00:00Z'
  const short = standingTargets([{ ...entry, review: { ...synthetic, effectiveTo } }])
  const evaluate = regulation(short, [renewal], generated)
  assert.equal(evaluate(midnight, '2250')[key]?.status, 'conditional')
  assert.equal(evaluate(Date.parse(effectiveTo) - 1, '2250')[key]?.reason, 'partial-day')
  assert.equal(evaluate(Date.parse(effectiveTo), '2250')[key]?.reason, 'outside-effective-dates')
})
it('rejects an unbound, duplicate, weaker or mismatched successor', () => {
  assert.throws(() => regulation(targets, [renewal, renewal], generated), /Duplicate/)
  assert.throws(() => regulation(targets, [renewal], '2027-06-23T23:59:59Z'), /after generation/)
  assert.throws(() => regulation(targets, [{ ...renewal, dailyKWh: 23 }], generated), /terms/)
  assert.throws(() => regulation(targets, [{ ...renewal, from: '12:00' }], generated), /terms/)
  assert.throws(() => successor.parse({ ...renewal, firstDay: '2027-06-30' }))
  assert.throws(() => successor.parse({ ...renewal, expiresAt: renewal.reviewedAt }))
  assert.throws(() => successor.parse({ ...renewal, gridPermission: true }))
  const closing = standingTargets([{ ...entry, review: synthetic }])
  assert.throws(() => regulation(closing, [renewal], generated), /outside offer/)
  const market = standingTargets([{ ...entry, review: ausnet[1] }])
  assert.throws(() => regulation(market, [renewal], generated), /scope/)
  const standing = standingTargets([{ ...entry, review: ausnet[0] }])
  assert.throws(() => regulation(standing, [renewal], generated), /scope/)
  assert.equal(regulation(standing, [], generated)(midnight, '2250')[key]?.window, null)
})
