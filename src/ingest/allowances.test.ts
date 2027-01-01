import { it } from 'node:test'
import assert from 'node:assert/strict'
import { recurring } from '../../test/fixtures/national.ts'
import { dailyAllowances } from './allowances.ts'

function caseStudy() {
  const r = recurring()
  const { planId, endpoint, lastUpdated, sha256, distributor, reviewedAt, offerType } = r
  const d = {
    planId,
    endpoint,
    lastUpdated,
    sha256,
    distributor,
    reviewedAt,
    offerType,
    from: '11:00',
    until: '15:00',
    firstKWh: 28,
    battery: true,
    overnightExcess: true,
    evidence: 'https://example.org/price',
  }
  r.schedule = {
    clock: 'LOCAL',
    buy: {
      default: '0.25',
      periods: [{ from: '11:00', until: '15:00', days: 'daily', price: '0', allowance: null }],
    },
    sell: { default: null, periods: [] },
  }
  r.automatic = {
    holds: [],
    circuits: [],
    metering: null,
    changes: null,
    membership: null,
    guaranteed: null,
  }
  return { r, d }
}
it('applies a verified cap, battery requirement, and overnight excess together', () => {
  const { r, d } = caseStudy()
  const changed = new Set<string>()
  dailyAllowances([d], changed)(r)
  assert.deepEqual(r.schedule?.buy.periods[0]?.allowance, { firstKWh: 28, excess: '0.25' })
  assert.deepEqual(r.requires, ['battery'])
  assert.ok(r.checks.includes('smart meter'))
  assert.equal(changed.size, 0)
  assert.throws(() => dailyAllowances([d, d], changed), /Duplicate/)
})
it('retains unknown excess and never transfers a cap across hours or revisions', () => {
  const { r, d } = caseStudy()
  const changed = new Set<string>()
  dailyAllowances([{ ...d, overnightExcess: false, battery: false }], changed)(r)
  assert.deepEqual(r.schedule?.buy.periods[0]?.allowance, { firstKWh: 28, excess: null })
  for (const patch of [{ until: '14:00' }, { sha256: 'a'.repeat(64) }, { offerType: 'STANDING' }]) {
    const other = caseStudy().r
    dailyAllowances([{ ...d, ...patch }], changed)(other)
    assert.ok(other.automatic?.holds.includes('recheck changed free allowance'))
    assert.equal(other.schedule?.buy.periods[0]?.allowance, null)
  }
  assert.equal(changed.size, 1)
})
it('requires the matching time on every day when paid periods differ by weekday', () => {
  for (const complete of [false, true]) {
    const { r, d } = caseStudy()
    const band = r.schedule!.buy.periods[0]!
    band.days = 'weekdays'
    if (complete) r.schedule!.buy.periods.push({ ...band, days: 'weekends' })
    const changed = new Set<string>()
    dailyAllowances([d], changed)(r)
    assert.equal(changed.size, complete ? 0 : 1)
    for (const b of r.schedule!.buy.periods) assert.equal(b.allowance !== null, complete)
  }
})
