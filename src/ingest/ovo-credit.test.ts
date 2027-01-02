import assert from 'node:assert/strict'
import { it } from 'node:test'
import { recurring, settings } from '../../test/fixtures/national.ts'
import { recurringCosts } from '../national/recurring.ts'
import { applyOvoCredit } from './ovo-credit.ts'

function evPlan() {
  const row = recurring(
    { postcode: '5024', distributor: 'SA Power Networks' },
    'OVO723777MRE23@EME',
  )
  row.endpoint = 'ovo-energy'
  row.sha256 = '29bd235e27e32783d619859ceb88160aeef9b0b6f021233da79eb5283fbad720'
  row.lastUpdated = '2026-09-30T14:07:55.315Z'
  row.effectiveFrom = '2026-10-01T00:00:00.000Z'
  row.reviewedAt = '2027-01-01T12:11:15Z'
  row.signUp = ['electric vehicle']
  row.supplyAUD = '1.7677'
  row.imports = null
  row.directAUDPerKWh = null
  row.schedule = {
    clock: 'LOCAL',
    buy: {
      default: '0.0409091',
      periods: [{ days: 'daily', from: '06:00', until: '24:00', price: '0.4114' }],
    },
    sell: { default: '0.01', periods: [] },
  }
  row.creditDates = { from: '2023-07-01', through: '2024-06-30' }
  return row
}
it('retains EV access and credits only direct exports at the verified cent per kWh', () => {
  const row = evPlan()
  const home = settings({ battery: false, solar: true, solarYieldKWhPerKW: 6, exportLimitKW: 1 })
  const price = () => recurringCosts(row, home, '2027-01-01', Date.parse(row.reviewedAt))
  assert.equal(price().annual, null)
  applyOvoCredit(row)
  assert.equal(row.creditDates, 'revision')
  assert.deepEqual(row.signUp, ['electric vehicle'])
  assert.equal(row.schedule?.stored, undefined)
  // 182 summer days of 8 kWh and 183 winter days of 6 kWh.
  assert.equal(price().annualBreakdownAUD?.exports, '25.54')
})
it('binds the second schedule separately to the complete source identity', () => {
  const row = evPlan()
  row.planId = 'OVO723748MRE23@EME'
  row.lastUpdated = '2026-09-30T14:07:54.770Z'
  applyOvoCredit(row)
  assert.notEqual(row.creditDates, 'revision')
  row.sha256 = 'ad2579967da93659102191e41264242beca3923cf5619e4f1ceb64535ddf9b7e'
  applyOvoCredit(row)
  assert.equal(row.creditDates, 'revision')
})
it('does not transfer the review to a changed or ambiguous credit, supply, or version', () => {
  const sell = { default: '0.44', periods: [] }
  for (const change of [
    { endpoint: 'elsewhere' },
    { distributor: 'Ausgrid' },
    { controlledLoad: true },
    { offerType: 'STANDING' as const },
    { planId: 'OVO723777MRE24@EME' },
    { lastUpdated: null },
    { sha256: '0'.repeat(64) },
    { effectiveFrom: '2026-10-02T00:00:00Z' },
    { effectiveTo: '2027-04-01T00:00:00Z' },
    { reviewedAt: '2027-01-01T12:11:14Z' },
    { creditDates: null },
    { creditDates: { from: '2023-07-01', through: '2024-07-01' } },
    { schedule: { ...evPlan().schedule!, sell } },
    { schedule: { ...evPlan().schedule!, stored: sell } },
  ]) {
    const row = { ...evPlan(), ...change }
    const before = structuredClone(row)
    applyOvoCredit(row)
    assert.deepEqual(row, before)
  }
})

it('binds the January pricing-table correction to the actual network, rate, and circuit', () => {
  const actual = () => {
    const r = evPlan()
    Object.assign(r, {
      planId: 'OVO704478MRE25@EME',
      sha256: '7ffad80b4b2eb49cc444dfe70767d5b6a7b1f3dd71aa6339de7ff9eb2157615b',
      lastUpdated: '2026-09-30T14:07:42.089Z',
      distributor: 'Ausgrid',
      controlledLoad: true,
      supplyAUD: '1.2421',
      reviewedAt: '2027-01-02T04:13:00Z',
      signUp: [],
    })
    r.schedule!.sell.default = '0.03'
    return r
  }
  const row = actual()
  applyOvoCredit(row)
  assert.equal(row.creditDates, 'revision')
  assert.match(row.checks.at(-1)!, /3¢\/kWh for direct solar on 2 Jan/)
  assert.equal(row.schedule?.stored, undefined)
  for (const change of [
    { reviewedAt: '2027-01-02T04:12:59Z' },
    { controlledLoad: false },
    { distributor: 'Energex' },
    { sha256: '1'.repeat(64) },
    { supplyAUD: '1.24' },
    { planId: 'OVO704478MRE26@EME' },
    { lastUpdated: null },
  ]) {
    const changed = actual()
    Object.assign(changed, change)
    applyOvoCredit(changed)
    assert.deepEqual(changed.creditDates, { from: '2023-07-01', through: '2024-06-30' })
  }
  const altered = actual()
  altered.schedule!.sell.default = '0.01'
  applyOvoCredit(altered)
  assert.notEqual(altered.creditDates, 'revision')
})
