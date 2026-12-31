import assert from 'node:assert/strict'
import { it } from 'node:test'
import { createCatalogue } from '../../test/fixtures/catalogue.ts'
import { dodo } from '../../test/fixtures/offers/dodo.ts'
import { renewal, continuing, synthetic } from '../../test/fixtures/regions.ts'
import { ausnet } from '../ingest/regional-reviews.ts'
import { regulation, standingTargets, successor } from './rollover.ts'

const generated = '2027-06-25T00:00:00Z'
const midnight = Date.parse('2027-06-30T14:00:00Z')
const { key } = renewal
const entry = { key, postcode: '2250', review: continuing }
const targets = standingTargets([entry])

it('switches only at local midnight and retains the higher quantity past a review reminder', () => {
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
  assert.equal(get(end).window?.dailyKWh, 30)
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

it('binds a Dodo successor to only the reviewed circuit and holds the other after June', () => {
  const pilot = createCatalogue(dodo(), dodo({ controlledLoad: true }))
  const [general, controlled] = pilot.versions
  assert.ok(general?.family === 'dodo' && controlled?.family === 'dodo')
  const rows = () => standingTargets([], { pilot, daily: [] })
  assert.deepEqual(
    rows().map((r) => r.key),
    [general.key, controlled.key],
  )
  const next = { ...renewal, key: controlled.key, from: '12:00' as const, until: '15:00' as const }
  const evaluate = regulation(rows(), [next], generated)
  const cutoff = Date.parse('2027-06-30T14:30:00Z')
  assert.equal(evaluate(cutoff - 1, '5000')[controlled.key]?.window?.dailyKWh, 24)
  assert.equal(evaluate(cutoff, '5000')[controlled.key]?.window?.dailyKWh, 30)
  assert.equal(evaluate(cutoff, '5000')[general.key]?.reason, 'unreviewed-period')
  controlled.freeWindow!.reviewedSolarSharer = false
  assert.throws(() => regulation(rows(), [next], generated), /Wrong successor scope/)
})
