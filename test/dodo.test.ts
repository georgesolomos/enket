import assert from 'node:assert/strict'
import test from 'node:test'
import { compareHome, type HomeRequest } from '../src/engine.ts'
import { buildCatalogue } from '../src/ingest/catalogue.ts'
import { aud, day, example, household, kWh, request } from '../src/home/day.ts'
import { flowVersions } from './flow-fixture.ts'
import { zerohero } from './zerohero-fixture.ts'
import { four4free } from './four4free-fixture.ts'
import { solarMax } from './solarmax-home-fixture.ts'
import { at, input, versions, anytime, correction } from './home-fixture.ts'
import { dodo } from './dodo-fixture.ts'

const home = { postcode: '5000', solar: true, battery: true }
const batteryOnly = { ...home, solar: false }
function row(q: Partial<HomeRequest> = {}, source = dodo()) {
  const c = buildCatalogue(at, [input(source)], [])
  return compareHome(c, { at, home, ...q }).versions[c.versions[0]!.key]!
}
function near(actual: string | null | undefined, expected: number) {
  assert.equal(typeof actual, 'string')
  assert.ok(Math.abs(Number(actual) - expected) < 1e-10, actual + ' vs ' + expected)
}

test('winter heating starts an hour before both Dodo windows, only general supply lists an allowance', () => {
  const general = row({ home: batteryOnly })
  const controlled = row({ home: batteryOnly }, dodo(true))
  for (const r of [general, controlled]) {
    const v = r.facts
    assert.equal(v.family, 'dodo')
    assert.deepEqual(v.freeWindow, {
      from: '12:00',
      until: '15:00',
      reviewedSolarSharer: true,
      listedDailyKWh: v.controlledLoad ? null : 24,
      excessAUDPerKWh: v.controlledLoad ? null : '0.178756',
    })
    assert.deepEqual(r.solarSharer, {
      basis: 'solar-sharer-2026-27',
      clock: 'LOCAL',
      from: '12:00',
      until: '15:00',
      minimumDailyKWh: 24,
      retailerDailyKWh: v.controlledLoad ? null : 24,
      dailyKWh: 24,
    })
    assert.ok(r.checks.includes('solar-sharer-opt-in'))
    assert.equal(r.checks.includes('controlled-load'), v.controlledLoad)
    assert.equal(r.storedExportPermission, 'unknown')
    assert.equal(r.winter.beforeNoonHouseKWh, '4.7')
    assert.equal(r.winter.supplyAUD, '1.8005119')
    assert.equal(r.eligibility, 'needs-confirmation')
    assert.equal(r.gridPermission, 'unknown')
  }
  const winter = general.winter
  assert.equal(winter.freeHouseKWh, '14.1')
  assert.equal(winter.freeChargeKWh, '3.9')
  const topUp = 12 / 0.95 ** 2 - 3.9
  near(winter.paidChargeKWh, topUp)
  near(winter.purchasesAUD, (4.7 + topUp) * 0.178756 * 1.1)
  assert.equal(winter.deliveredKWh, '12')
  assert.deepEqual(controlled.winter, winter)
  assert.equal(winter.netAUD.status, 'indicative')
  near(winter.netAUD.value, (1.636829 + (4.7 + topUp) * 0.178756) * 1.1)
})

test('an earlier timer covers an extra hour of heating and gives 1.3 kWh more free charging', () => {
  const c = buildCatalogue(at, [versions()[2], dodo()].map(input), [])
  for (const strategy of ['balanced', 'maximise-earnings', 'set-and-forget'] as const) {
    const r = compareHome(c, { at, home: batteryOnly, strategy })
    const [ovo, sharer] = c.versions.map((v) => r.versions[v.key]!.winter)
    assert.equal(ovo!.freeHouseKWh, '18.8')
    assert.equal(ovo!.freeChargeKWh, '5.2')
    assert.equal(sharer!.freeHouseKWh, '14.1')
    assert.equal(sharer!.freeChargeKWh, '3.9')
    if (strategy === 'set-and-forget') {
      assert.equal(sharer!.paidChargeKWh, '0')
      near(
        sharer!.purchasesAUD,
        (4.7 * 0.178756 + (8 - 3.9 * 0.95 ** 2) * 0.534927 + 4 * 0.319735) * 1.1,
      )
    } else near(sharer!.paidChargeKWh, 12 / 0.95 ** 2 - 3.9)
  }
})

test('a veto stops both refills and leaves the same free heating on either version', () => {
  for (const battery of [true, false]) {
    const q = { home: { ...batteryOnly, battery }, gridCharging: 'decline' as const }
    const general = row(q)
    const cl = row(q, dodo(true))
    assert.equal(general.winter.paidChargeKWh, '0')
    assert.equal(general.winter.freeChargeKWh, '0')
    assert.equal(general.winter.freeHouseKWh, '14.1')
    near(general.winter.purchasesAUD, (4.7 * 0.178756 + 8 * 0.534927 + 4 * 0.319735) * 1.1)
    assert.equal(general.annualAUD.status, 'indicative')
    assert.equal(cl.winter.creditAUD, '0')
    assert.deepEqual(cl.winter, general.winter)
    assert.deepEqual(cl.annualAUD, {
      status: 'held',
      reasons: ['controlled-load'],
    })
  }
})

test('unused noon window preserves the sunny general-use day on both circuits', () => {
  const general = row()
  const cl = row({}, dodo(true))
  assert.deepEqual(general.summer, cl.summer)
  const summer = cl.summer
  assert.equal(summer.freeHouseKWh, '0')
  assert.equal(summer.beforeNoonHouseKWh, '0')
  assert.equal(summer.freeChargeKWh, '0')
  assert.equal(summer.purchasesAUD, '0')
  const sunlight = (4.95 * 31 + 5.69 * 30 + 6.41 * 31 + 6.31 * 31 + 5.8 * 28 + 4.66 * 31) / 182
  const exported = 10 * sunlight - 4 - 12 / 0.95 ** 2
  near(summer.directSolarKWh, exported)
  near(summer.creditAUD, exported * 0.01)
  assert.equal(cl.exportOrigin, 'direct-solar-only')
  assert.equal(summer.storedSolarKWh, null)
  assert.equal(summer.netAUD.status, 'indicative')
  near(summer.netAUD.value, 1.636829 * 1.1 - exported * 0.01)
  assert.equal(general.winter.netAUD.status, 'indicative')
  assert.equal(Number(general.winter.netAUD.value).toFixed(2), '2.26')
  assert.deepEqual(cl.winter, general.winter)
  assert.deepEqual(general.annualAUD, { status: 'held', reasons: ['retailer-end'] })
  assert.deepEqual(cl.annualAUD, {
    status: 'held',
    reasons: ['controlled-load', 'retailer-end'],
  })
})

test('one Wh of charging alone needs a limit, with no headroom it stays unused', () => {
  const v = row({}, dodo(true)).facts
  assert.equal(v.family, 'dodo')
  const f = household(example(request.parse({ home: batteryOnly, at })), 5)
  const sample = { ...f, midday: 0n, needed: kWh / 1000n }
  assert.equal(day(v, sample, true, '2027-06-30').freeCharge, sample.needed)
  assert.deepEqual(day(v, sample, true, '2027-07-01'), { hold: 'daily-tier-unconfirmed' })
  assert.equal(day(v, { ...sample, room: 0n }, true, '2027-07-01').hold, undefined)
})

test('the first Wh after the shared 24 kWh block costs the listed excess price', () => {
  // The 6 kW connection cannot reach this boundary. Stress the tariff
  // with four identical larger heating hours and no battery.
  const f = household(example(request.parse({ home: { ...batteryOnly, battery: false }, at })), 5)
  const v = row().facts
  assert.equal(v.family, 'dodo')
  const wh = kWh / 1000n
  for (const delta of [-1n, 0n, 1n]) {
    const house = (24000n + delta) * wh
    const out = day(v, { ...f, midday: (house * 4n) / 3n }, true, '2027-06-12')
    assert.ok(!out.hold)
    assert.equal(out.freeHouse, delta === 1n ? 24n * kWh : house)
    const shoulder = Number(24000n + delta) / 3000 + (delta === 1n ? 0.001 : 0)
    near(aud(out.purchases), 1.1 * (shoulder * 0.178756 + 8 * 0.534927 + 4 * 0.319735))
  }
  const missing = dodo()
  missing.electricityContract.tariffPeriod[0]!.timeOfUseRates[1]!.rates.pop()
  const noTail = row({}, missing).facts
  assert.equal(noTail.family, 'dodo')
  assert.equal(day(noTail, { ...f, midday: 32n * kWh }, true, '2027-06-12').hold, undefined)
  assert.equal(
    day(noTail, { ...f, midday: 32n * kWh + 4n * wh }, true, '2027-06-12').hold,
    'unknown-excess',
  )
})

test('the minimum alone covers exactly 24 kWh and never prices excess on the controlled version', () => {
  const v = row({}, dodo(true)).facts
  assert.equal(v.family, 'dodo')
  const f = household(example(request.parse({ home: batteryOnly, at })), 5)
  const wh = kWh / 1000n
  for (const delta of [-1n, 0n, 1n]) {
    const house = 24n * kWh + delta * wh
    const out = day(v, { ...f, midday: (house * 4n) / 3n }, true, '2027-06-12')
    if (delta > 0n) assert.deepEqual(out, { hold: 'unknown-excess' })
    else {
      assert.equal(out.freeHouse, house)
      assert.equal(out.freeCharge, -delta * wh)
    }
  }
})

test('new bytes, missing or swapped pins and mismatched listings cannot inherit the minimum', () => {
  for (const controlled of [true, false]) {
    const source = dodo(controlled)
    const prior = input(source)
    for (const change of [
      { type: 'MARKET' },
      { effectiveFrom: at },
      { effectiveTo: at },
      { geography: { distributors: ['Ausgrid'] } },
    ]) {
      const capture = { ...prior.capture, listing: { ...prior.capture.listing, ...change } }
      const c = buildCatalogue(at, [{ capture, selection: prior.selection }], [])
      const v = c.versions[0]!
      assert.equal(v.family, 'dodo')
      assert.equal(v.freeWindow?.reviewedSolarSharer, false)
    }
    for (const change of ['missing', 'swapped', 'changed']) {
      const next = dodo(controlled)
      if (change === 'missing') delete next.selection.solarSharerSha256
      if (change === 'swapped')
        next.selection.solarSharerSha256 = dodo(!controlled).selection.solarSharerSha256!
      if (change === 'changed') Object.assign(next.electricityContract, { terms: 'New terms.' })
      const r = row({}, next)
      assert.equal(r.solarSharer, null)
      assert.equal(r.summer.netAUD.status, 'indicative')
      if (controlled)
        assert.deepEqual(r.winter.netAUD, { status: 'held', reasons: ['daily-tier-unconfirmed'] })
      else assert.deepEqual(r.winter, row().winter)
    }
  }
})

test('the listing starts at its own instant and the minimum ends at Adelaide midnight independently of exports', () => {
  for (const controlled of [true, false]) {
    const source = dodo(controlled)
    const c = buildCatalogue(at, [input(source)], [])
    const before = new Date(Date.parse(source.effectiveFrom) - 1).toISOString()
    assert.deepEqual(compareHome(c, { at: before, home }).versions, {})
    assert.equal(row({ at: source.effectiveFrom }, source).solarSharer?.dailyKWh, 24)
    const last = row({ at: '2027-06-30T14:29:59.999Z', home: batteryOnly }, source)
    assert.equal(last.solarSharer?.dailyKWh, 24)
    assert.equal(last.winter.netAUD.status, 'indicative')
    const expired = row({ at: '2027-06-30T14:30:00Z', home: batteryOnly }, source)
    assert.equal(expired.solarSharer, null)
    assert.equal(expired.winter.creditAUD, '0')
    assert.equal(expired.winter.netAUD.status, controlled ? 'held' : 'indicative')
    if (controlled) assert.equal(expired.winter.purchasesAUD, null)
    assert.throws(() => row({}, { ...source, effectiveFrom: at }), /Unreviewed/)
    assert.throws(
      () => row({}, Object.assign(source, { effectiveTo: '2027-06-30T00:00:00Z' })),
      /Unreviewed/,
    )
  }
})

test('panels and inverter each have their own inclusive 10 kW credit test', () => {
  for (const controlled of [true, false]) {
    const source = dodo(controlled)
    const r = row({}, source)
    assert.equal(r.facts.family, 'dodo')
    assert.deepEqual(r.facts.meterTypes, ['Type 4', 'Type 4a'])
    assert.deepEqual(r.facts.creditLimits, { panelsKW: 10, inverterKW: 10 })
    assert.deepEqual(r.facts.retailer, {
      basis: 'listed',
      audPerKWh: '0.01',
      applies: { from: '2026-07-01', through: '2027-06-30' },
    })
    for (const [field, reason] of [
      ['solarKW', 'panel-limit'],
      ['inverterKW', 'inverter-limit'],
    ] as const) {
      for (const size of [9.99, 10, 10.01]) {
        const result = row({ home: { ...home, [field]: size } }, source)
        assert.equal(result.eligibility, 'needs-confirmation')
        assert.equal(result.summer.purchasesAUD, '0')
        assert.ok(Number(result.summer.directSolarKWh) > 0)
        if (size > 10) {
          assert.equal(result.summer.creditAUD, null)
          assert.deepEqual(result.summer.netAUD, { status: 'held', reasons: [reason] })
        } else assert.equal(result.directSolarRate.price, '0.01')
      }
    }
  }
  const cloudy = row({ home: { ...home, solarKW: 4, inverterKW: 11 } })
  assert.equal(cloudy.summer.creditAUD, null)
  assert.equal(cloudy.winter.creditAUD, '0')
  assert.equal(cloudy.winter.netAUD.status, 'indicative')
  assert.equal(
    row({ home: { ...batteryOnly, solarKW: 11, inverterKW: 11 } }).annualAUD.status,
    'indicative',
  )
})

test('a smaller shared inverter limits both grid refills and the hours they can supply', () => {
  // 2 kW at 10 and 15, plus 1.3 kW spare after heating at 11.
  const limited = row({ home: { ...batteryOnly, inverterKW: 2 } }).winter
  assert.equal(limited.paidChargeKWh, '5.3')
  assert.equal(limited.freeChargeKWh, '3.9')
  const small = row({ home: { ...batteryOnly, inverterKW: 1 } }).winter
  assert.equal(small.freeChargeKWh, '3')
  assert.equal(small.paidChargeKWh, '3')
  near(small.purchasesAUD, (0.178756 * 7.7 + 4 * 0.534927 + (8 - 6 * 0.95 ** 2) * 0.319735) * 1.1)
  for (const inverterKW of [0, -1, 10.001, 101])
    assert.throws(() => row({ home: { ...home, inverterKW } }))
})

test('the inverter rating and operating limit stay distinct across the pilot', () => {
  const c = buildCatalogue(at, [dodo(), zerohero(), solarMax()].map(input), [])
  const compare = (inverterKW: number) =>
    compareHome(c, { at, home: { ...home, inverterKW }, solarMaxClock: 'AEST' })
  const large = compare(11)
  assert.equal(large.assumptions.inverterKW, 11)
  assert.equal(large.assumptions.inverterOperatingKW, 10)
  assert.equal(large.versions[c.versions[0]!.key]!.directSolarRate.reason, 'inverter-limit')
  // 1.9 kW leaves 0.4 kWh of grid purchases across the four evening
  // hours, even though the battery supplies over 8 kWh in the day.
  const hero = compare(1.9).versions[c.versions[1]!.key]!.summer
  near(hero.deliveredKWh, 11.2 * 0.95 ** 2)
  assert.equal(hero.lowImportRewardAUD, '0')
  assert.equal(hero.availableStoredSolarKWh, '0')
  // In daylight time the first half hour is shoulder. A 0.5 kW
  // inverter can cover only 0.25 of that 0.5 kWh after serving 2 at peak.
  const max = compare(0.5).versions[c.versions[2]!.key]!.summer
  const topUp = 2.25 / 0.95 ** 2 - 2
  near(max.paidChargeKWh, topUp)
  near(max.purchasesAUD, 1.1 * (6 * 0.5344 + (0.5 + 0.25) * 0.3197 + (3.5 + topUp) * 0.15))
})

test('Adelaide credit dates cover one example year only when the start is early enough', () => {
  const start = '2026-07-01T00:00:00Z'
  assert.equal(row({ at: start }).annualAUD.status, 'indicative')
  assert.deepEqual(row({ at: '2026-07-01T14:30:00Z' }).annualAUD, {
    status: 'held',
    reasons: ['retailer-end'],
  })
  for (const source of [dodo(), dodo(true)]) {
    assert.equal(row({ at: '2027-06-30T14:29:59Z' }, source).summer.netAUD.status, 'indicative')
    for (const instant of ['2027-06-30T14:30:00Z', '2028-06-30T01:00:00Z']) {
      const r = row({ at: instant }, source)
      assert.deepEqual(r.summer.netAUD, { status: 'held', reasons: ['retailer-applicability'] })
      assert.equal(r.summer.purchasesAUD, '0')
    }
    source.electricityContract.solarFeedInTariff[0]!.startDate = '2026-12-27'
    assert.equal(row({ at: '2026-12-26T13:29:59Z' }, source).summer.creditAUD, null)
    assert.equal(row({ at: '2026-12-26T13:30:00Z' }, source).summer.netAUD.status, 'indicative')
  }
})

test('missing limits, dates or prices hold only dependent credits, with no inferred zero', () => {
  const source = dodo()
  const slot = source.electricityContract.solarFeedInTariff[0]!
  const original = slot.description
  for (const wording of [
    '',
    original.replace('maximum 10', 'maximum 12'),
    original.replace('than 10', 'than 8'),
  ]) {
    slot.description = wording
    const r = row({}, source)
    assert.equal(r.directSolarRate.reason, 'credit-limits-unconfirmed')
    assert.equal(r.facts.retailer.basis, 'listed')
    assert.equal(r.summer.creditAUD, null)
    assert.equal(row({ home: batteryOnly }, source).annualAUD.status, 'indicative')
  }
  slot.description = original
  slot.singleTariff.rates[0]!.unitPrice = '0.00'
  assert.equal(row({}, source).summer.creditAUD, '0')
  Reflect.deleteProperty(slot.singleTariff.rates[0]!, 'unitPrice')
  assert.equal(row({}, source).directSolarRate.reason, 'missing-price')
  slot.singleTariff.rates[0]!.unitPrice = '0.01'
  Reflect.deleteProperty(slot, 'endDate')
  assert.equal(row({}, source).directSolarRate.reason, 'unsupported-retailer')
  Reflect.deleteProperty(slot, 'startDate')
  assert.equal(row({}, source).directSolarRate.reason, 'retailer-applicability')
  source.electricityContract.solarFeedInTariff.push(slot)
  assert.equal(row({}, source).directSolarRate.reason, 'ambiguous-retailer')
  source.electricityContract.solarFeedInTariff.length = 0
  assert.equal(row({}, source).directSolarRate.reason, 'missing-retailer')
  assert.equal(
    row({}, { ...dodo(), displayName: 'Wholesale export' }).directSolarRate.reason,
    'unsupported-retailer',
  )
})

test('the adapter checks every daily interval, tier and unit independently of order', () => {
  const reordered = dodo()
  reordered.electricityContract.tariffPeriod[0]!.timeOfUseRates.reverse()
  assert.deepEqual(row({}, reordered).winter, row().winter)
  const changed = dodo()
  const noon = changed.electricityContract.tariffPeriod[0]!.timeOfUseRates[1]!
  Object.assign(noon.rates[0]!, { volume: 25 })
  assert.equal(row({}, changed).summer.netAUD.status, 'indicative')
  assert.deepEqual(row({}, changed).winter.netAUD, {
    status: 'held',
    reasons: ['daily-tier-unconfirmed'],
  })
  function held(source: ReturnType<typeof dodo>) {
    const r = row({}, source)
    assert.equal(r.facts.purchases, null)
    assert.deepEqual(r.winter.netAUD, { status: 'held', reasons: ['import-terms'] })
    assert.equal(r.summer.creditAUD, row().summer.creditAUD)
  }
  for (const change of [{ timeZone: 'AEST' }, { terms: 'Monthly PEA.' }]) {
    const v = dodo()
    Object.assign(v.electricityContract, change)
    held(v)
  }
  for (const change of [
    { timeZone: 'LOCAL' },
    { demandCharges: [] },
    { singleRate: {} },
    { endDate: '06-29' },
  ]) {
    const v = dodo()
    Object.assign(v.electricityContract.tariffPeriod[0]!, change)
    held(v)
  }
  for (const mutate of [
    (b: typeof noon) => b.timeOfUse[0]!.days.pop(),
    (b: typeof noon) => (b.timeOfUse[0]!.startTime = '11:00'),
    (b: typeof noon) => (b.timeOfUse[0]!.endTime = '15:00'),
    (b: typeof noon) => (b.rates[0]!.unitPrice = '0.00001'),
    (b: typeof noon) => (b.rates[0]!.measureUnit = 'KW'),
    (b: typeof noon) => (b.rates[1]!.unitPrice = '0.20'),
    (b: typeof noon) => Object.assign(b.rates[1]!, { volume: 1 }),
    (b: typeof noon) => b.rates.push(b.rates[1]!),
    (b: typeof noon) => (b.period = 'P1Y'),
  ]) {
    const v = dodo()
    mutate(v.electricityContract.tariffPeriod[0]!.timeOfUseRates[1]!)
    held(v)
  }
  const cl = dodo(true)
  cl.electricityContract.tariffPeriod[0]!.timeOfUseRates[2] = noon
  held(cl)
})

test('standing identity, circuit, exact revision and meter requirements gate the projection', () => {
  for (const controlled of [false, true]) {
    const source = dodo(controlled)
    const c = buildCatalogue(at, [input(source)], [])
    assert.doesNotMatch(
      JSON.stringify(c),
      /description|ongoing contract|electricityContract|sha256/,
    )
    assert.throws(() =>
      compareHome({ ...c, schema: 'home-9', rulesId: 'adelaide-9' } as unknown as typeof c, {
        at,
        home,
      }),
    )
    assert.throws(() => row({}, { ...source, type: 'MARKET' }))
    for (const change of [{ planId: 'OTHER@EME' }, { lastUpdated: at }, { endpoint: 'another' }]) {
      const v = dodo(controlled)
      Object.assign(v.selection.scope, change)
      assert.throws(() => row({}, v), /Unreviewed/)
    }
    for (const change of [
      { family: 'anytime' },
      { fairUseExampleKWh: 24 },
      { eveningOrder: null },
      { controlledLoad: !controlled },
    ]) {
      const v = dodo(controlled)
      Object.assign(v.selection, change)
      assert.throws(() => row({}, v), /Unreviewed|Unexpected/)
    }
    for (const change of [
      { meterTypes: ['Type 4'] },
      { eligibility: [{ type: 'EXISTING_SOLAR' }] },
      { terms: 'VPP participation required.' },
    ]) {
      const v = dodo(controlled)
      Object.assign(v.electricityContract, change)
      assert.throws(() => row({}, v), /Unreviewed/)
    }
    const v = c.versions[0]!
    assert.equal(v.family, 'dodo')
    for (const change of [
      { endpoint: 'other' },
      { lastUpdated: at },
      { planId: 'OTHER@EME' },
      { effectiveFrom: at },
      { effectiveTo: '2027-06-30T00:00:00Z' },
      { controlledLoad: !controlled },
      { freeWindow: { ...v.freeWindow, reviewedSolarSharer: 'yes' } },
      { freeWindow: { ...v.freeWindow, listedDailyKWh: controlled ? 24 : null } },
      {
        freeWindow: { ...v.freeWindow, excessAUDPerKWh: controlled ? v.purchases!.shoulder : null },
      },
      { creditLimits: { inverterKW: 12, panelsKW: 10 } },
      { freeWindow: null },
      { freeWindow: { ...v.freeWindow, listedDailyKWh: 24, excessAUDPerKWh: '0.20' } },
      { purchases: { ...v.purchases, midday: '0.01' } },
      { retailer: correction.value },
    ])
      assert.throws(
        () => compareHome({ ...c, versions: [Object.assign({}, v, change)] }, { at, home }),
        JSON.stringify(change),
      )
  }
})

test('both additions preserve all thirteen previous rows, exact keys and Free 4 suggestions', () => {
  const prior = [
    ...versions(),
    anytime(),
    ...flowVersions(),
    zerohero(),
    zerohero(true),
    four4free(),
    four4free(true),
    solarMax(),
  ]
  for (const active of [[], [correction]]) {
    const thirteen = buildCatalogue(at, prior.map(input), active)
    const fifteen = buildCatalogue(at, [...prior, dodo(), dodo(true)].map(input), active)
    for (const h of [
      home,
      batteryOnly,
      { ...home, battery: false },
      { ...batteryOnly, battery: false },
    ])
      for (const strategy of ['balanced', 'maximise-earnings', 'set-and-forget'] as const)
        for (const solarMaxClock of ['LOCAL', 'AEST'] as const) {
          const q = { at, home: h, strategy, solarMaxClock }
          const old = compareHome(thirteen, q)
          const current = compareHome(fifteen, q)
          assert.equal(Object.keys(current.versions).length, 15)
          assert.deepEqual(current.free4, old.free4)
          for (const [key, expected] of Object.entries(old.versions))
            assert.deepEqual(current.versions[key], expected)
        }
  }
})
