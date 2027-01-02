import assert from 'node:assert/strict'
import { it } from 'node:test'
import {
  at,
  coast,
  dates,
  identity,
  mixed,
  missingFeedIn,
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
it('prices a filtered current plan without letting it win any period or fill an empty shortlist', async () => {
  const pin = { ...recurring(), retailerControl: 'required' as const }
  const alt = { ...recurring(coast, 'ALTERNATIVE'), supplyAUD: '1.10' }
  const compare = await open([pin, alt])
  const q = { at, home, current: pin.key, noVppOnly: true }
  const c = compare(q).comparison
  assert.equal(c.versions[pin.key]?.visible, false)
  assert.equal(c.reference?.status, 'indicative')
  // 10 cents more per day, plus GST, across 365 days.
  assert.equal(c.reference.savingsAUD[alt.key], '-40.15')
  assert.deepEqual(c.comparison.comparableKeys, [alt.key])
  assert.equal(c.comparison.leadingPair.status, 'held')
  assert.equal(c.comparison.annualPick, alt.key)
  assert.equal(c.comparison.summerPick, alt.key)
  assert.equal(c.comparison.winterPick, alt.key)
  const empty = compare({ ...q, shortlistOnly: true }).comparison
  assert.equal(empty.reference?.status, 'indicative')
  assert.equal(empty.comparison.annualPick, null)
  assert.equal(empty.comparison.summerPick, null)
  assert.equal(empty.comparison.winterPick, null)
  assert.equal(compare({ ...q, noVppOnly: false }).comparison.comparison.annualPick, pin.key)
})

it('keeps the exact choice and savings through a missed review', async () => {
  const base = recurring(),
    premium = { ...recurring(coast, 'SUN'), supplyAUD: '1.10', directAUDPerKWh: '0.10' }
  premium.expiresAt = '2027-01-01T00:00:00Z'
  const compare = await open([base, premium])
  const q = {
    at,
    current: base.key,
    home: { ...home, solar: true, battery: false, solarYieldKWhPerKW: 6 },
  }
  // 1 kW for eight summer hours and six winter hours. Six cents extra
  // per kWh on 2,554 kWh beats 365 days of 11 cents extra supply.
  const exporting = compare({ ...q, home: { ...q.home, exportLimitKW: 1 } }).comparison
  assert.equal(exporting.comparison.annualPick, premium.key)
  assert.equal(exporting.reference?.status, 'indicative')
  assert.equal(exporting.reference.savingsAUD[premium.key], '113.09')
  assert.equal(compare(q).comparison.comparison.annualPick, premium.key)
  const limited = compare({ ...q, home: { ...q.home, exportLimitKW: 0 } }).comparison
  assert.equal(limited.comparison.annualPick, base.key)
  assert.equal(limited.reference?.status, 'indicative')
  assert.equal(limited.reference.savingsAUD[premium.key], '-40.15')

  const later = compare({
    ...q,
    at: premium.expiresAt,
    home: { ...q.home, exportLimitKW: 1 },
    starredKeys: [premium.key],
  }).comparison
  assert.equal(later.comparison.annualPick, premium.key)
  assert.equal(later.versions[premium.key]?.saved.starred, true)
  assert.equal(later.reference?.status, 'indicative')
  assert.equal(later.reference.savingsAUD[premium.key], '113.09')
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
    [1.5, 0.15],
    [2, 0.2],
    [2.01, 0.201],
    [32, 3.2],
  ] as const) {
    const battery = { ...home, usableKWh }
    const result = compare({ at, home: battery }).comparison
    assert.deepEqual(result, compare({ at, home: { ...battery, reserveKWh } }).comparison)
    assert.equal(result.comparison.annualPick, required.key)
    const row = result.versions[required.key]!
    assert.deepEqual(row.exclusions, [])
    assert.equal(row.switching, 'check-eligibility')
    assert.equal(row.summer?.storedSolarKWh, '0')
    assert.equal(row.storedExportPermission, 'unknown')
  }
})

const sunny = { ...home, solar: true, solarYieldKWhPerKW: 6 }
const sorts = ['annual', 'summer', 'winter', 'retailer', 'name'] as const
const incomparable = { status: 'held', reason: 'incomparable' }

it('keeps an impossible bargain inspectable without using a hidden price', async () => {
  const cheap = recurring(coast, 'A')
  cheap.requires = ['solar']
  cheap.supplyAUD = '0.01'
  const valid = { ...recurring(), supplyAUD: '2' }
  const missing = { ...recurring(coast, 'B'), supplyAUD: null }
  const compare = await open([cheap, missing, valid])
  for (const sort of ['annual', 'summer', 'winter'] as const) {
    const c = compare({ at, home, sort }).comparison
    assert.deepEqual(c.comparison.displayKeys, [valid.key, cheap.key, missing.key])
    assert.deepEqual(c.comparison.comparableKeys, [valid.key])
    assert.equal(c.comparison.summerPick, valid.key)
    assert.equal(c.comparison.winterPick, valid.key)
    const row = c.versions[cheap.key]!
    const hold = { status: 'held', reasons: ['equipment'] }
    assert.deepEqual(row.annualAUD, hold)
    assert.deepEqual(row.summer?.netAUD, hold)
    assert.deepEqual(row.winter?.netAUD, hold)
    assert.equal(row.action, 'check-free-window')
    assert.equal(row.summer?.freeHouseKWh, '4')
  }
  const c = compare({ at, home, current: valid.key, exportPair: [valid.key, cheap.key] }).comparison
  assert.equal(c.reference?.status, 'indicative')
  assert.deepEqual(c.reference.savingsAUD, {})
  assert.deepEqual(c.crossovers, incomparable)
})

it('uses retailer, name and exact key for equal prices regardless of display or source order', async () => {
  const plan = (id: string, endpoint: string, name: string) => ({
    ...recurring(),
    ...identity(coast, id, endpoint),
    name,
  })
  const z = plan('Z', 'second', 'Alpha')
  const a = plan('A', 'first', 'Delta')
  const b = plan('B', 'first', 'Bravo')
  const other = plan('C', 'first', 'Bravo')
  const ties = [b.key, other.key].sort()
  const expected = [...ties, a.key, z.key]
  const input = [z, a, b, other]
  for (const rows of [input, input.toReversed()]) {
    const compare = await open(rows)
    const reversed = compare({
      at,
      home: sunny,
      sort: 'name',
      descending: true,
      current: b.key,
    }).comparison
    assert.deepEqual(reversed.comparison.matchingKeys, [a.key, ...ties, z.key])
    for (const sort of sorts) {
      const c = compare({ at, home: sunny, sort, current: a.key }).comparison
      const rest = sort === 'name' ? [z.key, ...ties] : [...ties, z.key]
      assert.deepEqual(c.comparison.displayKeys, [a.key, ...rest], sort)
      assert.deepEqual(c.comparison.comparableKeys, expected, sort)
      assert.equal(c.comparison.annualPick, ties[0])
      assert.equal(c.comparison.summerPick, ties[0])
      assert.equal(c.comparison.winterPick, ties[0])
      assert.equal(c.comparison.summerTie, true)
      assert.equal(c.comparison.winterTie, true)
      assert.ok('summer' in c.crossovers && c.crossovers.summer.status === 'indicative')
      assert.deepEqual(c.crossovers.summer.keys, ties)
    }
  }
})

it('orders matching rows independently of the pin, keeping exact ties and missing costs last on reversal', async () => {
  const base = recurring(coast, 'A')
  const tied = recurring(coast, 'B')
  const lower = { ...recurring(coast, 'C'), supplyAUD: '0' }
  const held = { ...recurring(coast, 'D'), supplyAUD: null }
  const compare = await open([held, tied, lower, base])
  for (const sort of ['annual', 'summer', 'winter'] as const) {
    const query = { at, home, current: base.key, sort }
    const asc = compare(query).comparison
    const desc = compare({ ...query, descending: true }).comparison
    assert.deepEqual(asc.comparison.matchingKeys, [lower.key, base.key, tied.key, held.key])
    assert.deepEqual(desc.comparison.matchingKeys, [base.key, tied.key, lower.key, held.key])
    assert.deepEqual(desc.comparison.selectedPair, asc.comparison.selectedPair)
    assert.deepEqual(desc.reference, asc.reference)
    const filtered = compare({ ...query, shortlistOnly: true, starredKeys: [lower.key] }).comparison
    assert.deepEqual(filtered.comparison.matchingKeys, [lower.key])
    assert.deepEqual(filtered.comparison.displayKeys, [base.key, lower.key])
  }
})

it('orders exact costs even when the displayed prices tie', async () => {
  const a = { ...recurring(coast, 'A'), supplyAUD: '1.000000000000000001' }
  const b = recurring(coast, 'B')
  const compare = await open([a, b])
  for (const sort of ['annual', 'summer', 'winter'] as const) {
    const c = compare({ at, home, sort }).comparison
    assert.deepEqual(c.versions[a.key]?.annualAUD, c.versions[b.key]?.annualAUD)
    assert.deepEqual(
      compare({ at, home, sort, current: a.key }).comparison.comparison.matchingKeys,
      [b.key, a.key],
    )
    assert.deepEqual(
      compare({ at, home, sort, current: b.key, descending: true }).comparison.comparison
        .matchingKeys,
      [a.key, b.key],
    )
    assert.deepEqual(c.comparison.displayKeys, [b.key, a.key])
    assert.equal(c.comparison.annualPick, b.key)
    assert.equal(c.comparison.summerTie, false)
    assert.equal(c.comparison.winterTie, false)
  }
})

it('keeps annual-only holds out of picks while sorting supported seasonal days', async () => {
  const current = recurring()
  const short = {
    ...recurring(coast, 'SHORT'),
    supplyAUD: '0',
    effectiveTo: '2027-01-01T00:00:00Z',
  }
  const compare = await open([short, current])
  const c = compare({ at, home, sort: 'winter' }).comparison
  assert.deepEqual(c.comparison.displayKeys, [short.key, current.key])
  assert.equal(c.comparison.winterPick, current.key)
  assert.deepEqual(c.versions[short.key]?.annualAUD, { status: 'held', reasons: ['offer-end'] })
  assert.equal(c.versions[short.key]?.winter?.netAUD.status, 'indicative')
  assert.deepEqual(compare({ at, home, sort: 'annual' }).comparison.comparison.displayKeys, [
    current.key,
    short.key,
  ])
})

it('retains both kinds of filtered keys without restoring a filtered or refused alternative', async () => {
  const base = recurring()
  const star = recurring(coast, 'STAR')
  const kept = recurring(coast, 'KEEP')
  kept.vpp = 'required'
  const compare = await open([star, kept, base])
  const q = {
    at,
    home: sunny,
    starredKeys: [star.key],
    keptKeys: [kept.key],
    vpp: 'decline' as const,
  }
  const c = compare({ ...q, search: 'BUY', exportPair: [base.key, star.key] }).comparison
  assert.deepEqual(c.filters.retained, [
    { key: star.key, status: 'filtered', starred: true, kept: false },
    { key: kept.key, status: 'filtered', starred: false, kept: true },
  ])
  assert.deepEqual(c.comparison.displayKeys, [base.key])
  assert.deepEqual(c.recommendations.suggestedKeys, [base.key])
  assert.equal(c.versions[kept.key]?.saved.kept, true)
  assert.equal(c.versions[star.key]?.saved.starred, true)
  assert.deepEqual(c.crossovers, incomparable)
  const pinned = compare({ ...q, current: base.key, search: 'BUY' }).comparison
  assert.equal(pinned.reference?.status, 'indicative')
  assert.deepEqual(pinned.reference.savingsAUD, {})
  const shown = compare({ ...q, exportPair: [base.key, kept.key] }).comparison
  assert.equal(shown.versions[kept.key]?.switching, 'inspect-only')
  assert.deepEqual(shown.crossovers, incomparable)
  assert.ok(!shown.recommendations.suggestedKeys.includes(kept.key))
  assert.deepEqual(compare({ ...q, shortlistOnly: true }).comparison.comparison.displayKeys, [
    star.key,
  ])
})

for (const enrolment of ['closed', 'disputed'] as const) {
  it('allows an explicit ' + enrolment + ' reference only for inspection', async () => {
    const pin = { ...recurring(), enrolment }
    const alt = { ...recurring(coast, 'ALT'), supplyAUD: '1.10' }
    const compare = await open([alt, pin])
    const q = { at, home: sunny, current: pin.key, search: 'alt' }
    const c = compare({ ...q, exportPair: [alt.key, pin.key] }).comparison
    assert.deepEqual(c.comparison.displayKeys, [pin.key, alt.key])
    assert.deepEqual(c.comparison.comparableKeys, [alt.key])
    assert.deepEqual(c.recommendations.suggestedKeys, [alt.key])
    assert.equal(c.versions[pin.key]?.switching, 'inspect-only')
    assert.equal(c.reference?.status, 'indicative')
    assert.equal(c.reference.savingsAUD[alt.key], '-40.15')
    assert.ok('summer' in c.crossovers && c.crossovers.summer.status === 'indicative')
    assert.deepEqual(c.crossovers.summer.keys, [alt.key, pin.key])
    assert.equal(c.comparison.leadingPair.status, 'held')
    assert.equal(c.comparison.selectedPair.status, 'indicative')
    assert.equal(c.comparison.selectedPair.differenceAUD, '40.15')
    assert.equal(c.comparison.selectedPair.close, true)
    assert.deepEqual(compare(q).comparison.crossovers, incomparable)
    const reverse = compare({
      at,
      home: sunny,
      current: alt.key,
      exportPair: [alt.key, pin.key],
    }).comparison
    assert.deepEqual(reverse.crossovers, incomparable)
    assert.equal(reverse.reference?.status, 'indicative')
    assert.deepEqual(reverse.reference.savingsAUD, {})
  })
}

for (const [reason, change] of [
  ['retailerControl', { retailerControl: 'required' }],
  ['controlled-load', { controlledLoad: true }],
  ['outside-effective-dates', { effectiveTo: at }],
  ['equipment', { requires: ['no-solar' as const] }],
  ['missing-supply', { supplyAUD: null }],
] as const) {
  it('holds both savings and the explicit reference curve for ' + reason, async () => {
    const pin = recurring()
    Object.assign(pin, change, { enrolment: 'closed' })
    const alt = recurring(coast, 'ALT')
    const compare = await open([pin, alt])
    const c = compare({
      at,
      home: sunny,
      current: pin.key,
      retailerControl: 'decline',
      exportPair: [pin.key, alt.key],
    }).comparison
    assert.deepEqual(c.reference, { key: pin.key, status: 'held', reasons: [reason] })
    assert.deepEqual(c.crossovers, incomparable)
    assert.equal(c.comparison.selectedPair.status, 'held')
    assert.equal(c.comparison.leadingPair.status, 'held')
    assert.equal(c.comparison.annualPick, alt.key)
  })
}

it('keeps general supply out of comparisons when the home needs controlled load', async () => {
  const pin = recurring()
  const alt = recurring(coast, 'ALT')
  const compare = await open([pin, alt])
  const c = compare({
    at,
    home: sunny,
    current: pin.key,
    circuit: 'yes',
    exportPair: [pin.key, alt.key],
  }).comparison
  assert.deepEqual(c.reference, { key: pin.key, status: 'held', reasons: ['controlled-load'] })
  assert.deepEqual(c.crossovers, incomparable)
  assert.deepEqual(c.comparison.comparableKeys, [])
  assert.deepEqual(c.recommendations.suggestedKeys, [])
})

it('keeps tied daily orders in retailer order when names and the pin disagree', async () => {
  const flat = (id: string, retailer: string) => ({
    ...strategy(coast, id),
    ...identity(coast, id, retailer),
    rates: {
      dailyAUD: '1',
      middayAUDPerKWh: '0.20',
      eveningAUDPerKWh: '0.20',
      nightAUDPerKWh: '0.20',
    },
  })
  const a = flat('A', 'second')
  const b = flat('B', 'first')
  const compare = await open([a, b])
  for (const sort of sorts) {
    const { comparison } = compare({ at, home, current: a.key, sort }).comparison
    assert.deepEqual(comparison.displayKeys, [a.key, b.key])
    assert.deepEqual(comparison.dailyOrder, { unchanged: [b.key, a.key], shifted: [b.key, a.key] })
  }
})

it('keeps a timer at the former review cutoff while the listed revision remains effective', async () => {
  const expiresAt = '2027-01-01T00:00:00Z'
  const r = { ...timer(), expiresAt }
  const compare = await open([r])
  const read = (instant: string) => compare({ at: instant, home }).comparison.versions[r.key]!
  assert.equal(read('2026-12-31T23:59:59.999Z').currentTimer?.status, 'indicative')
  assert.equal(read(expiresAt).currentTimer?.status, 'indicative')
  assert.deepEqual(read(expiresAt).datedExamples, read(at).datedExamples)
})

it('respects separate refusals on a cheaper reviewed VPP offer even with filters off', async () => {
  const base = recurring()
  const cheaper = recurring(coast, 'ADD-ON')
  cheaper.supplyAUD = '0'
  cheaper.vpp = 'assumed-required'
  cheaper.retailerControl = 'required'
  const compare = await open([base, cheaper])
  const willing = { at, home, vpp: 'allow', retailerControl: 'allow' } as const
  const choice = compare(willing).comparison
  assert.equal(choice.comparison.annualPick, cheaper.key)
  assert.equal(choice.versions[cheaper.key]?.retailerControlPermission, 'unknown')
  assert.equal(choice.versions[cheaper.key]?.storedExportPermission, 'unknown')
  assert.equal(choice.versions[cheaper.key]?.rewardEligibility, 'unknown')

  for (const refusal of ['vpp', 'retailerControl']) {
    const result = compare({ ...willing, [refusal]: 'decline' }).comparison
    const row = result.versions[cheaper.key]
    assert.equal(row?.visible, true)
    assert.deepEqual(row?.ownerConflicts, [refusal])
    assert.equal(row?.switching, 'inspect-only')
    assert.deepEqual(result.recommendations.suggestedKeys, [base.key])
    assert.equal(result.comparison.annualPick, base.key)
  }
})
it('keeps exact seasonal trade-offs, reference direction and order at a displayed $50', async () => {
  const a = recurring(coast, 'A'),
    b = recurring(coast, 'B')
  for (const plan of [a, b]) {
    plan.purchaseGST = 'included'
    plan.imports!.window = null
  }
  a.imports!.midday = '0.10'
  b.imports!.midday = '0.65'
  // Summer adds $2.20 for 182 days against $0.96 saved on 365 supply charges.
  for (const [supplyAUD, close] of [
    ['0.039999999999999999', true],
    ['0.04', false],
    ['0.040000000000000001', false],
  ] as const) {
    const compare = await open([{ ...b, supplyAUD }, a])
    const q = { at, home: { ...home, battery: false, heatingKW: 0 }, current: b.key }
    const c = compare(q).comparison
    const gap = c.comparison.leadingPair
    assert.equal(gap.status, 'indicative')
    assert.deepEqual(gap.keys, [a.key, b.key])
    assert.equal(gap.differenceAUD, '-50')
    assert.equal(gap.close, close)
    assert.equal(gap.summer.differenceAUD, '-225.68')
    assert.equal(gap.winter.differenceAUD, '175.68')
    assert.equal(gap.seasonalTradeOff, true)
    assert.equal(c.reference?.status, 'indicative')
    assert.equal(c.reference.savingsAUD[a.key], '50')
    assert.equal(c.reference.differences[a.key]?.close, close)
    assert.equal(c.reference.differences[a.key]?.cheaperKey, a.key)
    assert.equal(c.comparison.annualPick, a.key)
    assert.equal(c.comparison.winterPick, b.key)
  }
})
it('uses the seasonal leaders for ties even when a third plan trails for the year', async () => {
  const a = recurring(coast, 'A'),
    b = recurring(coast, 'B'),
    c = recurring(coast, 'C')
  // With no winter midday demand, C saves $1.10/day on supply.
  // Its high summer midday price leaves A and B tied for the year ahead of C.
  c.supplyAUD = '0'
  c.imports!.window = null
  c.imports!.midday = '1'
  const compare = await open([a, b, c])
  const { comparison } = compare({ at, home: { ...home, battery: false, heatingKW: 0 } }).comparison
  assert.equal(comparison.summerTie, true)
  assert.equal(comparison.winterTie, false)
  assert.equal(comparison.winterPick, c.key)
  assert.deepEqual(comparison.comparableKeys, [a.key, b.key, c.key])
})

it('counts the leap day in a rolling 365 days before declaring the cheaper plan', async () => {
  const a = recurring(coast, 'A'),
    b = recurring(coast, 'B')
  for (const r of [a, b]) {
    r.imports!.window = null
    r.purchaseGST = 'included'
  }
  a.imports!.midday = '0.10'
  b.imports!.midday = '0.20'
  b.supplyAUD = '0.80'
  const compare = await open([a, b])
  const query = { home: { ...home, battery: false, heatingKW: 0 }, current: b.key }
  // A saves 20 cents per warm day, B saves 20 cents per cold day.
  for (const [start, end, leader, saving] of [
    ['2027-05-01', '2028-04-29', a.key, '0.2'],
    ['2028-05-01', '2029-04-30', b.key, '-0.2'],
  ] as const) {
    const c = compare({ ...query, at: start + 'T00:00:00+10:00' }).comparison
    assert.equal(c.comparison.annualPick, leader)
    assert.equal(c.reference?.status, 'indicative')
    assert.equal(c.reference.savingsAUD[a.key], saving)
    assert.deepEqual(c.versions[a.key]!.period, { from: start, through: end })
  }
})

it('does not change a crossover or its tied range when only the financial threshold changes', async () => {
  const a = recurring(coast, 'A'),
    b = recurring(coast, 'B')
  for (const r of [a, b]) {
    r.purchaseGST = 'included'
    r.directAUDPerKWh = '0'
  }
  b.supplyAUD = '1.10'
  a.sale = { from: '18:00', until: '21:00', firstKWh: 2, first: '0.10', tail: '0.05' }
  b.sale = { ...a.sale, firstKWh: 1, first: '0.20', tail: '0.10' }
  const compare = await open([b, a])
  const q = {
    at,
    home: { ...sunny, exportLimitKW: 1 },
    current: a.key,
    strategy: 'maximise-earnings' as const,
  }
  const first = compare(q).comparison
  assert.ok('summer' in first.crossovers && first.crossovers.summer.status === 'indicative')
  assert.deepEqual(first.crossovers.summer.ties, [
    { fromKWh: '1', throughKWh: '2', leaderBefore: a.key, leaderAfter: b.key, reversal: true },
  ])
  for (const [closeThresholdAUD, close] of [
    [18.24, false],
    [18.25, false],
    [18.26, true],
    [50, true],
  ] as const) {
    const c = compare({ ...q, closeThresholdAUD }).comparison
    assert.equal(c.comparison.leadingPair.status, 'indicative')
    assert.equal(c.comparison.leadingPair.close, close)
    assert.equal(c.comparison.annualPick, b.key)
    assert.equal(c.reference?.status, 'indicative')
    assert.equal(c.reference.differences[b.key]?.differenceAUD, '18.25')
    assert.deepEqual(c.crossovers, first.crossovers)
  }
})
it('uses household prices only for savings against comparable local offers', async () => {
  const r = recurring()
  const compare = await open([r])
  const manual = {
    postcode: home.postcode,
    distributor: coast.distributor,
    name: 'Local bill',
    supplyAUD: '1',
    usageAUDPerKWh: '0.30',
  }
  const q = { at, home: { ...home, battery: false }, manual }
  const c = compare(q).comparison
  assert.deepEqual(c.comparison.comparableKeys, [r.key])
  assert.equal(c.reference?.status, 'indicative')
  // 182 summer days at $5.80, 183 winter at $10.24 vs $5.50 daily.
  assert.equal(c.reference.savingsAUD[r.key], '922.02')
  assert.equal(compare({ ...q, circuit: 'yes' }).comparison.reference?.status, 'held')
})
it('ranks reviewed schedules, maps dates and retains the same bill outside the ranking', async () => {
  const make = (id: string, price: string, from = '16:00', until = '20:00') => ({
    ...recurring(coast, id),
    purchaseGST: 'included' as const,
    imports: null,
    directAUDPerKWh: null,
    schedule: {
      clock: 'LOCAL' as const,
      buy: { default: '0.30', periods: [{ from, until, days: 'daily' as const, price }] },
      sell: { default: null, periods: [] },
    },
  })
  const b = make('B', '0.40')
  const q = { at, home: { ...home, battery: false }, usage: 'timed' as const }
  const early = await open([make('A', '0.60'), b])
  assert.equal(early(q).comparison.comparison.annualPick, b.key)
  const a = make('A', '0.60', '19:00', '23:00')
  const late = await open([a, b])
  const manual = {
    ...coast,
    name: 'My bill',
    supplyAUD: '1',
    usageAUDPerKWh: '0.30',
    periods: { buy: a.schedule.buy.periods, sell: [] },
  }
  const result = late({ ...q, manual }).comparison
  assert.deepEqual(result.comparison.comparableKeys, [a.key, b.key])
  assert.equal(result.reference?.status, 'indicative')
  assert.equal(result.reference.differences[a.key]?.tie, true)
  assert.equal(result.reference.differences[b.key]?.differenceAUD, '-73')
  assert.deepEqual(result.crossovers.summer, { status: 'held', reason: 'scheduled-curve' })
  const preview = result.versions[a.key]!.timeline[0]!
  assert.ok(preview.date)
  assert.equal(preview.bands.find((x) => x.from === '19:00')?.priceAUDPerKWh, '0.60')
  assert.equal(late({ ...q, usage: 'single' }).comparison.comparison.annualPick, null)
})

it('shows unpriced listings only on their supply, outside rankings, rate filters, and reviews', async () => {
  const p = mixed([recurring()])
  p.sites.push({ ...p.sites[0]!, postcode: '2000', gaps: ['Prepayment needs a separate meter'] })
  const offer = {
    name: 'BUY',
    planId: 'OPAQUE@X',
    endpoint: 'example',
    lastUpdated: dates.generatedAt,
    observedAt: dates.generatedAt,
    effectiveFrom: at,
    effectiveTo: dates.reviewAfter,
    sha256: 'a'.repeat(64),
    controlledLoad: true,
    offerType: 'MARKET' as const,
  }
  p.listings = [
    { postcodes: ['2113', '2000'], offers: [offer] },
    { postcodes: ['2113'], offers: [{ ...offer, planId: 'ONLY' }] },
  ]
  const { manifest, files } = await buildRegionalRelease({
    ...dates,
    locations: p.sites.map(({ postcode }) => ({ postcode, networks: [p.distributor] })),
    networks: [network(p)],
  })
  const raw = files[p.distributor]!
  assert.equal(raw.split('OPAQUE@X').length, 2)
  const compare = await openRegion(manifest, raw)
  const result = compare({ at, home, shortlistOnly: true, current: recurring().key }).comparison
  assert.equal(result.listings?.length, 2)
  assert.deepEqual(result.comparison.matchingKeys, [])
  assert.deepEqual(result.comparison.displayKeys, [recurring().key])
  result.listings![0]!.name = 'edited'
  const other = compare({ at, home: { ...home, postcode: '2000' } }).comparison
  assert.deepEqual(other.listings, [offer])
  assert.equal(result.gaps, undefined)
  assert.deepEqual(other.gaps, ['Prepayment needs a separate meter'])
  assert.deepEqual(other.recommendations.suggestedKeys, [])
  assert.equal(other.comparison.annualPick, null)
  assert.deepEqual(other.versions, {})
  for (const when of [dates.generatedAt, dates.reviewAfter])
    assert.deepEqual(compare({ at: when, home }).comparison.listings, [])
})

it('a flat offer beats the free window only after a charging refusal', async () => {
  const flat = recurring(coast, 'FLAT')
  const capped = recurring(coast, 'CAPPED')
  for (const row of [flat, capped]) {
    row.purchaseGST = 'included'
    row.imports = null
    row.directAUDPerKWh = null
  }
  flat.schedule = {
    clock: 'LOCAL',
    buy: { default: '0.20', periods: [] },
    sell: { default: null, periods: [] },
  }
  capped.supplyAUD = '1.30'
  capped.schedule = {
    clock: 'LOCAL',
    buy: {
      default: '0.42',
      periods: [
        {
          from: '11:00',
          until: '15:00',
          days: 'daily',
          price: '0',
          allowance: { firstKWh: 30, excess: null },
        },
      ],
    },
    sell: { default: null, periods: [] },
  }
  const compare = await open([flat, capped])
  const query = { at, home, current: flat.key }
  const first = compare(query).comparison
  // 182 days at 16 kWh and 183 at 30.8. A flat price cannot pay for losses.
  assert.equal(first.versions[flat.key]!.winter?.paidChargeKWh, '0')
  assert.ok(first.reference?.status === 'indicative')
  assert.equal(first.reference.annualAUD, '2074.68')
  // Winter leaves 11.2 kWh for storage, delivering 10.108 of 12 kWh.
  assert.equal(first.versions[capped.key]!.winter?.freeChargeKWh, '11.2')
  assert.deepEqual(first.versions[capped.key]!.annualAUD, {
    status: 'indicative',
    value: '619.91912',
  })
  assert.equal(first.comparison.annualPick, capped.key)

  const veto = compare({ ...query, gridCharging: 'decline' }).comparison
  assert.equal(veto.comparison.annualPick, flat.key)
  assert.deepEqual(veto.versions[capped.key]!.annualAUD, { status: 'indicative', value: '2314.1' })
  assert.equal(veto.versions[capped.key]!.winter?.freeHouseKWh, '18.8')
  assert.equal(veto.versions[capped.key]!.winter?.freeChargeKWh, '0')

  const colder = compare({ ...query, home: { ...home, heatingKW: 8 } }).comparison
  assert.deepEqual(colder.versions[capped.key]!.annualAUD, {
    status: 'held',
    reasons: ['unknown-excess'],
  })
  assert.deepEqual(colder.comparison.comparableKeys, [flat.key])
})

it('keeps a restricted bill reference separate from ordinary switches and savings', async () => {
  const card = recurring(coast, 'CARD')
  card.signUp = ['Seniors Card']
  const ordinary = { ...recurring(), supplyAUD: '1.10' }
  const compare = await open([card, ordinary])
  const q = { at, home, current: ordinary.key, lookup: { planId: card.planId } }
  const first = compare(q).comparison
  assert.deepEqual(first.lookup, [card.key])
  assert.equal(first.reference?.status, 'indicative')
  assert.deepEqual(first.reference.savingsAUD, {})
  assert.deepEqual(first.recommendations.suggestedKeys, [])
  const pin = compare({ ...q, current: card.key }).comparison
  assert.equal(pin.reference?.status, 'indicative')
  assert.equal(pin.reference.savingsAUD[ordinary.key], '-40.15')
  const only = compare({ ...q, shortlistOnly: true, starredKeys: [card.key] }).comparison
  const opted = compare({ ...q, includeOffers: { seniors: true, ev: false } }).comparison
  assert.equal(opted.reference?.status, 'indicative')
  assert.equal(opted.reference.savingsAUD[card.key], '40.15')
  for (const pick of ['annualPick', 'summerPick', 'winterPick'] as const) {
    assert.equal(first.comparison[pick], ordinary.key)
    assert.equal(only.comparison[pick], null)
    assert.equal(opted.comparison[pick], card.key)
    assert.equal(compare(q).comparison.comparison[pick], ordinary.key)
  }
})

it('compares active prices for a year without extending sign-up or expired credits', async () => {
  const base = recurring()
  const short = {
    ...recurring(coast, 'SHORT'),
    supplyAUD: '1.10',
    directAUDPerKWh: '0.10',
    effectiveTo: '2027-01-01T00:00:00Z',
    creditDates: { from: '2026-12-29', through: '2026-12-29' },
  }
  const compare = await open([base, short])
  const q = {
    at,
    home: { ...home, battery: false, solar: true, solarYieldKWhPerKW: 6, exportLimitKW: 1 },
    current: base.key,
  }
  const estimate = compare({ ...q, estimateAtListedRates: true }).comparison
  const row = estimate.versions[short.key]!
  assert.deepEqual(row.projectedEnds, { offer: true, credit: true })
  assert.deepEqual(row.facts, short)
  assert.equal(estimate.comparison.annualPick, short.key)
  assert.equal(estimate.reference?.status, 'indicative')
  // 2,554 kWh at 6 cents more, less 365 days of 11 cents extra supply.
  assert.equal(estimate.reference.savingsAUD[short.key], '113.09')
  assert.equal(compare(q).comparison.versions[short.key]?.annualAUD.status, 'held')
  const later = compare({
    ...q,
    estimateAtListedRates: true,
    at: '2026-12-30T04:00:00Z',
  }).comparison
  assert.equal(later.versions[short.key]?.annualAUD.status, 'held')
  assert.equal(later.versions[short.key]?.projectedEnds?.credit, false)
  const ended = compare({ ...q, estimateAtListedRates: true, at: short.effectiveTo }).comparison
  assert.equal(ended.versions[short.key], undefined)
})
it('respects the 365-day boundary and keeps missing prices unknown in a projection', async () => {
  const last = {
    ...recurring(),
    effectiveTo: '2027-12-29T04:00:00Z',
    creditDates: { from: '2026-01-01', through: '2027-12-28' },
  }
  const early = {
    ...recurring(coast, 'EARLY'),
    effectiveTo: '2027-12-29T03:59:59Z',
    supplyAUD: null,
  }
  const future = {
    ...recurring(coast, 'FUTURE'),
    creditDates: { from: '2027-01-01', through: '2027-02-01' },
  }
  const compare = await open([last, early, future])
  const { versions } = compare({
    at,
    home: { ...home, solar: true, solarYieldKWhPerKW: 6 },
    estimateAtListedRates: true,
  }).comparison
  assert.equal(versions[last.key]?.projectedEnds, undefined)
  assert.deepEqual(versions[early.key]?.projectedEnds, { offer: true, credit: false })
  assert.equal(versions[early.key]?.annualAUD.status, 'held')
  assert.equal(versions[future.key]?.projectedEnds, undefined)
  assert.equal(versions[future.key]?.annualAUD.status, 'held')
})

it('projects a single active circuit that ends with the offer but never supplies a missing charge', async () => {
  const circuit = {
    index: 0,
    from: '2026-07-01',
    through: '2027-06-30',
    unitPrice: '0.10',
    supplyAUD: '0.20',
  }
  const offer = {
    ...recurring(),
    effectiveTo: '2027-06-30T00:00:00Z',
    controlledLoad: true,
    imports: null,
    directAUDPerKWh: null,
    creditDates: 'revision' as const,
    schedule: {
      clock: 'LOCAL' as const,
      buy: { default: '0.30', periods: [] },
      sell: { default: '0.03', periods: [] },
    },
    automatic: {
      holds: [],
      changes: null,
      metering: null,
      membership: null,
      guaranteed: null,
      circuits: [circuit],
    },
  }
  const q = {
    at,
    home: { ...home, battery: false, heatingKW: 1 },
    circuit: 'yes' as const,
    estimateAtListedRates: true,
  }
  const compare = await open([offer])
  const row = compare(q).comparison.versions[offer.key]!
  // 14 kWh general, 2 kWh dedicated, and $1.20 supply plus GST each day.
  assert.deepEqual(row.annualAUD, { status: 'indicative', value: '2248.4' })
  assert.deepEqual(row.facts, offer)
  for (const change of [{ supplyAUD: null }, { through: '2027-01-03' }, { from: '2027-01-01' }]) {
    const run = await open([
      { ...offer, automatic: { ...offer.automatic, circuits: [{ ...circuit, ...change }] } },
    ])
    assert.equal(run(q).comparison.versions[offer.key]?.annualAUD.status, 'held')
  }
})

it('asks about control on a scheduled subscription even when it is the bill reference', async () => {
  const base = recurring()
  const row = {
    ...base,
    imports: null,
    directAUDPerKWh: null,
    schedule: {
      clock: base.clock,
      buy: { default: null, periods: [] },
      sell: { default: '0', periods: [] },
    },
    automatic: {
      holds: ['monthly-allowance-and-retailer-control'],
      changes: null,
      metering: null,
      membership: null,
      guaranteed: null,
      circuits: [],
    },
  }
  const compare = await open([row])
  const result = compare({ at, home, current: row.key }).comparison
  assert.equal(result.versions[row.key]?.action, 'check-control')
  assert.equal(result.reference?.status, 'held')
  assert.deepEqual(result.comparison.comparableKeys, [])
})

it('uses no export income only for the January Sumo flat zero scenario, keeping the actual rate unknown', async () => {
  const observedAt = '2027-01-01T03:00:00Z'
  const reviewedAt = '2027-01-02T04:08:00Z'
  const plan = (id: string, price: string, endpoint = 'sumo-power') => ({
    ...recurring(),
    ...identity(coast, id + '@EME', endpoint),
    observedAt,
    reviewedAt,
    imports: null,
    directAUDPerKWh: null,
    creditDates: { from: '2026-04-01', through: '2026-12-31' },
    schedule: {
      clock: 'LOCAL' as const,
      buy: { default: '0.20', periods: [] },
      sell: { default: price, periods: [] },
    },
    automatic: {
      holds: [],
      changes: null,
      metering: null,
      membership: null,
      guaranteed: null,
      circuits: [],
    },
  })
  const zero = plan('SUM1', '0.00'),
    positive = plan('SUM2', '0.01'),
    other = plan('SUM3', '0.00', 'example'),
    prior = { ...plan('SUM4', '0.00'), reviewedAt: observedAt }
  const { manifest, files } = await buildRegionalRelease({
    ...dates,
    generatedAt: reviewedAt,
    locations: [{ postcode: '2113', networks: [coast.distributor] }],
    networks: [network(mixed([zero, positive, other, prior]))],
  })
  const run = await openRegion(manifest, files[coast.distributor]!)
  const read = (estimateAtListedRates: boolean) =>
    run({
      at: '2027-01-02T05:00:00Z',
      home: { ...home, solar: true, battery: false, solarYieldKWhPerKW: 6 },
      estimateAtListedRates,
      current: zero.key,
    }).comparison
  const m = read(true)
  const row = m.versions[zero.key]!
  assert.equal(row.annualAUD.status, 'indicative')
  assert.equal(row.summer?.creditAUD, '0')
  assert.ok(row.facts.kind === 'recurring')
  assert.equal(row.facts.schedule?.sell.default, null)
  assert.match(row.checks.join(' '), /No export income assumed/)
  assert.equal(m.reference?.status, 'indicative')
  for (const k of [positive.key, other.key, prior.key])
    assert.equal(m.versions[k]!.annualAUD.status, 'held')
  assert.equal(read(false).versions[zero.key]!.annualAUD.status, 'held')
})

it('ranks a missing feed-in tariff at zero without pricing an unresolved neighbour', async () => {
  const plan = missingFeedIn()
  const other = missingFeedIn(coast, 'UNKNOWN2@EME')
  delete other.automatic!.missingFeedInTariff
  const compare = await open([plan, other])
  const result = compare({
    at,
    home: { ...home, solar: true, solarYieldKWhPerKW: 6 },
    estimateAtListedRates: true,
    current: plan.key,
  }).comparison
  assert.equal(result.reference?.status, 'indicative')
  const row = result.versions[plan.key]!
  assert.ok(row.facts.kind === 'recurring')
  assert.equal(row.facts.schedule?.sell.default, null)
  assert.equal(row.facts.creditDates, null)
  assert.equal(row.summer?.storedSolarKWh, '0')
  assert.match(row.checks.join(' '), /assume you earn 0¢\/kWh/)
  assert.ok(!row.checks.includes('export credit unresolved'))
  assert.equal(result.versions[other.key]!.annualAUD.status, 'held')
})
