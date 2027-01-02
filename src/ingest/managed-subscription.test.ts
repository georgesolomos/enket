import assert from 'node:assert/strict'
import { it } from 'node:test'
import { recurring, settings } from '../../test/fixtures/national.ts'
import { access, visible } from '../national/access.ts'
import { request } from '../national/request.ts'
import { recurringCosts } from '../national/recurring.ts'
import type { Recurring } from '../national/terms.ts'
import { holdSubscription } from './managed-subscription.ts'

const at = '2027-01-02T00:00:00Z'
function extra(): Recurring {
  return {
    ...recurring(),
    endpoint: 'engie',
    distributor: 'SA Power Networks',
    postcode: '5000',
    planId: 'ENG1230060MRE1@EME',
    sha256: '350da006ca1e86cbfd66bf1d69d016d8d5a89810887330023fcc356c429afac7',
    lastUpdated: '2026-12-16T00:54:55.512Z',
    effectiveFrom: '2026-12-16T00:00:00.000Z',
    reviewedAt: at,
    imports: null,
    directAUDPerKWh: null,
    creditDates: 'revision',
    schedule: {
      clock: 'LOCAL',
      buy: {
        default: null,
        periods: [
          {
            days: 'daily',
            from: '00:00',
            until: '24:00',
            price: '0',
            allowance: { firstKWh: 11, excess: '0' },
          },
        ],
      },
      sell: { default: '0', periods: [] },
    },
    automatic: {
      circuits: [],
      changes: null,
      guaranteed: null,
      metering: null,
      membership: null,
      holds: [],
    },
  }
}

it('keeps Extra visible without promising a free refill or control', () => {
  const row = extra()
  holdSubscription(row)
  assert.deepEqual(row.automatic!.holds, ['monthly-allowance-and-retailer-control'])
  assert.ok(row.checks.some((c) => c.includes('654')))
  const q = request.parse({ at, home: { postcode: '5000', solar: true, battery: true } })
  assert.equal(visible(row, q), true)
  assert.equal(visible(row, { ...q, noVppOnly: true }), false)
  assert.equal(visible(row, { ...q, freeHoursOnly: true }), false)
  const refused = settings({}, { retailerControl: 'decline', vpp: 'decline' })
  assert.deepEqual(access(row, refused, 'no').ownerConflicts, ['vpp', 'retailerControl'])
  const willing = settings({}, { retailerControl: 'allow', vpp: 'allow' })
  const costs = recurringCosts(row, willing, '2027-01-02', Date.parse(at))
  assert.equal(costs.annual, null)
  assert.equal(costs.usageOnlyAUD, undefined)
  assert.equal(costs.summer.net, null)
  assert.equal(costs.winter.net, null)
})

it('withholds zero schedules without transferring the contract to other revisions', () => {
  for (const change of [
    { sha256: '0'.repeat(64) },
    { distributor: 'Ausgrid' },
    { controlledLoad: true },
    { offerType: 'STANDING' },
    { reviewedAt: '2027-01-01T23:59:59Z' },
  ]) {
    const row = extra()
    Object.assign(row, change)
    holdSubscription(row)
    assert.deepEqual(row.schedule!.buy, { default: null, periods: [] })
    assert.equal(row.retailerControl, 'not-indicated')
    assert.equal(row.vpp, 'not-indicated')
    assert.deepEqual(row.automatic!.holds, ['confirm subscription allowance and battery control'])
  }
})

it('preserves paid steps, including the final tier, and missing schedules', () => {
  for (const allowance of [
    { firstKWh: 11, excess: '0.01' },
    { firstKWh: 11, excess: '0', second: { nextKWh: 1, tail: '0.25' } },
  ]) {
    const row = extra()
    row.schedule!.buy.periods[0]!.allowance = allowance
    const before = structuredClone(row)
    holdSubscription(row)
    assert.deepEqual(row, before)
  }
  const row = extra()
  row.schedule!.buy.periods = []
  holdSubscription(row)
  assert.deepEqual(row.automatic!.holds, [])
})

it('flags the conflict between a listed separate circuit and the eligibility conditions', () => {
  const row = extra()
  row.planId = 'ENG1230059MRE1@EME'
  row.sha256 = 'd2a53921c08da683a48b23e738cd3feb72b79bb17523fafa87e34c17f53df918'
  row.lastUpdated = '2026-12-16T00:54:55.448Z'
  row.controlledLoad = true
  holdSubscription(row)
  assert.equal(row.enrolment, 'disputed')
  assert.ok(row.checks.some((c) => c.includes('PDF excludes controlled load')))
  assert.ok(row.checks.some((c) => c.includes('$30 a week')))
  assert.ok(access(row, settings(), 'yes').blocks.includes('disputed'))
})
