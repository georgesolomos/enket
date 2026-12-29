import assert from 'node:assert/strict'
import { it } from 'node:test'
import {
  at,
  coast,
  dates,
  mixed,
  network,
  recurring,
  timer,
  strategy,
} from '../../test/fixtures/national.ts'
import { buildRegionalRelease } from './build.ts'
import { openRegion } from './compare.ts'
import type { Revision } from './terms.ts'

async function open(rows: Revision[]) {
  const { manifest, files } = await buildRegionalRelease({
    ...dates,
    locations: [{ postcode: '2113', networks: [coast.distributor] }],
    networks: [network(mixed(rows))],
  })
  return openRegion(manifest, files[coast.distributor]!)
}
const home = { postcode: '2113', solar: false, battery: true }
it('keeps the filtered star, exact lookup and pin without promoting an unpriced example', async () => {
  const base = recurring(),
    action = timer(),
    routine = strategy()
  const compare = await open([base, action, routine])
  const result = compare({
    at,
    home,
    current: routine.key,
    starredKeys: [base.key],
    search: 'timer',
    lookup: { planId: base.planId },
  }).comparison
  assert.deepEqual(result.lookup, [base.key])
  assert.deepEqual(result.comparison.displayKeys, [routine.key, action.key])
  assert.deepEqual(result.comparison.comparableKeys, [])
  assert.equal(result.filters.retained[0]?.status, 'filtered')
  assert.equal(result.reference?.status, 'held')
  result.versions[base.key]!.facts.name = 'edited'
  assert.equal(compare({ at, home }).comparison.versions[base.key]?.label, 'BUY')
})
it('excludes even a cheaper priced refusal or disputed pin from picks and switch invitations', async () => {
  const base = recurring(),
    blocked = recurring(coast, 'CHEAP')
  blocked.supplyAUD = '0'
  blocked.retailerControl = 'required'
  for (const enrolment of ['conditional', 'disputed'] as const) {
    const compare = await open([base, { ...blocked, enrolment }])
    const q = {
      at,
      home,
      retailerControl: enrolment === 'conditional' ? ('decline' as const) : ('allow' as const),
    }
    const cost = compare(q).comparison
    assert.deepEqual(cost.comparison.comparableKeys, [base.key])
    assert.deepEqual(cost.recommendations.suggestedKeys, [base.key])
    assert.equal(cost.versions[blocked.key]?.switching, 'inspect-only')
    assert.equal(compare({ ...q, current: blocked.key }).comparison.comparison.annualPick, base.key)
  }
})
it('reverses both picks and exact pin differences at zero export', async () => {
  const base = recurring(),
    premium = { ...recurring(coast, 'SUN'), supplyAUD: '1.10', directAUDPerKWh: '0.10' }
  const compare = await open([base, premium])
  const q = {
    at,
    current: base.key,
    home: { ...home, solar: true, battery: false, solarYieldKWhPerKW: 6 },
  }
  assert.equal(compare(q).comparison.comparison.annualPick, premium.key)
  const limited = compare({ ...q, home: { ...q.home, exportLimitKW: 0 } }).comparison
  assert.equal(limited.comparison.annualPick, base.key)
  assert.equal(limited.reference?.status, 'indicative')
  assert.equal(limited.reference.savingsAUD[premium.key], '-40.15')
})
it('keeps a conditional shift separate from a free window, annual cost and active pin', async () => {
  const component = {
    ...strategy(),
    kind: 'shift' as const,
    clock: 'LOCAL' as const,
    date: '2027-01-12',
    unit: 'missing' as const,
    noon: '0.00',
    evening: '0.1',
    demandCharge: false,
  }
  const { rates: _, timing: _timing, ...terms } = component
  const compare = await open([terms, timer()])
  const c = compare({ at, home, freeHoursOnly: true, starredKeys: [terms.key] }).comparison
  assert.equal(c.versions[terms.key]?.shift?.comparison?.noonAUD, null)
  assert.deepEqual(c.comparison.displayKeys, [timer().key])
  assert.equal(c.filters.retained[0]?.status, 'filtered')
  assert.deepEqual(c.comparison.dailyOrder.unchanged, [])
})
it('keeps inspection but withholds a pin saving for a physically impossible requirement', async () => {
  const r = recurring()
  r.requires = ['grid-charging']
  const compare = await open([r])
  const c = compare({ at, home: { ...home, reserveKWh: 32 }, current: r.key }).comparison
  assert.deepEqual(c.reference, { key: r.key, status: 'held', reasons: ['equipment'] })
  assert.equal(c.versions[r.key]?.switching, 'inspect-only')
  assert.equal(c.comparison.annualPick, null)
})

it('chooses the same plan with the default and an identical explicit reserve', async () => {
  const required = recurring(coast, 'REFILL')
  required.requires = ['grid-charging', 'stored-sales']
  const base = { ...recurring(), supplyAUD: '2' }
  const compare = await open([required, base])
  for (const [usableKWh, reserveKWh] of [
    [1.5, 1.5],
    [2, 2],
    [2.01, 2],
  ] as const) {
    const battery = { ...home, usableKWh }
    const result = compare({ at, home: battery }).comparison
    assert.deepEqual(result, compare({ at, home: { ...battery, reserveKWh } }).comparison)
    const full = usableKWh <= 2
    assert.equal(result.comparison.annualPick, full ? base.key : required.key)
    const row = result.versions[required.key]!
    assert.deepEqual(row.exclusions, full ? ['grid-charging', 'stored-sales'] : [])
    assert.equal(row.switching, full ? 'inspect-only' : 'check-eligibility')
    assert.equal(row.summer?.storedSolarKWh, '0')
    assert.equal(row.storedExportPermission, 'unknown')
  }
})
