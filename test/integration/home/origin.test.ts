import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { assertNear, decimalNumber } from '../../helpers/assertions.ts'
import { onlyVersion } from '../../helpers/comparison.ts'
import { compareHome } from '../../../src/engine.ts'
import { buildCatalogue } from '../../../src/ingest/catalogue.ts'
import { dodo } from '../../fixtures/offers/dodo.ts'
import { flowVersions } from '../../fixtures/offers/flow.ts'
import { four4free } from '../../fixtures/offers/four4free.ts'
import { solarMax } from '../../fixtures/offers/solarmax.ts'
import { zerohero } from '../../fixtures/offers/zerohero.ts'
import { aglStanding } from '../../fixtures/offers/agl-standing.ts'
import { anytime, versions, createCorrection } from '../../fixtures/pilot.ts'
import { at, createHome, createRequest } from '../../fixtures/home.ts'
import { createCatalogue, input } from '../../fixtures/catalogue.ts'
import { origin, originVersions } from '../../fixtures/offers/origin.ts'

describe('Origin Battery Earner', () => {
  it('all three Origin versions buy only 5–8 pm of the uniform 4–8 pm load at peak', () => {
    const batteryOnly = createHome({ solar: false })

    const c = buildCatalogue(at, originVersions().map(input), [])
    const rows = Object.values(
      compareHome(c, { at, home: batteryOnly, strategy: 'set-and-forget' }).versions,
    )
    assert.deepEqual(
      rows.map((r) => r.facts.planId),
      ['ORI1214874MRE1@EME', 'ORI1206310MRE1@EME', 'ORI1214875MRE1@EME'],
    )
    for (const row of rows) {
      assert.ok(!('datedExamples' in row))
      assert.equal(row.facts.family, 'origin')
      assert.deepEqual(row.facts.purchases?.peakWindow, { from: '17:00', until: '21:00' })
      for (const [day, heat] of [
        [row.summer, 4],
        [row.winter, 18.8],
      ] as const) {
        assert.equal(day.peakDemandKWh, '6')
        assert.equal(day.peakGridKWh, '6')
        assert.equal(day.paidChargeKWh, '0')
        assertNear(day.purchasesAUD, 6 * 0.5896 + (heat + 2 + 4) * 0.33)
        assert.equal(day.supplyAUD, '1.8403')
        assert.equal(day.netAUD.status, 'indicative')
      }
    }
  })

  it('the paid 4–6 am refill replaces just 6 kWh after losses and never earns a sale', () => {
    const batteryOnly = createRequest({ home: { solar: false } })

    for (const source of originVersions()) {
      const catalogue = createCatalogue(source)
      const row = onlyVersion(compareHome(catalogue, batteryOnly))
      const w = row.winter
      assertNear(w.paidChargeKWh, 6 / 0.95 ** 2)
      assert.equal(w.freeChargeKWh, '0')
      assert.equal(w.deliveredKWh, '6')
      assert.equal(w.peakGridKWh, '0')
      assert.equal(w.storedSolarKWh, '0')
      assert.equal(w.creditAUD, '0')
      assert.equal(w.netAUD.status, 'indicative')
      assertNear(w.netAUD.value, 1.8403 + (18.8 + 2 + 4 + 6 / 0.95 ** 2) * 0.33)
      assert.equal(row.eligibility, 'needs-confirmation')
      assert.deepEqual(row.exclusions, [])
      assert.equal(row.gridPermission, 'unknown')
      assert.equal(row.storedExportPermission, 'unknown')
      assert.deepEqual(row.annualAUD, {
        status: 'held',
        reasons: source.selection.controlledLoad
          ? ['controlled-load', 'access-without-solar']
          : ['access-without-solar'],
      })
      assert.deepEqual(
        onlyVersion(compareHome(catalogue, { ...batteryOnly, strategy: 'maximise-earnings' })),
        row,
      )
      assert.deepEqual(
        onlyVersion(compareHome(catalogue, { ...batteryOnly, gridCharging: 'decline' })),
        onlyVersion(compareHome(catalogue, { ...batteryOnly, strategy: 'set-and-forget' })),
      )
    }
  })

  it('flat and timed controlled-load terms stay distinct and never supply household energy', () => {
    const catalogue = createCatalogue(origin())
    const standard = createRequest()

    const general = onlyVersion(compareHome(catalogue, standard)),
      flat = onlyVersion(compareHome(createCatalogue(origin('flat')), standard)),
      timed = onlyVersion(compareHome(createCatalogue(origin('timed')), standard))
    for (const row of [flat, timed]) {
      assert.deepEqual(row.summer, general.summer)
      assert.deepEqual(row.winter, general.winter)
      assert.deepEqual(row.annualAUD, { status: 'held', reasons: ['controlled-load'] })
      assert.ok(row.checks.includes('controlled-load'))
    }
    assert.equal(general.facts.family, 'origin')
    assert.equal(flat.facts.family, 'origin')
    assert.equal(timed.facts.family, 'origin')
    assert.equal(general.facts.circuit, null)
    assert.deepEqual(flat.facts.circuit, { kind: 'flat', supplyAUD: '0.00', audPerKWh: '0.20172' })
    assert.deepEqual(timed.facts.circuit, {
      kind: 'timed',
      supplyAUD: '0.00',
      applies: { from: '2024-04-18', through: '9999-12-31' },
      daytime: { from: '09:30', until: '16:30', audPerKWh: '0.12679' },
      overnight: { from: '23:30', until: '06:30', audPerKWh: '0.26125' },
      outsideAUDPerKWh: '0.38324',
    })
    const reordered = origin('timed')
    reordered.electricityContract.controlledLoad!.reverse()
    const again = createCatalogue(reordered).versions[0]!
    assert.equal(again.family, 'origin')
    assert.deepEqual(again.circuit, timed.facts.circuit)
  })

  it('incomplete circuit evidence keeps the general day and no whole-home total', () => {
    const catalogue = createCatalogue(origin())
    const standard = createRequest()

    for (const kind of ['timed', 'flat'] as const) {
      const v = origin(kind)
      Object.assign(v.electricityContract.controlledLoad![0]!, { endDate: '2027-06-30' })
      const row = onlyVersion(compareHome(createCatalogue(v), standard))
      assert.equal(row.facts.family, 'origin')
      assert.equal(row.facts.circuit, null)
      assert.ok(row.checks.includes('circuit-terms'))
      assert.deepEqual(row.winter, onlyVersion(compareHome(catalogue, standard)).winter)
      assert.equal(row.annualAUD.status, 'held')
    }
    const v = origin('timed')
    const blocks = v.electricityContract.controlledLoad!
    assert.ok('timeOfUseRates' in blocks[0]!)
    blocks[0].timeOfUseRates[0]!.timeOfUse[0]!.endTime = '09:30'
    assert.ok(
      onlyVersion(compareHome(createCatalogue(v), standard)).checks.includes('circuit-terms'),
    )
  })

  it('summer shifts spare solar to 6–9 pm at 27¢ and gives up 2¢ on the charging input', () => {
    const catalogue = createCatalogue(origin())

    const generation = (31 * (49.5 + 64.1 + 63.1 + 46.6) + 30 * 56.9 + 28 * 58) / 182
    for (const [strategy, sold] of [
      ['set-and-forget', 0],
      ['balanced', 8.25],
      ['maximise-earnings', 16.5],
    ] as const) {
      const row = onlyVersion(compareHome(catalogue, createRequest({ strategy })))
      const s = row.summer
      assert.deepEqual(row.directSolarRate, { price: '0.02', reason: null })
      assert.equal(s.paidChargeKWh, '0')
      assert.equal(s.deliveredKWh, '12')
      assert.equal(s.availableStoredSolarKWh, '16.5')
      assert.equal(s.storedSolarKWh, String(sold))
      assert.equal(s.eveningCreditAUD?.status, 'indicative')
      assertNear(s.eveningCreditAUD.value, sold * 0.27)
      assert.deepEqual(s.eveningCreditAUD.assumptions, [
        'eligible-stored-solar',
        'single-per-window',
      ])
      const direct = generation - 4 - (12 + sold) / 0.95 ** 2
      assertNear(s.directSolarKWh, direct)
      assertNear(s.daytimeCreditAUD, direct * 0.02)
      assertNear(s.displacedCreditAUD, (sold / 0.95 ** 2) * 0.02)
      assert.equal(s.netAUD.status, 'indicative')
      assertNear(s.netAUD.value, 1.8403 - direct * 0.02 - sold * 0.27)
    }
    assert.deepEqual(
      onlyVersion(compareHome(catalogue, createRequest({ storedSales: 'decline' }))).summer,
      onlyVersion(compareHome(catalogue, createRequest({ strategy: 'set-and-forget' }))).summer,
    )
    const solar = onlyVersion(
      compareHome(catalogue, createRequest({ home: { battery: false } })),
    ).summer
    assert.equal(solar.storedSolarKWh, '0')
    assertNear(solar.creditAUD, (generation - 4) * 0.02)
    assertNear(solar.purchasesAUD, 6 * (0.5896 + 0.33))
  })

  it('winter serves heating and stores solar for the home before refilling or selling', () => {
    const catalogue = createCatalogue(origin())

    let winter = 0,
      refill = 0,
      sales = 0
    for (const [days, pv] of [
      [30, 33.7],
      [31, 24],
      [30, 19.5],
      [31, 21.5],
      [31, 28.5],
      [30, 39.3],
    ] as const) {
      const heating = Math.max(0, 18.8 - 0.8 * pv)
      const surplus = pv + heating - 18.8
      const topUp = Math.max(0, 6 / 0.95 ** 2 - surplus)
      const other = Math.max(0, 12 - (surplus + topUp) * 0.95 ** 2)
      const direct = Math.max(0, surplus - 12 / 0.95 ** 2) / 2
      const sale = direct * 0.95 ** 2
      winter += days * (1.8403 + (heating + topUp + other) * 0.33 - direct * 0.02 - sale * 0.27)
      refill += days * topUp
      sales += days * sale
    }
    const row = onlyVersion(compareHome(catalogue, createRequest()))
    assertNear(row.winter.paidChargeKWh, refill / 183)
    assertNear(row.winter.storedSolarKWh, sales / 183)
    assert.equal(row.winter.netAUD.status, 'indicative')
    assertNear(row.winter.netAUD.value, winter / 183)
    assert.equal(row.summer.netAUD.status, 'indicative')
    assert.equal(row.annualAUD.status, 'indicative')
    assertNear(row.annualAUD.value, winter + 182 * decimalNumber(row.summer.netAUD.value))
    assert.equal(Math.round(decimalNumber(row.annualAUD.value)), 452)
    const veto = onlyVersion(
      compareHome(catalogue, createRequest({ gridCharging: 'decline' })),
    ).winter
    assert.equal(veto.paidChargeKWh, '0')
    assert.equal(veto.storedSolarKWh, row.winter.storedSolarKWh)
    assertNear(veto.peakGridKWh, (refill * 0.95 ** 2) / 183)
  })

  it('reserve, inverter, refill hours and the strict round-trip threshold bound the paid charge', () => {
    const batteryOnly = createHome({ solar: false })
    const catalogue = createCatalogue(origin())

    for (const [usableKWh, inverterKW, charge] of [
      [2, 10, 0],
      [3, 10, 1 / 0.95],
      [32, 1.5, 3],
      [32, 3.32, 6.64],
      [32, 3.33, 6 / 0.95 ** 2],
    ] as const) {
      const w = onlyVersion(
        compareHome(catalogue, createRequest({ home: { solar: false, usableKWh, inverterKW } })),
      ).winter
      assertNear(w.paidChargeKWh, charge)
      assertNear(w.peakGridKWh, 6 - charge * 0.95 ** 2)
    }
    for (const [rate, charge] of [
      ['0.360999999999999999', true],
      ['0.361', false],
      ['0.361000000000000001', false],
    ] as const) {
      const source = origin()
      const bands = source.electricityContract.tariffPeriod[0]!.timeOfUseRates
      bands[0]!.rates[0]!.unitPrice = '0.4'
      bands[1]!.rates[0]!.unitPrice = rate
      assertNear(
        onlyVersion(compareHome(createCatalogue(source), createRequest({ home: batteryOnly })))
          .winter.paidChargeKWh,
        charge ? 6 / 0.95 ** 2 : 0,
      )
      const credits = source.electricityContract.solarFeedInTariff
      credits[0]!.timeVaryingTariffs[0]!.rates[0]!.unitPrice = '0.4'
      credits[1]!.timeVaryingTariffs[0]!.rates[0]!.unitPrice = rate
      assertNear(
        onlyVersion(compareHome(createCatalogue(source), createRequest())).summer.storedSolarKWh,
        charge ? 8.25 : 0,
      )
    }
  })

  it('a small inverter can cover only its share of the three peak hours, even with abundant solar', () => {
    const catalogue = createCatalogue(origin())

    const s = onlyVersion(
      compareHome(catalogue, createRequest({ home: { inverterKW: 1.5 } })),
    ).summer
    // Four hours of 0.5 kW surplus and four hours of 1.5 kW.
    const delivered = 8 * 0.95 ** 2
    assertNear(s.deliveredKWh, delivered)
    assertNear(s.peakGridKWh, 6 - 3 * 1.5)
    assertNear(s.purchasesAUD, 1.5 * 0.5896 + (6 - (delivered - 4.5)) * 0.33)
  })

  it('a missing evening rate holds only proposed transfers, while zero keeps direct sales', () => {
    const catalogue = createCatalogue(origin())
    const standard = createRequest()

    const v = origin()
    const rate = v.electricityContract.solarFeedInTariff[0]!.timeVaryingTariffs[0]!.rates[0]!
    Reflect.deleteProperty(rate, 'unitPrice')
    const row = onlyVersion(compareHome(createCatalogue(v), standard))
    assert.equal(row.directSolarRate.price, '0.02')
    assert.equal(row.summer.availableStoredSolarKWh, '16.5')
    assert.equal(row.summer.storedSolarKWh, null)
    assert.deepEqual(row.summer.netAUD, { status: 'held', reasons: ['evening-price'] })
    const direct = onlyVersion(
      compareHome(catalogue, createRequest({ storedSales: 'decline' })),
    ).summer
    assert.deepEqual(
      onlyVersion(compareHome(createCatalogue(v), createRequest({ storedSales: 'decline' })))
        .summer,
      direct,
    )
    rate.unitPrice = '0.00'
    assert.deepEqual(onlyVersion(compareHome(createCatalogue(v), standard)).summer, direct)
    const feeds = v.electricityContract.solarFeedInTariff
    feeds.push(feeds[0]!)
    assert.deepEqual(
      onlyVersion(compareHome(createCatalogue(v), standard)).summer.netAUD,
      row.summer.netAUD,
    )
  })

  it('an absent or ambiguous outside price holds positive sales without inventing a zero', () => {
    const batteryOnly = createHome({ solar: false })

    for (const mode of ['missing', 'duplicate', 'volume', 'zero']) {
      const v = origin()
      const feeds = v.electricityContract.solarFeedInTariff
      const rate = feeds[1]!.timeVaryingTariffs[0]!.rates[0]!
      if (mode === 'missing') Reflect.deleteProperty(rate, 'unitPrice')
      if (mode === 'duplicate') feeds.push(feeds[1]!)
      if (mode === 'volume') Object.assign(rate, { volume: 12 })
      if (mode === 'zero') rate.unitPrice = '0.00'
      const row = onlyVersion(compareHome(createCatalogue(v), createRequest()))
      assert.equal(row.facts.family, 'origin')
      assert.equal(row.facts.retailer.evening?.audPerKWh, '0.27')
      if (mode === 'zero') {
        assert.equal(row.summer.creditAUD, '2.2275')
        assert.equal(row.summer.displacedCreditAUD, '0')
      } else {
        assert.deepEqual(row.summer.netAUD, { status: 'held', reasons: ['daytime-price'] })
        assert.equal(
          onlyVersion(compareHome(createCatalogue(v), createRequest({ home: batteryOnly }))).winter
            .netAUD.status,
          'indicative',
        )
        assert.equal(
          onlyVersion(compareHome(createCatalogue(v), createRequest({ storedSales: 'decline' })))
            .summer.storedSolarKWh,
          '0',
        )
      }
    }
  })

  it('all weekdays and both EME end minutes matter independently on purchases and exports', () => {
    const catalogue = createCatalogue(origin())
    const standard = createRequest()

    for (const side of ['buy', 'sell'] as const) {
      for (const [index, change] of [
        [0, { endTime: '21:00' }],
        [0, { startTime: '16:59' }],
        [1, { startTime: '20:59' }],
        [1, { endTime: '16:58' }],
        [0, { days: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SAT'] }],
      ] as const) {
        const v = origin()
        const c = v.electricityContract
        const w =
          side === 'buy'
            ? c.tariffPeriod[0]!.timeOfUseRates[index]!.timeOfUse[0]!
            : c.solarFeedInTariff[index]!.timeVaryingTariffs[0]!.timeVariations[0]!
        Object.assign(w, change)
        const result = onlyVersion(compareHome(createCatalogue(v), standard))
        if (side === 'buy') {
          assert.deepEqual(result.winter.netAUD, { status: 'held', reasons: ['import-terms'] })
          assert.equal(result.winter.peakGridKWh, null)
          assert.equal(
            result.summer.creditAUD,
            onlyVersion(compareHome(catalogue, standard)).summer.creditAUD,
          )
        } else {
          assert.equal(result.summer.creditAUD, null)
          assert.equal(
            result.winter.purchasesAUD,
            onlyVersion(compareHome(catalogue, standard)).winter.purchasesAUD,
          )
        }
      }
    }
    const v = origin()
    v.electricityContract.tariffPeriod[0]!.timeOfUseRates.reverse()
    v.electricityContract.solarFeedInTariff.reverse()
    assert.deepEqual(
      onlyVersion(compareHome(createCatalogue(v), standard)).winter,
      onlyVersion(compareHome(catalogue, standard)).winter,
    )
  })

  it('unreviewed schedules, units, clocks and estimates cannot authorise a price', () => {
    const catalogue = createCatalogue(origin())
    const standard = createRequest()

    const changes: ((c: ReturnType<typeof origin>['electricityContract']) => void)[] = [
      (c) => Object.assign(c, { variation: 'monthly PEA' }),
      (c) => Object.assign(c, { timeZone: 'AEST' }),
      (c) => Object.assign(c.tariffPeriod[0]!, { demandCharges: [{}] }),
      (c) => Object.assign(c.tariffPeriod[0]!, { endDate: '06-29' }),
      (c) => Object.assign(c.tariffPeriod[0]!.timeOfUseRates[1]!, { period: 'P1D' }),
      (c) => Object.assign(c.tariffPeriod[0]!.timeOfUseRates[1]!.rates[0]!, { volume: 1 }),
      (c) => Object.assign(c.tariffPeriod[0]!.timeOfUseRates[0]!.rates[0]!, { measureUnit: 'KW' }),
      (c) => Object.assign(c.tariffPeriod[0]!.timeOfUseRates[0]!.rates[0]!, { unitPrice: '0.29' }),
    ]
    for (const change of changes) {
      const v = origin()
      change(v.electricityContract)
      assert.equal(onlyVersion(compareHome(createCatalogue(v), standard)).facts.purchases, null)
    }
    for (const change of [
      { description: 'wholesale export' },
      { startDate: '2026-10-27' },
      { scheme: 'PREMIUM' },
      { payerType: 'GOVERNMENT' },
    ]) {
      const v = origin()
      Object.assign(v.electricityContract.solarFeedInTariff[0]!, change)
      const row = onlyVersion(compareHome(createCatalogue(v), standard))
      assert.equal(row.summer.creditAUD, null)
      assert.equal(
        row.winter.purchasesAUD,
        onlyVersion(compareHome(catalogue, standard)).winter.purchasesAUD,
      )
    }
  })

  it('only the selected residential revisions, meter and OTHER conditions enter the pilot', () => {
    const catalogue = createCatalogue(origin())

    for (const change of [
      { planId: 'OTHER@EME' },
      { lastUpdated: at },
      { endpoint: 'ovo-energy' },
    ]) {
      const v = origin()
      Object.assign(v.selection.scope, change)
      assert.throws(() => createCatalogue(v), /Unreviewed/)
    }
    for (const change of [
      { family: 'free4' },
      { fairUseExampleKWh: 24 },
      { eveningOrder: 'volume-first' },
    ]) {
      const v = origin()
      Object.assign(v.selection, change)
      assert.throws(() => createCatalogue(v), /Unreviewed|Unexpected/)
    }
    const wrong = origin('flat')
    wrong.selection.scope = origin().selection.scope
    assert.throws(() => createCatalogue(wrong), /Unreviewed/)
    for (const change of [
      { eligibility: [] },
      { meterTypes: ['Type 6'] },
      { terms: 'VPP required.' },
    ]) {
      const v = origin()
      Object.assign(v.electricityContract, change)
      assert.throws(() => createCatalogue(v), /Unreviewed/)
    }
    for (const i of [0, 1, 2]) {
      const v = origin()
      v.electricityContract.eligibility[i]!.description = 'Changed condition'
      assert.throws(() => createCatalogue(v), /Unreviewed/)
    }
    for (const solar of [false, true])
      for (const battery of [false, true]) {
        const row = onlyVersion(
          compareHome(catalogue, createRequest({ home: { solar, battery, inverterKW: 50.01 } })),
        )
        assert.equal(row.eligibility, 'needs-confirmation')
        assert.equal(row.annualAUD.status, solar ? 'indicative' : 'held')
        assert.equal(row.checks.includes('access-without-solar'), !solar)
        for (const check of [
          'smart-meter',
          'network-tariff',
          'stored-solar-rights',
          'net-metering',
          'no-premium-feed-in',
          'inverter-or-export-limit',
        ])
          assert.ok(row.checks.includes(check))
      }
  })

  it('strict worker facts bind circuit, times, identifiers and revision, omitting private material', () => {
    const home = createHome()

    const c = buildCatalogue(at, originVersions().map(input), [])
    assert.doesNotMatch(
      JSON.stringify(c),
      /description|eligibility|electricityContract|sha256|displayName|Battery Rewards/,
    )
    const v = c.versions[0]!,
      other = c.versions[1]!
    assert.equal(v.family, 'origin')
    assert.equal(other.family, 'origin')
    for (const edit of [
      { circuit: other.circuit },
      { controlledLoad: true },
      { lastUpdated: at },
      { endpoint: 'other' },
      { purchases: { ...v.purchases, midday: '0.299' } },
      { purchases: { ...v.purchases, peakWindow: { from: '16:00', until: '21:00' } } },
      { retailer: { ...v.retailer, evening: { ...v.retailer.evening, from: '18:00' } } },
      { retailer: { ...v.retailer, evening: { ...v.retailer.evening, firstKWh: 15 } } },
      { inverterOrExportLimitKW: 10 },
    ])
      assert.throws(() =>
        compareHome({ ...c, versions: [Object.assign({}, v, edit)] }, { at, home }),
      )
    for (const offset of [-1, 0]) {
      const result = compareHome(c, {
        at: new Date(Date.parse(v.effectiveFrom) + offset).toISOString(),
        home,
      })
      assert.equal(Object.keys(result.versions).length, offset === 0 ? 3 : 0)
    }
  })

  it('adding Battery Earner preserves all sixteen keys, results and Free 4 choices', () => {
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
      aglStanding(),
    ]
    for (const active of [[], [createCorrection()]]) {
      const old = buildCatalogue(at, prior.map(input), active)
      const current = buildCatalogue(at, [...prior, ...originVersions()].map(input), active)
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
            assert.equal(Object.keys(after.versions).length, 19)
            assert.deepEqual(after.free4, before.free4)
            for (const [key, row] of Object.entries(before.versions))
              assert.deepEqual(after.versions[key], row)
          }
    }
  })
})
