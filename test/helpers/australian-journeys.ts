import assert from 'node:assert/strict'
import type { HomeRequest } from '../../src/national/request.ts'
import type { createStaticCatalogue } from '../../src/national/snapshot.ts'
import { town } from '../fixtures/australia.ts'

type Session = ReturnType<typeof createStaticCatalogue>
type Response = ReturnType<Session['compare']>
type Comparison = NonNullable<Response['result']>['comparison']
type Choice = Parameters<Session['compare']>[1]
export type Visit = (
  query: HomeRequest,
  choice?: Choice,
  replace?: boolean,
) => Promise<Response | { failed: true }>
export type Journey = { name: string; run: (visit: Visit) => Promise<void> }

const at = '2026-12-29T04:00:00Z'
const both = { solar: true, battery: true }
const storage = { solar: false, battery: true }
const neither = { solar: false, battery: false }
export function ask(postcode: string, ownership = both): HomeRequest {
  return { at, home: { postcode, ...ownership } }
}
export async function loaded(visit: Visit, q: HomeRequest, choice?: Choice) {
  const reply = await visit(q, choice)
  assert.ok('result' in reply && reply.result, 'Expected a loaded local comparison')
  return reply.result.comparison
}
export function offer(c: Comparison, id: string) {
  assert.ok(
    typeof c.coverage === 'object' && c.coverage.reviewed === Object.keys(c.versions).length,
  )
  const rows = Object.values(c.versions).filter((v) => v.facts.planId === id + '1@EME')
  assert.equal(rows.length, 1)
  return rows[0]!
}
export function season(c: Comparison, id: string) {
  const row = offer(c, id)
  assert.ok('summer' in row && 'purchasesAUD' in row.summer)
  return row.summer
}
export function timed(c: Comparison) {
  assert.ok(
    typeof c.coverage === 'object' && c.coverage.reviewed === Object.keys(c.versions).length,
  )
  const rows = Object.values(c.versions).filter((v) => v.timing === 'time-of-use')
  assert.equal(rows.length, 1)
  return rows[0]!
}

// Independent of the fictional catalogue builder. A clock alone cannot
// select a solar profile. Canberra and Sydney share one but differ in yield.
type Route = [
  postcode: string,
  network: string,
  clock: string,
  solarCity: keyof typeof solarExamples | null,
  choice?: Choice,
]
const routes: Route[] = [
  ['2601', 'Evoenergy', 'Sydney', 'Canberra'],
  ['2113', 'Ausgrid', 'Sydney', 'Sydney', 'Ausgrid'],
  ['2113', 'Endeavour', 'Sydney', 'Sydney', 'Endeavour'],
  ['2648', 'Essential Energy Far West', 'Broken_Hill', null, 'Essential Energy Far West'],
  ['4005', 'Energex', 'Brisbane', 'Brisbane'],
  ['4810', 'Ergon', 'Brisbane', null],
  ['5000', 'SA Power Networks', 'Adelaide', 'Adelaide'],
  ['7004', 'TasNetworks', 'Hobart', 'Hobart'],
  [
    '3062',
    'AusNet Services (electricity)',
    'Melbourne',
    'Melbourne',
    'AusNet Services (electricity)',
  ],
  ['3002', 'Citipower', 'Melbourne', 'Melbourne'],
  ['3040', 'Jemena', 'Melbourne', 'Melbourne'],
  ['3350', 'Powercor', 'Melbourne', null],
  ['3150', 'United Energy', 'Melbourne', 'Melbourne'],
  ['6000', 'Western Power', 'Perth', 'Perth'],
  ['6725', 'Horizon Power', 'Perth', null, town],
  ['0800', 'Power and Water', 'Darwin', 'Darwin'],
]

// January and June kWh per kW per day from design/solar-kwh-per-kw-day.csv.
// Check the values as well as the name displayed to the household.
const solarExamples = {
  Adelaide: [6.31, 1.95],
  Brisbane: [5.5, 2.59],
  Canberra: [5.83, 2.13],
  Darwin: [3.89, 3.94],
  Hobart: [5.7, 1.23],
  Melbourne: [5.68, 1.49],
  Perth: [6.52, 2.14],
  Sydney: [5.36, 2.08],
}

function checkLocation(
  home: Comparison['assumptions'],
  clock: string,
  city: keyof typeof solarExamples | null,
) {
  assert.equal(home.zone, 'Australia/' + clock)
  if (!home.solar) {
    assert.equal(home.solarCity, undefined)
    assert.deepEqual(home.solarYield, Array(12).fill(0))
    return
  }
  assert.equal(home.solarCity, city ?? undefined)
  if (!city) {
    assert.equal(home.solarYield, null)
    return
  }
  assert.ok(home.solarYield)
  assert.deepEqual([home.solarYield[0], home.solarYield[5]], solarExamples[city])
}

function checkDay(c: Comparison, postcode: string, home: HomeRequest['home']) {
  assert.ok(
    typeof c.coverage === 'object' && c.coverage.reviewed === Object.keys(c.versions).length,
  )
  const pair = postcode === '6000' || postcode === '0800'
  const rows = Object.values(c.versions)
  assert.equal(rows.length, pair ? 2 : 1)
  const flat = rows.find((v) => v.timing === 'no-time-discount')
  assert.ok(flat?.day)
  const priced = pair || postcode === '6725'
  assert.equal(
    flat.day.priceBasis,
    priced ? 'indicative-including-supply-and-gst' : 'held-missing-unit',
  )
  assert.equal(flat.day.unchangedAUD, priced ? '4.98' : null)
  assert.equal(flat.day.moveAppliances.purchasesAUD, priced ? '4.98' : null)
  if (home.battery) {
    assert.equal(flat.day.gridRefill?.extraImportsKWh, '0.585')
    assert.equal(flat.day.gridRefill.purchasesAUD, priced ? '5.13795' : null)
  } else assert.equal(flat.day.gridRefill, null)
  if (home.battery && home.solar) {
    assert.equal(flat.day.spareSolar?.deliveredKWh, '5.415')
    assert.equal(flat.day.spareSolar.forgoneCreditAUD, null)
  } else assert.equal(flat.day.spareSolar, null)
  if (!pair) return
  const nt = postcode === '0800'
  const row = timed(c)
  assert.ok(row.checks.includes(nt ? 'class-3a' : 'ami-available-and-installed'))
  assert.ok(row.day)
  assert.equal(row.day.unchangedAUD, nt ? '5.16' : '5.9')
  assert.equal(row.day.moveAppliances.purchasesAUD, nt ? '4.2' : '3.5')
  if (home.battery) assert.equal(row.day.gridRefill?.purchasesAUD, nt ? '4.3872' : '3.7808')
  else assert.equal(row.day.gridRefill, null)
}

function checkTimer(c: Comparison, postcode: string, home: HomeRequest['home']) {
  assert.ok(
    typeof c.coverage === 'object' && c.coverage.reviewed === Object.keys(c.versions).length,
  )
  const rows = Object.values(c.versions)
  assert.equal(rows.length, 1)
  const examples = rows[0]!.datedExamples
  assert.ok(examples)
  const { january, june } = examples
  if (january.status === 'held' || june.status === 'held') assert.fail('Missing timer')
  assert.deepEqual(june.listedLocal, { from: '11:00', until: '14:00' })
  assert.deepEqual(
    january.listedLocal,
    postcode === '2113' ? { from: '12:00', until: '15:00' } : { from: '11:00', until: '14:00' },
  )
  if (postcode === '3062') {
    assert.equal(june.status, 'physical-only')
    assert.equal(june.reason, 'conflicting-price')
    assert.equal(june.charging.conditional, null)
    if (!home.solar && home.battery) assert.equal(june.charging.usefulInputKWh, '13.296398891967')
    return
  }
  assert.equal(january.status, 'indicative')
  assert.equal(june.status, 'indicative')
  assert.equal(january.charging.from, '11:00')
  if (!home.solar) {
    assert.equal(june.charging.conditional?.firstHouseKWh, '14.1')
    assert.equal(june.charging.conditional.firstChargeKWh, home.battery ? '9.9' : '0')
    assert.equal(june.charging.conditional.deliveredFromChargeKWh, home.battery ? '8.93475' : '0')
    assert.equal(june.noonTimer.conditional?.firstChargeKWh, home.battery ? '9.9' : '0')
  } else {
    assert.equal(january.charging.houseKWh, '0')
    assert.equal(june.charging.houseKWh, postcode === '2113' ? '4.08688' : '2.3155')
  }
}

function checkRecurring(c: Comparison, home: HomeRequest['home']) {
  assert.ok(
    typeof c.coverage === 'object' && c.coverage.reviewed === Object.keys(c.versions).length,
  )
  assert.equal(Object.keys(c.versions).length, 9)
  assert.equal(c.explanations.tracks.includes('buy'), true)
  assert.equal(c.explanations.tracks.includes('charge'), home.battery)
  assert.equal(c.explanations.tracks.includes('sell'), home.solar)
  const managed = offer(c, 'MANAGED')
  assert.ok('ownerQuestions' in managed)
  assert.ok(managed.ownerQuestions.includes('retailerControl'))
  assert.equal(managed.annualAUD.status, 'held')
  assert.equal(managed.eligibility, home.solar && home.battery ? 'needs-confirmation' : 'excluded')
  const free = offer(c, 'FREE')
  assert.ok('winter' in free && 'freeChargeKWh' in free.winter)
  if (home.solar && home.battery) {
    const { annualPick, winterPick, leadingPair } = c.comparison
    assert.equal(annualPick, offer(c, 'EXPORT').facts.key)
    assert.equal(winterPick, offer(c, 'REWARD').facts.key)
    assert.equal(leadingPair.status, 'indicative')
    assert.equal(leadingPair.winter.cheaperKey, winterPick)
    assert.equal(Number(leadingPair.winter.differenceAUD).toFixed(2), '101.15')
  }
  if (!home.solar && !home.battery) {
    assert.deepEqual(free.annualAUD, { status: 'indicative', value: '2007.5' })
    assert.equal(free.summer?.freeHouseKWh, '4')
  }
  if (!home.solar) {
    assert.equal(free.winter.freeHouseKWh, '18.8')
    assert.equal(free.winter.freeChargeKWh, home.battery ? '5.2' : '0')
    assert.equal(free.winter.directSolarKWh, '0')
  }
  if (!home.battery) assert.equal(free.winter.paidChargeKWh, '0')
}

function firstVisits(): Journey[] {
  return routes.flatMap(([postcode, network, clock, city, choice]) =>
    [both, storage, { solar: true, battery: false }, neither].map((home) => ({
      name: network + ' · solar ' + home.solar + ', battery ' + home.battery,
      async run(visit: Visit) {
        const q = ask(postcode, home)
        if (choice) {
          const prompt = await visit(q)
          assert.ok('route' in prompt)
          assert.equal(prompt.route.status, 'choose-network')
          assert.ok(prompt.route.networks.includes(network))
          assert.equal(prompt.result, null)
        }
        const response = await visit(q, choice)
        assert.ok('result' in response && response.result)
        assert.equal(response.result.distributor, network)
        const c = response.result.comparison
        checkLocation(c.assumptions, clock, city)
        assert.equal(c.reference, null)
        assert.equal(c.assumptions.solarKW, home.solar ? 10 : 0)
        assert.equal(c.assumptions.usableKWh, home.battery ? 32 : 0)
        assert.equal(c.assumptions.strategy, home.battery ? 'balanced' : null)
        for (const row of Object.values(c.versions)) {
          assert.equal(row.gridPermission, 'unknown')
          assert.equal(row.storedExportPermission, 'unknown')
          if (postcode !== '5000') {
            assert.equal(row.annualAUD.status, 'held')
            assert.equal(row.eligibility, 'needs-confirmation')
          }
        }
        if (postcode === '5000') checkRecurring(c, q.home)
        else if (network === 'Ausgrid' || postcode === '4005' || postcode === '3062')
          checkTimer(c, postcode, q.home)
        else checkDay(c, postcode, q.home)
      },
    })),
  )
}

export const journeys: Journey[] = firstVisits()
function test(name: string, run: Journey['run']) {
  journeys.push({ name, run })
}
for (const [code, choice, status] of [
  ['0872', undefined, 'unsupported'],
  ['7256', undefined, 'unsupported'],
  ['9999', undefined, 'unsupported'],
  ['2113', 'Ergon', 'network-mismatch'],
  ['2648', 'Essential Energy Standard', 'no-reviewed-plans'],
  ['6725', 'Horizon Power', 'choose-network'],
  ['6725', { ...town, confirmArea: 'Outside town' }, 'choose-network'],
  ['6725', 'Western Power', 'unsupported'],
] as const)
  test(code + ' · ' + JSON.stringify(choice) + ' → ' + status, async (visit) => {
    const response = await visit(ask(code), choice)
    assert.ok('route' in response)
    assert.equal(response.route.status, status)
    assert.equal(response.result, null)
  })
for (const [usableKWh, inverterKW, solarKW, grid, spare] of [
  [6.33, 2, 2, false, false],
  [6.34, 1.99, 2, false, false],
  [6.34, 2, 1.99, true, false],
  [6.35, 2.01, 2, true, true],
  [2, 5, 10, false, false],
] as const)
  test('Darwin · ' + [usableKWh, inverterKW, solarKW].join('/'), async (visit) => {
    const q = ask('0800')
    const c = await loaded(visit, { ...q, home: { ...q.home, usableKWh, inverterKW, solarKW } })
    const day = timed(c).day
    assert.ok(day)
    assert.equal(day.gridRefill !== null, grid)
    assert.equal(day.spareSolar !== null, spare)
  })
for (const ownership of [both, storage, { solar: true, battery: false }, neither]) {
  test(
    'Perth · 1 kW edit with solar ' + ownership.solar + ', battery ' + ownership.battery,
    async (visit) => {
      const q = ask('6000', ownership)
      const first = await loaded(visit, q)
      const flat = Object.values(first.versions).find((v) => v.timing === 'no-time-discount')
      assert.ok(flat)
      const keys = [timed(first).facts.key, flat.facts.key]
      assert.deepEqual(first.comparison.dailyOrder.unchanged, keys.toReversed())
      const c = await loaded(visit, { ...q, home: { ...q.home, importLimitKW: 1 } })
      const day = timed(c).day
      assert.ok(day)
      assert.equal(day.unchangedPriceBasis, 'held-import-limit')
      assert.equal(day.unchangedAUD, null)
      assert.equal(day.moveAppliances.priceBasis, 'indicative-including-supply-and-gst')
      // $1.10 + 5 × 8c + 5 × 48c + 4 × 20c beats the flat $4.98.
      assert.equal(day.moveAppliances.purchasesAUD, '4.7')
      assert.equal(c.versions[flat.facts.key]?.day?.moveAppliances.purchasesAUD, '4.98')
      assert.deepEqual(c.comparison.dailyOrder, { unchanged: [], shifted: keys })
      assert.equal(day.gridRefill, null)
      assert.equal(
        day.spareSolar?.purchasesAUD,
        ownership.solar && ownership.battery ? '3.3008' : undefined,
      )
    },
  )
}
test('A grid veto leaves shifting and spare solar available', async (visit) => {
  const c = await loaded(visit, {
    ...ask('6000'),
    gridCharging: 'decline',
    strategy: 'maximise-earnings',
  })
  const day = timed(c).day
  assert.ok(day)
  assert.equal(day.gridRefill, null)
  assert.equal(day.spareSolar?.purchasesAUD, '3.3008')
  assert.equal(day.moveAppliances.purchasesAUD, '3.5')
})
test('A managed subscription cannot promise free usage or override refusal', async (visit) => {
  const c = await loaded(visit, { ...ask('5000'), retailerControl: 'decline', vpp: 'decline' })
  const managed = offer(c, 'MANAGED')
  assert.ok('ownerConflicts' in managed)
  assert.deepEqual(managed.ownerConflicts, ['vpp', 'retailerControl'])
  assert.equal(managed.retailerControlPermission, 'unknown')
  assert.ok(!c.recommendations.suggestedKeys.includes(managed.facts.key))
  assert.deepEqual(managed.annualAUD, {
    status: 'held',
    reasons: ['monthly-allowance-and-retailer-control'],
  })
})
test('Unknown allowance holds charging and the circuit stays out of annual comparisons', async (visit) => {
  const c = await loaded(visit, { ...ask('5000', storage), circuit: 'yes' })
  const row = offer(c, 'CIRCUIT')
  assert.ok('winter' in row && 'freeChargeKWh' in row.winter)
  assert.equal(row.winter.freeChargeKWh, null)
  assert.deepEqual(row.winter.netAUD, { status: 'held', reasons: ['missing-fair-use'] })
  assert.equal(row.annualAUD.status, 'held')
  assert.ok([...row.annualAUD.reasons].includes('controlled-load'))
  assert.deepEqual(c.comparison.comparableKeys, [])
})
for (const [payOnTime, directDebit, discount] of [
  [true, true, '0.55'],
  [true, false, '0.275'],
  [false, true, '0'],
] as const)
  test('Discount on supply and usage · ' + discount, async (visit) => {
    const c = await loaded(visit, { ...ask('5000', neither), payment: { payOnTime, directDebit } })
    const day = season(c, 'DISCOUNT')
    assert.ok('paymentDiscountAUD' in day)
    assert.equal(day.paymentDiscountAUD, discount)
  })
test('Optional control, inclusive reward and marginal export tier stay distinct', async (visit) => {
  const c = await loaded(visit, {
    ...ask('5000'),
    vpp: 'decline',
    retailerControl: 'decline',
    noVppOnly: true,
  })
  const row = offer(c, 'REWARD')
  assert.ok('rewardEligibility' in row)
  assert.equal(row.rewardEligibility, 'unknown')
  assert.equal(row.retailerControlPermission, 'unknown')
  assert.ok(c.recommendations.suggestedKeys.includes(row.facts.key))
  const day = season(c, 'REWARD')
  assert.ok('lowImportRewardAUD' in day)
  assert.equal(day.lowImportRewardAUD, '0.68')
  assert.equal(day.storedSolarKWh, '10.812823653846')
  const maximum = await loaded(visit, { ...ask('5000'), strategy: 'maximise-earnings' })
  assert.equal(Number(season(maximum, 'REWARD').storedSolarKWh).toFixed(2), '21.63')
  const simple = await loaded(visit, { ...ask('5000'), strategy: 'set-and-forget' })
  assert.equal(season(simple, 'REWARD').storedSolarKWh, '0')
  assert.equal(day.creditAUD, '0.740641182692')
  assert.equal(season(c, 'DISCOUNT').creditAUD, '1.481282365385')
  const veto = await loaded(visit, { ...ask('5000'), storedSales: 'decline' })
  assert.equal(season(veto, 'REWARD').storedSolarKWh, '0')
  assert.equal(season(veto, 'REWARD').creditAUD, '0')
})
test('The same household can use its tariff example across a review reminder', async (visit) => {
  const q = ask('6000')
  const before = timed(await loaded(visit, { ...q, at: '2027-01-31T23:59:59.999Z' }))
  assert.ok(before.day)
  const after = timed(await loaded(visit, { ...q, at: '2027-02-01T00:00:00Z' }))
  assert.equal(after.facts.key, before.facts.key)
  assert.deepEqual(after.day, before.day)
  assert.equal(after.status, 'conditional')
})
test('Darwin local midnight ends the revision and preserves an expired pin', async (visit) => {
  const q = ask('0800')
  const key = timed(await loaded(visit, q)).facts.key
  const before = await loaded(visit, { ...q, at: '2027-06-30T14:29:59.999Z' })
  assert.ok(before.versions[key])
  const after = await loaded(visit, { ...q, current: key, at: '2027-06-30T14:30:00Z' })
  assert.deepEqual(after.reference, { key, status: 'held', reasons: ['outside-effective-dates'] })
  assert.equal(Object.keys(after.versions).length, 0)
})

test('Changing network at a shared postcode cannot keep the old timer active', async (visit) => {
  const q = ask('2113')
  const first = await loaded(visit, q, 'Ausgrid')
  const [key] = Object.keys(first.versions)
  assert.ok(key)
  const moved = await loaded(visit, { ...q, current: key }, 'Endeavour')
  assert.deepEqual(moved.coverage, { reviewed: 1, listed: 1, priced: 0 })
  assert.equal(moved.versions[key], undefined)
  assert.equal(moved.reference?.status, 'held')
})
test('A paid refill depends on automation and willingness to use the grid', async (visit) => {
  const q = ask('5000', storage)
  const paid = offer(await loaded(visit, q), 'BASE')
  const manual = offer(await loaded(visit, { ...q, strategy: 'set-and-forget' }), 'BASE')
  const veto = offer(await loaded(visit, { ...q, gridCharging: 'decline' }), 'BASE')
  for (const row of [paid, manual, veto]) {
    assert.ok('winter' in row && 'paidChargeKWh' in row.winter)
    const { winter } = row
    assert.equal(winter.freeChargeKWh, row === veto ? '0' : '5.2')
    if (row === paid) {
      // Free charging delivers 4.693 kWh. Cheap imports cover the remaining
      // 3.307 of peak use. Overnight demand costs less to buy directly.
      assert.equal(winter.deliveredKWh, '8')
    } else assert.equal(winter.paidChargeKWh, '0')
  }
})
test('Winter heating exhausts the discounted tier and reverses the annual pick', async (visit) => {
  const q = ask('5000', neither)
  const first = await loaded(visit, q)
  const discount = offer(first, 'DISCOUNT')
  assert.equal(first.comparison.annualPick, discount.facts.key)
  const hot = await loaded(visit, {
    ...q,
    home: { ...q.home, heatingKW: 6 },
    current: discount.facts.key,
  })
  const base = offer(hot, 'BASE')
  assert.equal(hot.comparison.annualPick, base.facts.key)
  const winter = offer(hot, 'DISCOUNT').timeline.find((x) => x.period === 'winter')!
  const window = winter.bands.find((b) => b.action === 'allowance')!
  assert.deepEqual(
    [window.kWh, window.excessKWh, window.tier?.excessAUDPerKWh],
    ['16', '8', '0.20'],
  )
  // 8 excess kWh × 22 cents × 90% × 183 days less 10% of $2007.50.
  assert.equal(hot.reference?.status, 'indicative')
  assert.equal(hot.reference.savingsAUD[base.facts.key], '89.122')
})
test('A lower yield removes the advantage of selling at ten cents', async (visit) => {
  const q = ask('5000', { solar: true, battery: false })
  const first = await loaded(visit, q)
  const premium = offer(first, 'EXPORT')
  assert.equal(first.comparison.annualPick, premium.facts.key)
  const shade = await loaded(visit, {
    ...q,
    current: premium.facts.key,
    home: { ...q.home, solarYieldKWhPerKW: 0 },
  })
  const discount = offer(shade, 'DISCOUNT')
  assert.equal(shade.comparison.annualPick, discount.facts.key)
  assert.equal(shade.reference?.status, 'indicative')
  assert.equal(shade.reference.savingsAUD[discount.facts.key], '139.4448')
})
test('An adjusted purchase leaves a timed sale to inspect without authority to sell', async (visit) => {
  const c = await loaded(visit, ask('5000'))
  const row = offer(c, 'DISPUTED')
  assert.equal(row.switching, 'inspect-only')
  assert.equal(row.annualAUD.status, 'held')
  const summer = row.timeline.find((p) => p.period === 'summer')!
  assert.ok(summer.gaps.includes('adjusted-imports'))
  const sale = summer.bands.find((b) => b.action === 'stored-sale')!
  assert.equal(sale.kWh, '10.812823653846')
  assert.equal(row.storedExportPermission, 'unknown')
})
test('A close selected comparison stays distinct from tied leaders and a pinned saving', async (visit) => {
  const q = ask('5000', storage)
  const first = await loaded(visit, q)
  const base = offer(first, 'BASE').facts.key
  const premium = offer(first, 'EXPORT').facts.key
  // Same battery-only imports. The supply premium is 11 cents × 365.
  for (const [closeThresholdAUD, close] of [
    [50, true],
    [40.15, false],
    [40.16, true],
  ] as const) {
    const c = await loaded(visit, {
      ...q,
      current: premium,
      closeThresholdAUD,
      exportPair: [base, premium],
    })
    const { leadingPair, selectedPair } = c.comparison
    assert.equal(leadingPair.status, 'indicative')
    assert.equal(leadingPair.tie, true)
    assert.equal(selectedPair.status, 'indicative')
    assert.equal(selectedPair.differenceAUD, '-40.15')
    assert.equal(selectedPair.close, close)
    assert.equal(c.reference?.status, 'indicative')
    assert.equal(c.reference.differences[base]?.differenceAUD, '40.15')
    assert.equal(c.reference.differences[base]?.close, close)
    assert.equal(c.comparison.annualPick, base)
  }
})
test('Replacing a revision and withdrawing a tariff never transfer a pin', async (visit) => {
  const act = ask('2601')
  const wa = ask('6000')
  const original = await loaded(visit, act)
  const [key] = Object.keys(original.versions)
  assert.ok(key)
  const removed = timed(await loaded(visit, wa)).facts.key
  const updated = await visit({ ...act, current: key, starredKeys: [key] }, undefined, true)
  assert.ok('result' in updated && updated.result)
  const c = updated.result.comparison
  assert.equal(updated.sequence, 2)
  assert.equal(c.versions[key], undefined)
  assert.equal(Object.keys(c.versions).length, 1)
  assert.deepEqual(c.reference, { key, status: 'held', reasons: ['replaced'] })
  const remaining = await loaded(visit, { ...wa, current: removed })
  assert.deepEqual(remaining.reference, {
    key: removed,
    status: 'held',
    reasons: ['withdrawn'],
  })
  assert.equal(Object.keys(remaining.versions).length, 1)
  assert.equal(remaining.versions[removed], undefined)
})
