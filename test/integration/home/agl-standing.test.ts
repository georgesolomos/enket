import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { assertNear } from '../../helpers/assertions.ts'
import { versionFor } from '../../helpers/comparison.ts'
import { compareHome } from '../../../src/engine.ts'
import { buildCatalogue } from '../../../src/ingest/catalogue.ts'
import { aglStanding } from '../../fixtures/offers/agl-standing.ts'
import { aud, day, example, household, kWh, request } from '../../../src/home/day.ts'
import { dodo } from '../../fixtures/offers/dodo.ts'
import { flowVersions } from '../../fixtures/offers/flow.ts'
import { four4free } from '../../fixtures/offers/four4free.ts'
import { solarMax } from '../../fixtures/offers/solarmax.ts'
import { zerohero } from '../../fixtures/offers/zerohero.ts'
import { anytime, createCorrection, versions } from '../../fixtures/pilot.ts'
import { at, createHome, createRequest } from '../../fixtures/home.ts'
import { createCatalogue, input } from '../../fixtures/catalogue.ts'

function flatPlans(result: ReturnType<typeof compareHome>) {
  return {
    agl: versionFor(result, 'AGL15385SRE34@EME'),
    future: versionFor(result, 'FXP1125552SRE1@EME'),
  }
}

describe('AGL Standing Offer and Future X', () => {
  it('battery alone buys all 30.8 kWh on both flat plans without a refill or free hours', () => {
    const batteryOnly = createHome({ solar: false })
    const catalogue = createCatalogue(aglStanding(), anytime())

    const { agl, future } = flatPlans(compareHome(catalogue, createRequest({ home: batteryOnly })))
    for (const [row, supply, rate] of [
      [agl, 1.636828, 0.381002],
      [future, 1.63682909, 0.38100273],
    ] as const) {
      const w = row.winter
      assert.equal(w.freeHouseKWh, '0')
      assert.equal(w.freeChargeKWh, '0')
      assert.equal(w.paidChargeKWh, '0')
      assert.equal(w.deliveredKWh, '0')
      assertNear(w.purchasesAUD, (4 * 4.7 + 8 + 4) * rate * 1.1)
      assert.equal(w.netAUD.status, 'indicative')
      assertNear(w.netAUD.value, (supply + 30.8 * rate) * 1.1)
      assert.equal(row.facts.purchases?.unit, 'assumed-KWH')
      assert.ok(row.checks.includes('network-tariff'))
      assert.equal(row.eligibility, 'needs-confirmation')
      assert.equal(row.gridPermission, 'unknown')
    }
    assert.equal(agl.annualAUD.status, 'indicative')
    assertNear(agl.annualAUD.value, (365 * 1.636828 + (182 * 16 + 183 * 30.8) * 0.381002) * 1.1)
    assert.deepEqual(future.annualAUD, { status: 'held', reasons: ['offer-end'] })
  })

  it('surplus earns 3¢ on Future X and the listed zero on Standing Offer, without battery sales', () => {
    const catalogue = createCatalogue(aglStanding(), anytime())

    for (const battery of [false, true]) {
      const { agl, future } = flatPlans(
        compareHome(catalogue, createRequest({ home: { battery } })),
      )
      assert.deepEqual(agl.directSolarRate, { price: '0.00', reason: null })
      assert.deepEqual(future.directSolarRate, { price: '0.03', reason: null })
      const generation = (31 * (49.5 + 64.1 + 63.1 + 46.6) + 30 * 56.9 + 28 * 58) / 182
      const surplus = generation - 4 - (battery ? 12 / 0.95 ** 2 : 0)
      for (const row of [agl, future]) {
        assert.equal(row.exportOrigin, 'direct-solar-only')
        assert.equal(row.storedExportPermission, 'unknown')
        assert.equal(row.summer.storedSolarKWh, null)
        assert.equal(row.summer.eveningCreditAUD, null)
        assertNear(row.summer.directSolarKWh, surplus)
      }
      assert.equal(agl.summer.creditAUD, '0')
      assertNear(future.summer.creditAUD, surplus * 0.03)
      assert.equal(agl.summer.netAUD.status, 'indicative')
      assert.equal(future.summer.netAUD.status, 'indicative')
      const imports = battery ? 0 : 12
      assertNear(agl.summer.netAUD.value, (1.636828 + imports * 0.381002) * 1.1)
      assertNear(
        future.summer.netAUD.value,
        (1.63682909 + imports * 0.38100273) * 1.1 - surplus * 0.03,
      )
    }
  })

  it('winter solar covers heating first and only the surplus after storage earns a credit', () => {
    const catalogue = createCatalogue(aglStanding(), anytime())

    const { agl, future } = flatPlans(compareHome(catalogue, createRequest()))
    // April to September. 80% of production coincides with 18.8 kWh of heating.
    let imports = 0,
      direct = 0
    for (const [days, solar] of [
      [30, 33.7],
      [31, 24],
      [30, 19.5],
      [31, 21.5],
      [31, 28.5],
      [30, 39.3],
    ] as const) {
      const heat = Math.max(0, 18.8 - 0.8 * solar)
      const surplus = solar - (18.8 - heat)
      imports += days * (heat + Math.max(0, 12 - surplus * 0.95 ** 2))
      direct += days * Math.max(0, surplus - 12 / 0.95 ** 2)
    }
    for (const [row, supply, rate, credit] of [
      [agl, 1.636828, 0.381002, 0],
      [future, 1.63682909, 0.38100273, 0.03],
    ] as const) {
      assertNear(row.winter.directSolarKWh, direct / 183)
      assert.equal(row.winter.netAUD.status, 'indicative')
      assertNear(
        row.winter.netAUD.value,
        (supply + (rate * imports) / 183) * 1.1 - (credit * direct) / 183,
      )
    }
  })

  it('the two annual prices agree one Wh below, at and one Wh above 4,000 kWh', () => {
    const home = createHome()
    const batteryOnly = createHome({ solar: false })

    const v = createCatalogue(aglStanding()).versions[0]!
    assert.equal(v.family, 'agl-standing')
    assert.deepEqual(v.annualBlocks, {
      firstKWh: 4000,
      firstAUDPerKWh: '0.381002',
      tailAUDPerKWh: '0.381002',
      unit: 'assumed-KWH',
    })
    assert.deepEqual(v.greenPower, { audPerKWh: '0.011', treatment: 'excluded' })
    // 250 days buying 16 kWh and 115 days supplied entirely by solar.
    const dark = household(example(request.parse({ at, home: batteryOnly })), 0)
    const sunny = household(example(request.parse({ at, home })), 0)
    const cost = (sample: typeof dark) => {
      const d = day(v, sample, true, '2026-12-26')
      assert.ok(!d.hold)
      return d.purchases
    }
    const prior = 249n * cost(dark) + 115n * cost(sunny)
    for (const wh of [-1, 0, 1]) {
      const last = cost({ ...dark, midday: dark.midday + BigInt(wh) * (kWh / 1000n) })
      assertNear(aud(prior + last), (4000 + wh / 1000) * 0.381002 * 1.1)
    }
  })

  it('the two plans retain the same routine across presets, charging vetoes and no equipment', () => {
    const batteryOnly = createHome({ solar: false })
    const catalogue = createCatalogue(aglStanding(), anytime())

    const reference = flatPlans(compareHome(catalogue, createRequest({ home: batteryOnly })))
    for (const strategy of ['set-and-forget', 'balanced', 'maximise-earnings'] as const) {
      for (const battery of [true, false]) {
        const q = { home: createHome({ solar: false, battery }), strategy }
        assert.deepEqual(flatPlans(compareHome(catalogue, createRequest(q))), reference)
        assert.deepEqual(
          flatPlans(
            compareHome(
              catalogue,
              createRequest({ ...q, gridCharging: 'decline', storedSales: 'decline' }),
            ),
          ),
          reference,
        )
      }
      assert.deepEqual(
        flatPlans(compareHome(catalogue, createRequest({ strategy }))),
        flatPlans(compareHome(catalogue, createRequest())),
      )
    }
  })

  it('explicit kWh resolves the assumption only for both blocks and decimal padding preserves the price', () => {
    const catalogue = createCatalogue(aglStanding(), anytime())
    const standard = createRequest()

    const v = aglStanding()
    const rates = v.electricityContract.tariffPeriod[0]!.singleRate.rates
    rates[1]!.unitPrice += '00'
    for (const rate of rates) {
      Object.assign(rate, { measureUnit: 'KWH' })
      const { agl } = flatPlans(compareHome(createCatalogue(v, anytime()), standard))
      assert.equal(agl.facts.family, 'agl-standing')
      assert.equal(agl.facts.purchases?.unit, rate === rates[0] ? 'assumed-KWH' : 'KWH')
      assert.equal(agl.facts.annualBlocks?.tailAUDPerKWh, '0.38100200')
      assert.deepEqual(agl.annualAUD, flatPlans(compareHome(catalogue, standard)).agl.annualAUD)
    }
  })

  it('a difference in the eighteenth place cannot become a flat price', () => {
    const home = createHome()
    const catalogue = createCatalogue(aglStanding(), anytime())
    const standard = createRequest()

    const v = aglStanding()
    const tail = '0.381002000000000001'
    v.electricityContract.tariffPeriod[0]!.singleRate.rates[1]!.unitPrice = tail
    const { agl, future } = flatPlans(compareHome(createCatalogue(v, anytime()), standard))
    assert.equal(agl.facts.family, 'agl-standing')
    assert.equal(agl.facts.annualBlocks?.tailAUDPerKWh, tail)
    assert.equal(agl.facts.purchases, null)
    assert.deepEqual(agl.winter.netAUD, { status: 'held', reasons: ['import-terms'] })
    assert.equal(agl.winter.supplyAUD, '1.8005108')
    assert.equal(agl.summer.creditAUD, '0')
    assert.equal(agl.summer.purchasesAUD, '0')
    assert.deepEqual(agl.summer.netAUD, { status: 'indicative', value: '1.8005108' })
    const sunny = household(example(request.parse({ at, home })), 0)
    const wh = kWh / 1000n
    for (const f of [
      { ...sunny, midday: wh },
      { ...sunny, solarCharge: sunny.solarCharge - wh },
    ])
      assert.equal(day(agl.facts, f, true, '2026-12-26').hold, 'import-terms')
    assert.deepEqual(future, flatPlans(compareHome(catalogue, standard)).future)
  })

  it('reject changed block structure, clock, units, demand or adjusted purchases independently of credit', () => {
    const standard = createRequest()

    const period = aglStanding().electricityContract.tariffPeriod[0]!
    for (const edit of [
      { timeZone: 'AEST' },
      { variation: 'Monthly PEA' },
      { tariffPeriod: [period, period] },
      ...[
        { timeZone: 'AEST' },
        { demandCharges: [] },
        { timeOfUseRates: [] },
        { startDate: '07-02' },
        { endDate: '06-29' },
        { rateBlockUType: 'timeOfUseRates' },
      ].map((change) => ({ tariffPeriod: [{ ...period, ...change }] })),
    ]) {
      const v = aglStanding()
      Object.assign(v.electricityContract, edit)
      assert.equal(
        flatPlans(compareHome(createCatalogue(v, anytime()), standard)).agl.facts.purchases,
        null,
      )
    }
    const [first, tail] = period.singleRate.rates
    for (const edit of [
      { period: 'P1D' },
      { rates: [first] },
      { rates: [first, tail, tail] },
      { rates: [tail, first] },
      { rates: [tail, tail] },
      { rates: [{ ...first, volume: 3999 }, tail] },
      { rates: [first, { ...tail, volume: 1 }] },
      { rates: [first, { ...tail, measureUnit: 'KW' }] },
      { rates: [first, {}] },
      { rates: [first, { unitPrice: '0.3810020000000000000' }] },
      { rates: [{ ...first, unitPrice: '0' }, { unitPrice: '0' }] },
      { rates: [first, { unitPrice: '0.00000001' }] },
    ]) {
      const v = aglStanding()
      Object.assign(v.electricityContract.tariffPeriod[0]!.singleRate, edit)
      const { agl } = flatPlans(compareHome(createCatalogue(v, anytime()), standard))
      assert.equal(agl.facts.purchases, null)
      assert.equal(agl.winter.purchasesAUD, null)
      assert.equal(agl.annualAUD.status, 'held')
      assert.equal(agl.directSolarRate.price, '0.00')
    }
  })

  it('only the reviewed GreenPower option can be omitted and a missing supply price stays missing', () => {
    const catalogue = createCatalogue(aglStanding(), anytime())
    const standard = createRequest()

    for (const charges of [undefined, [{ scheme: 'OTHER' }]]) {
      const v = aglStanding()
      Object.assign(v.electricityContract, { greenPowerCharges: charges })
      const { agl } = flatPlans(compareHome(createCatalogue(v, anytime()), standard))
      assert.equal(agl.facts.family, 'agl-standing')
      assert.equal(agl.facts.greenPower, null)
      assert.equal(agl.facts.annualBlocks?.firstKWh, 4000)
      assert.equal(agl.winter.purchasesAUD, null)
      assert.equal(agl.winter.supplyAUD, '1.8005108')
    }
    const v = aglStanding()
    Reflect.deleteProperty(v.electricityContract.tariffPeriod[0]!, 'dailySupplyCharge')
    const { agl } = flatPlans(compareHome(createCatalogue(v, anytime()), standard))
    assert.equal(agl.winter.supplyAUD, null)
    assert.deepEqual(agl.annualAUD, { status: 'held', reasons: ['missing-supply'] })
    assert.equal(
      agl.winter.purchasesAUD,
      flatPlans(compareHome(catalogue, standard)).agl.winter.purchasesAUD,
    )
  })

  it('missing, expired, indexed and ambiguous credits cannot inherit zero or the Free 4 correction', () => {
    const batteryOnly = createHome({ solar: false })

    const entry = aglStanding().electricityContract.solarFeedInTariff[0]!
    for (const [slots, reason] of [
      [[], 'missing-retailer'],
      [[entry, entry], 'ambiguous-retailer'],
      [[{ ...entry, description: 'Wholesale export' }], 'unsupported-retailer'],
      [[{ ...entry, startDate: '2025-07-01', endDate: '2026-06-30' }], 'retailer-applicability'],
      [
        [{ ...entry, singleTariff: { period: 'P1Y', rates: [{ measureUnit: 'KWH' }] } }],
        'missing-price',
      ],
    ] as const) {
      const v = aglStanding()
      Object.assign(v.electricityContract, { solarFeedInTariff: slots })
      const { agl } = flatPlans(compareHome(createCatalogue(v, anytime()), createRequest()))
      assert.deepEqual(agl.directSolarRate, { price: null, reason })
      assert.equal(agl.summer.creditAUD, null)
      assert.deepEqual(agl.summer.netAUD, { status: 'held', reasons: [reason] })
      assert.equal(
        flatPlans(compareHome(createCatalogue(v, anytime()), createRequest({ home: batteryOnly })))
          .agl.annualAUD.status,
        'indicative',
      )
    }
    const source = aglStanding()
    const c = buildCatalogue(
      at,
      [input(source)],
      [{ ...createCorrection(), targets: [source.selection.scope] }],
    )
    assert.deepEqual(c.versions[0]!.retailer, {
      basis: 'unresolved',
      reason: 'unsupported-retailer',
    })
  })

  it('Standing Offer needs the exact residential revision, circuit and meter conditions', () => {
    const home = createHome()

    const v = aglStanding()
    const c = createCatalogue(v)
    const start = Date.parse(v.effectiveFrom)
    for (const offset of [-1, 0]) {
      const r = compareHome(c, { at: new Date(start + offset).toISOString(), home })
      assert.equal(Object.keys(r.versions).length, offset === 0 ? 1 : 0)
    }
    for (const change of [{ planId: 'OTHER@EME' }, { endpoint: 'future-x' }, { lastUpdated: at }]) {
      const source = aglStanding()
      Object.assign(source.selection.scope, change)
      assert.throws(() => createCatalogue(source, anytime()), /Unreviewed/)
    }
    for (const change of [
      { family: 'anytime' },
      { fairUseExampleKWh: 24 },
      { eveningOrder: null },
      { controlledLoad: true },
    ]) {
      const source = aglStanding()
      Object.assign(source.selection, change)
      assert.throws(() => createCatalogue(source, anytime()), /Unreviewed|Unexpected|circuit/)
    }
    for (const change of [
      { pricingModel: 'TIME_OF_USE' },
      { eligibility: [] },
      { meterTypes: ['Type 4'] },
      { terms: 'VPP required.' },
    ]) {
      const source = aglStanding()
      Object.assign(source.electricityContract, change)
      assert.throws(() => createCatalogue(source, anytime()), /Unreviewed/)
    }
    assert.throws(() => createCatalogue({ ...v, type: 'MARKET' }, anytime()), /Unreviewed/)
  })

  it('the worker catalogue rejects inconsistent block or quote facts and contains no source prose', () => {
    const home = createHome()

    const source = aglStanding()
    Object.assign(source.electricityContract, { terms: 'private-data' })
    const c = buildCatalogue(at, [input(source)], [])
    assert.doesNotMatch(
      JSON.stringify(c),
      /private-data|displayName|electricityContract|sha256|Battery Rewards/,
    )
    const v = c.versions[0]!
    assert.equal(v.family, 'agl-standing')
    for (const change of [
      { planId: 'OTHER@EME' },
      { controlledLoad: true },
      { retailer: createCorrection().value },
      { annualBlocks: null },
      { annualBlocks: { ...v.annualBlocks, firstKWh: 24 } },
      { annualBlocks: { ...v.annualBlocks, tailAUDPerKWh: '0.5' } },
      { annualBlocks: { ...v.annualBlocks, unit: 'KWH' } },
      { purchases: { ...v.purchases, midday: '0' } },
      { greenPower: null },
      { greenPower: { ...v.greenPower, treatment: 'included' } },
      { evening: { audPerKWh: '0.26' } },
    ])
      assert.throws(() =>
        compareHome({ ...c, versions: [Object.assign({}, v, change)] }, { at, home }),
      )
  })

  it('adding Standing Offer preserves all fifteen keys, results and Free 4 choices', () => {
    const home = createHome()
    const batteryOnly = createHome({ solar: false })

    const prior = [
      ...versions(),
      anytime(),
      ...flowVersions(),
      zerohero(),
      zerohero({ controlledLoad: true }),
      four4free(),
      four4free({ controlledLoad: true }),
      solarMax(),
      dodo(),
      dodo({ controlledLoad: true }),
    ]
    for (const active of [[], [createCorrection()]]) {
      const old = buildCatalogue(at, prior.map(input), active)
      const current = buildCatalogue(at, [...prior, aglStanding()].map(input), active)
      for (const h of [
        home,
        batteryOnly,
        createHome({ battery: false }),
        createHome({ solar: false, battery: false }),
      ])
        for (const strategy of ['balanced', 'set-and-forget', 'maximise-earnings'] as const)
          for (const solarMaxClock of ['LOCAL', 'AEST'] as const) {
            const q = { at, home: h, strategy, solarMaxClock }
            const before = compareHome(old, q),
              after = compareHome(current, q)
            assert.equal(Object.keys(after.versions).length, 16)
            assert.deepEqual(after.free4, before.free4)
            for (const [key, row] of Object.entries(before.versions))
              assert.deepEqual(after.versions[key], row)
          }
    }
  })
})
