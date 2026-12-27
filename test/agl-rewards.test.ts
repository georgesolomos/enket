import assert from 'node:assert/strict'
import test from 'node:test'
import { compareHome, type HomeRequest } from '../src/engine.ts'
import { buildCatalogue } from '../src/ingest/catalogue.ts'
import { aglStanding } from './agl-standing-fixture.ts'
import { dodo } from './dodo-fixture.ts'
import { flowVersions } from './flow-fixture.ts'
import { four4free } from './four4free-fixture.ts'
import { originVersions } from './origin-fixture.ts'
import { solarMax } from './solarmax-home-fixture.ts'
import { zerohero } from './zerohero-fixture.ts'
import { at, input, anytime, versions, correction } from './home-fixture.ts'
import { aglRewards } from './agl-rewards-fixture.ts'

const home = { postcode: '5000', solar: true, battery: true }
const batteryOnly = { ...home, solar: false }
function compare(q: Partial<HomeRequest> = {}, quote = aglRewards()) {
  const c = buildCatalogue(at, [input(aglStanding())], [], quote)
  const row = compareHome(c, { at, home, ...q }).quote
  assert.ok(row)
  return row
}
function near(value: string | null | undefined, expected: number) {
  assert.ok(value != null && Math.abs(Number(value) - expected) < 1e-10, value + ' vs ' + expected)
}

test('midnight–1 am adds 1 kWh to the 8 kWh evening peak at the quoted GST-inclusive rate', () => {
  const row = compare({ home: batteryOnly, strategy: 'set-and-forget' })
  for (const [day, heat] of [
    [row.summer, 4],
    [row.winter, 18.8],
  ] as const) {
    assert.equal(day.peakDemandKWh, '9')
    assert.equal(day.peakGridKWh, '9')
    assert.equal(day.paidChargeKWh, '0')
    const purchases = (8 + 1) * 0.48004 + 3 * 0.31207 + heat * 0.22055
    near(day.purchasesAUD, purchases)
    assert.equal(day.supplyAUD, '1.74603')
    assert.equal(day.netAUD.status, 'indicative')
    near(day.netAUD.value, 1.74603 + purchases)
  }
})

test('winter uses all five cheap hours after heating, covers peak first and never sells grid energy', () => {
  const row = compare({ home: batteryOnly })
  const w = row.winter
  const input = 6 + 4 * (6 - 4.7)
  near(w.middayChargeKWh, input)
  assert.equal(w.overnightChargeKWh, '0')
  assert.equal(w.paidChargeKWh, '11.2')
  assert.equal(w.freeChargeKWh, '0')
  assert.equal(w.freeHouseKWh, '0')
  assert.equal(w.deliveredKWh, '10.108')
  assert.equal(w.peakGridKWh, '0')
  assert.equal(w.storedSolarKWh, '0')
  assert.equal(w.creditAUD, '0')
  assert.equal(w.netAUD.status, 'indicative')
  near(w.netAUD.value, 1.74603 + 30 * 0.22055 + (12 - input * 0.95 ** 2) * 0.31207)
  near(row.summer.paidChargeKWh, 12 / 0.95 ** 2)
  assert.equal(row.summer.deliveredKWh, '12')
  assert.deepEqual(row.annualAUD, { status: 'held', reasons: ['access-without-solar'] })
  assert.ok(row.checks.includes('access-without-solar'))
  assert.deepEqual(row, compare({ home: batteryOnly, strategy: 'maximise-earnings' }))
  assert.deepEqual(
    compare({ home: batteryOnly, gridCharging: 'decline' }),
    compare({ home: batteryOnly, strategy: 'set-and-forget' }),
  )
})

test('4–6 am covers only the remaining worthwhile peak, subject to the inverter and reserve', () => {
  // At 2 kW the first hour supplies 2 kWh and the next four supply 1.3 each.
  // Below 1 kW the inverter also limits each hour of midnight demand.
  for (const [kw, cheap, peak] of [
    [0.8, 4, 4],
    [1, 5, 5],
    [2, 7.2, 9],
    [4.77, 9.97, 9],
    [4.78, 9.98, 9],
  ] as const) {
    const w = compare({ home: { ...batteryOnly, inverterKW: kw } }).winter
    const extra = Math.max(0, peak / 0.95 ** 2 - cheap)
    near(w.middayChargeKWh, cheap)
    near(w.overnightChargeKWh, extra)
    near(w.deliveredKWh, (cheap + extra) * 0.95 ** 2)
    near(w.peakGridKWh, 9 - peak)
    const ordinary = 3 - Math.max(0, cheap * 0.95 ** 2 - peak)
    near(
      w.purchasesAUD,
      (18.8 + cheap) * 0.22055 + (9 - peak) * 0.48004 + (ordinary + extra) * 0.31207,
    )
  }
  for (const usableKWh of [1.99, 2, 2.01, 11.47, 11.48]) {
    const w = compare({ home: { ...batteryOnly, usableKWh } }).winter
    const delivered = Math.max(0, usableKWh - 2) * 0.95
    near(w.deliveredKWh, delivered)
    near(w.middayChargeKWh, delivered / 0.95 ** 2)
    near(w.peakGridKWh, Math.max(0, 9 - delivered))
  }
})

test('the 26¢ sale replaces 1¢ direct exports and earns less than Origin at 27¢', () => {
  const c = buildCatalogue(at, originVersions().map(input), [], aglRewards())
  const generation = (31 * (49.5 + 64.1 + 63.1 + 46.6) + 30 * 56.9 + 28 * 58) / 182
  for (const [strategy, sold] of [
    ['set-and-forget', 0],
    ['balanced', 8.25],
    ['maximise-earnings', 16.5],
  ] as const) {
    const r = compareHome(c, { at, home, strategy })
    const s = r.quote!.summer
    assert.equal(s.availableStoredSolarKWh, '16.5')
    near(s.storedSolarKWh, sold)
    near(s.displacedCreditAUD, (sold / 0.95 ** 2) * 0.01)
    const direct = generation - 4 - (12 + sold) / 0.95 ** 2
    near(s.directSolarKWh, direct)
    near(s.daytimeCreditAUD, direct * 0.01)
    assert.equal(s.eveningCreditAUD?.status, 'indicative')
    near(s.eveningCreditAUD.value, sold * 0.26)
    assert.deepEqual(s.eveningCreditAUD.assumptions, ['eligible-stored-solar', 'single-per-window'])
    assert.equal(s.netAUD.status, 'indicative')
    near(s.netAUD.value, 1.74603 - direct * 0.01 - sold * 0.26)
    for (const origin of Object.values(r.versions)) {
      assert.equal(origin.summer.peakDemandKWh, '6')
      const credit = origin.summer.eveningCreditAUD
      assert.equal(credit?.status, 'indicative')
      near(credit.value, sold * 0.27)
    }
  }
  assert.deepEqual(
    compare({ storedSales: 'decline' }).summer,
    compare({ strategy: 'set-and-forget' }).summer,
  )
})

test('monthly winter solar leaves no 10 am grid room and the weighted year uses unrounded costs', () => {
  let winter = 0,
    refill = 0,
    delivered = 0
  for (const [days, pv] of [
    [30, 33.7],
    [31, 24],
    [30, 19.5],
    [31, 21.5],
    [31, 28.5],
    [30, 39.3],
  ] as const) {
    const heating = Math.max(0, 18.8 - pv * 0.8)
    const spare = pv + heating - 18.8
    // 10 am is occupied by solar. If 11–15 has a surplus too, wait until 4 am.
    const cheap = heating > 0 ? Math.max(0, 12 / 0.95 ** 2 - spare) : 0
    const overnight = Math.max(0, 9 / 0.95 ** 2 - spare - cheap)
    const used = Math.min(12, (spare + cheap + overnight) * 0.95 ** 2)
    const direct = Math.max(0, spare - 12 / 0.95 ** 2) / 2
    winter +=
      days *
      (1.74603 +
        (heating + cheap) * 0.22055 +
        (overnight + 12 - used) * 0.31207 -
        direct * 0.01 -
        direct * 0.95 ** 2 * 0.26)
    refill += days * cheap
    delivered += days * used
  }
  const row = compare()
  near(row.winter.middayChargeKWh, refill / 183)
  near(row.winter.deliveredKWh, delivered / 183)
  assert.equal(row.winter.netAUD.status, 'indicative')
  near(row.winter.netAUD.value, winter / 183)
  assert.equal(row.summer.netAUD.status, 'indicative')
  assert.equal(row.annualAUD.status, 'indicative')
  near(row.annualAUD.value, winter + 182 * Number(row.summer.netAUD.value))
  assert.equal(Number(row.annualAUD.value).toFixed(2), '422.81')
})

test('Maximise earnings reverses the annual SolarMax choice by less than two dollars', () => {
  const c = buildCatalogue(at, [solarMax(), zerohero()].map(input), [], aglRewards())
  for (const strategy of ['balanced', 'set-and-forget', 'maximise-earnings'] as const) {
    const r = compareHome(c, { at, home, strategy })
    const [solar, hero] = Object.values(r.versions)
    const quote = r.quote!
    assert.equal(solar!.annualAUD.status, 'indicative')
    assert.equal(quote.annualAUD.status, 'indicative')
    const margin = Number(solar!.annualAUD.value) - Number(quote.annualAUD.value)
    if (strategy !== 'maximise-earnings') {
      assert.ok(margin < 0)
      continue
    }
    assert.equal(margin.toFixed(2), '1.89')
    assert.equal(hero!.annualAUD.status, 'indicative')
    assert.equal(Math.round(Number(hero!.annualAUD.value) - Number(quote.annualAUD.value)), 296)
    for (const period of ['summer', 'winter'] as const) {
      const a = quote[period].netAUD,
        b = solar![period].netAUD
      assert.equal(a.status, 'indicative')
      assert.equal(b.status, 'indicative')
      assert.equal(Number(a.value) < Number(b.value), period === 'summer')
    }
  }
})

test('the quote needs a battery and address checks, with independent VPP, control and permissions', () => {
  const row = compare({ vpp: 'decline', retailerControl: 'decline', solarMaxClock: 'AEST' })
  assert.deepEqual(row, compare())
  assert.equal(row.eligibility, 'needs-confirmation')
  assert.equal(row.assumedClock, 'LOCAL')
  assert.equal(row.gridPermission, 'unknown')
  assert.equal(row.storedExportPermission, 'unknown')
  assert.equal(row.facts.inverterOrExportLimitKVAPerPhase, 10)
  assert.deepEqual(row.facts.vpp, { enrolment: 'separate', selfScheduling: true })
  for (const check of [
    'quote-at-address',
    'digital-meter',
    'solar-battery',
    'no-government-feed-in',
    'inverter-or-export-limit-per-phase',
    'stored-solar-rights',
    'network-tariff',
  ])
    assert.ok(row.checks.includes(check))
  assert.ok(!row.checks.includes('access-without-solar'))
  for (const solar of [true, false]) {
    const excluded = compare({ home: { ...home, solar, battery: false } })
    assert.equal(excluded.eligibility, 'excluded')
    assert.deepEqual(excluded.exclusions, ['requires-battery'])
    assert.equal(excluded.winter.paidChargeKWh, null)
    assert.equal(excluded.summer.storedSolarKWh, null)
    assert.equal(excluded.annualAUD.status, 'held')
    assert.equal(excluded.facts.retailer.evening?.audPerKWh, '0.26')
  }
})

test('missing rates retain independent evidence and never create free electricity or a sale', () => {
  const q = aglRewards()
  const full = compare()
  const noImports = compare({}, { ...q, purchases: null })
  assert.deepEqual(noImports.winter.netAUD, { status: 'held', reasons: ['import-terms'] })
  assert.equal(noImports.winter.middayChargeKWh, null)
  assert.equal(noImports.winter.purchasesAUD, null)
  assert.equal(noImports.summer.creditAUD, full.summer.creditAUD)
  assert.equal(noImports.summer.peakDemandKWh, null)
  assert.equal(noImports.summer.peakGridKWh, '0')
  assert.equal(noImports.summer.purchasesAUD, '0')
  assert.deepEqual(noImports.summer.netAUD, full.summer.netAUD)
  assert.deepEqual(noImports.annualAUD, noImports.winter.netAUD)
  const noSupply = compare({}, { ...q, supplyAUD: null })
  assert.equal(noSupply.winter.purchasesAUD, full.winter.purchasesAUD)
  assert.deepEqual(noSupply.annualAUD, { status: 'held', reasons: ['missing-supply'] })
  for (const [change, reason] of [
    [{ evening: null }, 'evening-price'],
    [{ evening: { ...q.retailer.evening!, audPerKWh: null } }, 'evening-price'],
    [{ outsideAUDPerKWh: null }, 'daytime-price'],
  ] as const) {
    const partial = { ...q, retailer: { ...q.retailer, ...change } }
    const row = compare({}, partial)
    assert.deepEqual(row.summer.netAUD, { status: 'held', reasons: [reason] })
    assert.equal(row.summer.storedSolarKWh, null)
    assert.equal(row.summer.availableStoredSolarKWh, '16.5')
    assert.equal(row.winter.purchasesAUD, full.winter.purchasesAUD)
    assert.deepEqual(
      compare({ home: batteryOnly }, partial).winter,
      compare({ home: batteryOnly }).winter,
    )
    const direct = compare({ storedSales: 'decline' }, partial).summer
    assert.equal(direct.storedSolarKWh, '0')
    assert.equal(direct.netAUD.status, reason === 'evening-price' ? 'indicative' : 'held')
  }
})

test('the 5000 quote stands alone, carries no AER fields, and cannot change scope or tax basis', () => {
  const q = aglRewards()
  const c = buildCatalogue(at, [], [], q)
  assert.throws(() => buildCatalogue(at, [], []), /Empty catalogue/)
  const r = compareHome(c, { at, home })
  assert.deepEqual(r.versions, {})
  assert.deepEqual(r.quote?.facts, q)
  assert.equal(r.assumptions.archivedPurchaseUpliftPercent, 10)
  assert.equal(r.quote?.facts.purchaseGST, 'included')
  assert.doesNotMatch(
    JSON.stringify(c.quote),
    /planId|lastUpdated|endpoint|effective|address|controlledLoad|sha256/i,
  )
  assert.equal(compareHome(c, { at, home: { ...home, postcode: '5001' } }).quote, null)
  for (const edit of [
    { postcode: '5001' },
    { distributor: 'Other' },
    { address: 'private' },
    { controlledLoad: false },
    { source: 'listed' },
    { planId: 'AGL15385SRE34@EME' },
    { effectiveFrom: at },
    { key: 'agl' },
    { purchaseGST: 'excluded' },
    { inverterOrExportLimitKVAPerPhase: 11 },
    { purchases: { ...q.purchases, peakWindow: { from: '15:00', until: '00:00' } } },
    { purchases: { ...q.purchases, refillWindow: { from: '10:00', until: '16:00' } } },
    { purchases: { ...q.purchases, midday: '0' } },
    { retailer: { ...q.retailer, evening: { ...q.retailer.evening, audPerKWh: '0.27' } } },
    { retailer: { ...q.retailer, evening: { ...q.retailer.evening, from: '18:00' } } },
  ]) {
    const changed = Object.assign({}, q, edit)
    assert.throws(() => buildCatalogue(at, [], [], changed))
    assert.throws(() => compareHome({ ...c, quote: changed }, { at, home }))
  }
})

test('adding and withdrawing the quote preserves all nineteen archived rows and Free 4 suggestions', () => {
  const archived = [
    ...versions(),
    anytime(),
    ...flowVersions(),
    zerohero(),
    zerohero(true),
    four4free(),
    four4free(true),
    solarMax(),
    dodo(),
    dodo(true),
    aglStanding(),
    ...originVersions(),
  ].map(input)
  for (const active of [[], [correction]]) {
    const old = buildCatalogue(at, archived, active)
    const current = buildCatalogue(at, archived, active, aglRewards())
    assert.notEqual(current.catalogueId, old.catalogueId)
    assert.deepEqual(current.versions, old.versions)
    assert.deepEqual(buildCatalogue(at, archived, active, null), old)
    assert.equal(current.schema, 'home-9')
    for (const solar of [true, false])
      for (const battery of [true, false])
        for (const strategy of ['set-and-forget', 'balanced', 'maximise-earnings'] as const)
          for (const solarMaxClock of ['AEST', 'LOCAL'] as const) {
            const q = { at, home: { ...home, solar, battery }, strategy, solarMaxClock }
            const before = compareHome(old, q),
              after = compareHome(current, q)
            assert.equal(before.quote, null)
            assert.equal(after.quote?.facts.key, 'agl-battery-rewards-5000')
            assert.equal(Object.keys(after.versions).length, 19)
            assert.equal(
              Object.values(after.versions).filter((r) => r.facts.endpoint === 'agl').length,
              1,
            )
            assert.deepEqual(after.versions, before.versions)
            assert.deepEqual(after.assumptions, before.assumptions)
            assert.deepEqual(after.free4, before.free4)
          }
  }
})
