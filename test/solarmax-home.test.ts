import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { assertNear, decimalNumber } from './helpers/assertions.ts'
import { onlyVersion } from './helpers/comparison.ts'
import { buildCatalogue } from '../src/ingest/catalogue.ts'
import { compareHome, type HomeRequest } from '../src/engine.ts'
import { flowVersions } from './fixtures/offers/flow.ts'
import { four4free } from './fixtures/offers/four4free.ts'
import { zerohero } from './fixtures/offers/zerohero.ts'
import { at, createHome, createRequest } from './fixtures/home.ts'
import { createCatalogue, input } from './fixtures/catalogue.ts'
import { versions, anytime, createCorrection } from './fixtures/pilot.ts'
import { solarMax } from './fixtures/offers/solarmax.ts'
import { aud, creditFor, kWh } from '../src/home/day.ts'
import { eveningSale } from '../src/home/sales.ts'
import { schedule, importsFor } from '../src/home/solarmax.ts'

function terms(source = solarMax()) {
  const v = createCatalogue(source).versions[0]!
  assert.equal(v.family, 'solarmax')
  return v
}

describe('SolarMax', () => {
  it('same December instants as P7f and P7g change the 11 am import and 6 pm direct sale', () => {
    const v = terms()
    // Adelaide half hours at UTC+10:30. No battery or rescheduling here.
    const imports = [4, 16, 22, 24, 32]
    const sales = [35, 36, 37]
    for (const clock of ['LOCAL', 'AEST'] as const) {
      const s = schedule(clock, '2026-12-26')
      const groups = { midnightTo6: 0n, peak: 0n, shoulder: 0n, midday: 0n }
      for (const slot of imports) groups[s.buy(slot)] += kWh
      const purchases = importsFor(v, groups)
      assert.equal(groups.midday, clock === 'LOCAL' ? 2n * kWh : kWh)
      assert.equal(aud(purchases!), clock === 'LOCAL' ? '1.10451' : '1.45618')
      const eligible = BigInt(sales.filter(s.evening).length) * kWh
      const sale = eveningSale(eligible, v.retailer.evening)
      assert.ok(!('hold' in sale))
      const credit = sale.credit + creditFor(3n * kWh - eligible, v.retailer.outsideAUDPerKWh!)
      assert.equal(aud(credit), clock === 'LOCAL' ? '0.35' : '0.25')
    }
  })

  it('every half hour follows the selected clock including both Adelaide timer changes', () => {
    for (const [date, shift] of [
      ['2027-04-03', 1],
      ['2027-04-04', -1],
      ['2027-10-02', -1],
      ['2027-10-03', 1],
    ] as const) {
      const fixed = schedule('AEST', date)
      const local = schedule('LOCAL', date)
      for (let slot = 0; slot < 48; slot++) {
        const buy = (i: number) =>
          i < 12
            ? 'midnightTo6'
            : i < 22
              ? 'shoulder'
              : i < 28
                ? 'midday'
                : i < 30
                  ? 'shoulder'
                  : i < 42
                    ? 'peak'
                    : 'shoulder'
        assert.equal(local.buy(slot), buy(slot))
        assert.equal(local.evening(slot), slot >= 36 && slot < 42)
        const startOffset = date.startsWith('2027-04') ? 1 : -1
        const contract = (slot - (slot < 4 ? startOffset : shift) + 48) % 48
        assert.equal(fixed.buy(slot), buy(contract))
        assert.equal(fixed.evening(slot), contract >= 36 && contract < 42)
      }
    }
  })

  it('both daily counters stop at their own limit and price the first excess Wh once', () => {
    const v = terms()
    assert.deepEqual(v.freeWindow, {
      from: '11:00',
      until: '14:00',
      listedDailyKWh: 50,
      excessAUDPerKWh: '0.3197',
    })
    const wh = kWh / 1000n
    for (const delta of [-1n, 0n, 1n]) {
      const charge = importsFor(v, {
        midnightTo6: 0n,
        peak: 0n,
        shoulder: 0n,
        midday: (50000n + delta) * wh,
      })
      assert.equal(aud(charge!), delta === 1n ? '0.00035167' : '0')
      const sale = eveningSale((30000n + delta) * wh, v.retailer.evening)
      assert.ok(!('hold' in sale))
      assert.equal(aud(sale.credit), delta === 1n ? '4.50005' : delta === 0n ? '4.5' : '4.49985')
    }
    // For stored solar the equal-price tail cannot repay conversion losses.
    const shifted = eveningSale(30001n * wh, v.retailer.evening, '0.05')
    assert.ok(!('hold' in shifted))
    assert.equal(shifted.sold, 30n * kWh)
  })

  it('the thirteenth row keeps all twelve prior versions and Free 4 choices across clocks and homes', () => {
    const home = createHome()
    const batteryOnly = createHome({ solar: false })
    const solarOnly = createHome({ battery: false })

    const prior = [
      ...versions(),
      anytime(),
      ...flowVersions(),
      zerohero(),
      zerohero({ controlledLoad: true }),
      four4free(),
      four4free({ controlledLoad: true }),
    ]
    for (const active of [[], [createCorrection()]]) {
      const twelve = buildCatalogue(at, prior.map(input), active)
      const c = buildCatalogue(at, [...prior, solarMax()].map(input), active)
      assert.equal(c.schema, 'home-10')
      assert.equal(c.rulesId, 'adelaide-10')
      for (const h of [home, solarOnly, batteryOnly, createHome({ solar: false, battery: false })])
        for (const strategy of ['balanced', 'set-and-forget', 'maximise-earnings'] as const) {
          const q = { at, home: h, strategy }
          const previous = compareHome(twelve, q)
          for (const solarMaxClock of ['LOCAL', 'AEST'] as const) {
            const current = compareHome(c, { ...q, solarMaxClock })
            assert.equal(current.version, 10)
            assert.equal(Object.keys(current.versions).length, 13)
            assert.deepEqual(current.free4, previous.free4)
            for (const [key, expected] of Object.entries(previous.versions))
              assert.deepEqual(current.versions[key], expected)
          }
        }
    }
  })

  it('Balanced adapts its timer, keeps the clock unresolved and accounts for forgone direct solar', () => {
    const catalogue = createCatalogue(solarMax())

    const local = onlyVersion(compareHome(catalogue, createRequest()))
    const fixed = onlyVersion(compareHome(catalogue, createRequest({ solarMaxClock: 'AEST' })))
    assert.deepEqual(
      local,
      onlyVersion(compareHome(catalogue, createRequest({ solarMaxClock: 'LOCAL' }))),
    )
    assert.deepEqual(local.facts, fixed.facts)
    assert.equal(local.facts.family, 'solarmax')
    assert.equal(local.facts.listedClock, 'AEST')
    assert.equal(local.facts.clockPrecedence, 'unresolved')
    assert.equal(local.assumedClock, 'LOCAL')
    assert.equal(fixed.assumedClock, 'AEST')
    assert.equal(fixed.resetAssumption, 'contract-midnight')
    assert.deepEqual(local.summer.adelaideWindows, {
      free: { from: '11:00', until: '14:00' },
      evening: { from: '18:00', until: '21:00' },
    })
    assert.deepEqual(local.winter.adelaideWindows, local.summer.adelaideWindows)
    assert.deepEqual(fixed.summer.adelaideWindows, {
      free: { from: '11:30', until: '14:30' },
      evening: { from: '18:30', until: '21:30' },
    })
    assert.deepEqual(fixed.winter.adelaideWindows, {
      free: { from: '10:30', until: '13:30' },
      evening: { from: '17:30', until: '20:30' },
    })
    for (const r of [local, fixed]) {
      assert.equal(r.eligibility, 'needs-confirmation')
      assert.equal(r.storedExportPermission, 'unknown')
      assert.equal(r.gridPermission, 'unknown')
      for (const reason of [
        'clock-precedence',
        'overnight-access',
        'daily-tiers',
        'stored-solar-rights',
        'gst-basis',
      ])
        assert.ok(r.checks.includes(reason))
      const d = r.summer
      const direct = (1025.33 * 10) / 182 - 4 - (12 + 8.25) / 0.95 ** 2
      assert.equal(d.storedSolarKWh, '8.25')
      assertNear(d.directSolarKWh, direct)
      assertNear(d.displacedCreditAUD, (0.05 * 8.25) / 0.95 ** 2)
      assertNear(d.daytimeCreditAUD, direct * 0.05)
      assertNear(d.creditAUD, direct * 0.05 + 8.25 * 0.15)
      assert.equal(d.netAUD.status, 'indicative')
      assertNear(d.netAUD.value, 1.5636 * 1.1 - direct * 0.05 - 8.25 * 0.15)
    }
    // In June and July alone, heating exceeds PV by 0.8 and 0.4 kW.
    // A half hour moves from free to peak. Each day's refill still fits.
    const lost = (30 * 0.8 + 31 * 0.4) / 2
    assert.equal(local.annualAUD.status, 'indicative')
    assert.equal(fixed.annualAUD.status, 'indicative')
    assertNear(fixed.annualAUD.value, decimalNumber(local.annualAUD.value) + lost * 0.5344 * 1.1)
    assertNear(local.winter.freeHouseKWh, (6 * lost) / 183)
    assertNear(fixed.winter.freeHouseKWh, (5 * lost) / 183)
    assert.equal(local.winter.freeChargeKWh, fixed.winter.freeChargeKWh)
    assert.equal(local.winter.freeChargeKWh, '3.064373401147')
  })

  it('without solar an earlier winter refill leaves more room for charging but costs more in heating', () => {
    const batteryOnly = createHome({ solar: false })
    const catalogue = createCatalogue(solarMax())

    const local = onlyVersion(compareHome(catalogue, createRequest({ home: batteryOnly }))).winter
    const fixed = onlyVersion(
      compareHome(catalogue, createRequest({ home: batteryOnly, solarMaxClock: 'AEST' })),
    ).winter
    assert.equal(local.freeHouseKWh, '14.1')
    assert.equal(local.freeChargeKWh, '3.9')
    assert.equal(fixed.freeHouseKWh, '11.75')
    assert.equal(fixed.freeChargeKWh, '6.25')
    const paid = 8 / 0.95 ** 2 - 6.25
    assertNear(fixed.paidChargeKWh, paid)
    assertNear(fixed.purchasesAUD, 1.1 * (0.15 * (4 + paid) + 4.7 * 0.3197 + 2.35 * 0.5344))
    assertNear(local.purchasesAUD, 1.1 * (0.15 * (4 + paid + 2.35) + 4.7 * 0.3197))
    assert.equal(fixed.storedSolarKWh, '0')
    const veto = onlyVersion(
      compareHome(
        catalogue,
        createRequest({ home: batteryOnly, solarMaxClock: 'AEST', gridCharging: 'decline' }),
      ),
    )
    assert.equal(veto.winter.freeHouseKWh, '11.75')
    assert.equal(veto.winter.freeChargeKWh, '0')
    assert.equal(veto.winter.paidChargeKWh, '0')
    assertNear(veto.summer.purchasesAUD, (8 * 0.5344 + 3.5 * 0.15 + 1.5 * 0.3197) * 1.1)
    const simple = onlyVersion(
      compareHome(catalogue, createRequest({ home: batteryOnly, strategy: 'set-and-forget' })),
    )
    assert.equal(simple.winter.paidChargeKWh, '0')
    assert.equal(simple.winter.freeChargeKWh, '3.9')
  })

  it('a shifted sale shares the inverter with the home and never spends the reserve', () => {
    const solarOnly = createHome({ battery: false })
    const catalogue = createCatalogue(solarMax())

    const large = { home: createHome({ usableKWh: 60 }), strategy: 'maximise-earnings' } as const
    assert.equal(
      onlyVersion(compareHome(catalogue, createRequest(large))).summer.storedSolarKWh,
      '26',
    )
    // March alone lacks enough surplus to fill the longer unshared part.
    assertNear(
      onlyVersion(compareHome(catalogue, createRequest({ ...large, solarMaxClock: 'AEST' }))).summer
        .storedSolarKWh,
      (151 * 27 + 31 * ((46.6 - 4) * 0.95 ** 2 - 12)) / 182,
    )
    assert.equal(
      onlyVersion(
        compareHome(
          catalogue,
          createRequest({ ...large, home: { ...large.home, solarKW: 60 }, solarMaxClock: 'AEST' }),
        ),
      ).winter.storedSolarKWh,
      '25',
    )
    assert.equal(
      onlyVersion(compareHome(catalogue, createRequest({ home: { usableKWh: 2 } }))).summer
        .storedSolarKWh,
      '0',
    )
    assert.equal(
      onlyVersion(compareHome(catalogue, createRequest({ strategy: 'maximise-earnings' }))).summer
        .storedSolarKWh,
      '16.5',
    )
    const passive = onlyVersion(
      compareHome(catalogue, createRequest({ storedSales: 'decline' })),
    ).summer
    assert.equal(passive.displacedCreditAUD, '0')
    assert.equal(passive.storedSolarKWh, '0')
    assertNear(passive.creditAUD, ((1025.33 * 10) / 182 - 4 - 12 / 0.95 ** 2) * 0.05)
    assertNear(
      onlyVersion(compareHome(catalogue, createRequest({ home: solarOnly }))).summer.directSolarKWh,
      (1025.33 * 10) / 182 - 4,
    )
  })

  it('a positive evening uplift must cover round-trip losses strictly, before rounding', () => {
    const source = solarMax()
    const rates = source.electricityContract.solarFeedInTariff.map(
      (e) => e.timeVaryingTariffs[0]!.rates[0]!,
    )
    rates[2]!.unitPrice = '0.09025'
    for (const price of ['0.099999999999999999', '0.10', '0.100000000000000001']) {
      rates[0]!.unitPrice = price
      const d = onlyVersion(compareHome(createCatalogue(source), createRequest())).summer
      assert.equal(d.storedSolarKWh, price.endsWith('1') ? '8.25' : '0')
    }
  })

  it('missing or conflicting export terms hold dependent flows, keeping purchases and independent credits', () => {
    const batteryOnly = createHome({ solar: false })
    const solarOnly = createHome({ battery: false })
    const standard = createRequest()

    const v = solarMax()
    const feed = v.electricityContract.solarFeedInTariff
    const rate = (index: number) => feed[index]!.timeVaryingTariffs[0]!.rates[0]!
    v.selection.eveningOrder = null
    assert.deepEqual(onlyVersion(compareHome(createCatalogue(v), standard)).summer.netAUD, {
      status: 'held',
      reasons: ['evening-tiers'],
    })
    assert.equal(
      onlyVersion(compareHome(createCatalogue(v), createRequest({ home: solarOnly }))).annualAUD
        .status,
      'indicative',
    )
    v.selection.eveningOrder = 'volume-first'
    rate(1).unitPrice = ''
    assert.equal(
      onlyVersion(compareHome(createCatalogue(v), standard)).annualAUD.status,
      'indicative',
    )
    assert.equal(terms(v).retailer.evening?.tailAUDPerKWh, null)
    rate(0).unitPrice = ''
    assert.deepEqual(onlyVersion(compareHome(createCatalogue(v), standard)).summer.netAUD, {
      status: 'held',
      reasons: ['first-price'],
    })
    rate(0).unitPrice = '0.15'
    rate(2).unitPrice = ''
    assert.deepEqual(onlyVersion(compareHome(createCatalogue(v), standard)).summer.netAUD, {
      status: 'held',
      reasons: ['daytime-price'],
    })
    assert.equal(
      onlyVersion(compareHome(createCatalogue(v), createRequest({ home: batteryOnly }))).annualAUD
        .status,
      'indicative',
    )
    rate(2).unitPrice = '0.00'
    assert.equal(
      onlyVersion(compareHome(createCatalogue(v), standard)).summer.displacedCreditAUD,
      '0',
    )
    feed.reverse()
    assert.equal(onlyVersion(compareHome(createCatalogue(v), standard)).summer.creditAUD, '1.2375')
    feed.push(feed[2]!)
    assert.equal(terms(v).retailer.evening, null)
    assert.equal(
      onlyVersion(compareHome(createCatalogue(v), createRequest({ home: solarOnly }))).annualAUD
        .status,
      'indicative',
    )
    feed[0]!.timeVaryingTariffs[0]!.timeVariations[0]!.endTime = '18:00'
    assert.equal(onlyVersion(compareHome(createCatalogue(v), standard)).summer.creditAUD, null)
    assert.equal(
      onlyVersion(compareHome(createCatalogue(v), standard)).winter.freeChargeKWh,
      '3.064373401147',
    )
  })

  it('absolute sale dates are inclusive, cannot roll over or be borrowed across entries', () => {
    const home = createHome()
    const batteryOnly = createHome({ solar: false })
    const solarOnly = createHome({ battery: false })
    const standard = createRequest()

    const v = solarMax()
    const feed = v.electricityContract.solarFeedInTariff
    assert.deepEqual(terms().retailer.applies, { from: '2026-07-01', through: '2030-06-30' })
    for (const e of feed) {
      e.startDate = '2026-12-26'
      e.endDate = '2027-12-25'
    }
    assert.equal(
      onlyVersion(compareHome(createCatalogue(v), standard)).annualAUD.status,
      'indicative',
    )
    for (const e of feed) e.endDate = '2026-12-26'
    assert.deepEqual(onlyVersion(compareHome(createCatalogue(v), standard)).annualAUD, {
      status: 'held',
      reasons: ['retailer-end'],
    })
    const next = { at: '2026-12-26T13:30:00Z' }
    for (const h of [home, solarOnly]) {
      const expired = onlyVersion(
        compareHome(createCatalogue(v), createRequest({ ...next, home: h })),
      )
      assert.deepEqual(expired.summer.netAUD, {
        status: 'held',
        reasons: ['retailer-applicability'],
      })
      assert.equal(expired.summer.creditAUD, null)
      assert.notEqual(expired.summer.purchasesAUD, null)
    }
    assert.equal(
      onlyVersion(compareHome(createCatalogue(v), createRequest({ ...next, home: batteryOnly })))
        .annualAUD.status,
      'indicative',
    )
    feed[1]!.endDate = '2027-06-30'
    assert.equal(terms(v).retailer.applies, null)
    feed[0]!.endDate = '2026-12-25'
    assert.equal(terms(v).retailer.applies, null)
    feed[0]!.startDate = ''
    assert.equal(terms(v).retailer.applies, null)
  })

  it('missing daily allowance holds only a used window, invalid imports keep the independent solar example', () => {
    const standard = createRequest()

    const source = solarMax()
    const period = source.electricityContract.tariffPeriod[0]!
    const bands = period.timeOfUseRates
    const midday = bands[3]!.rates
    Reflect.deleteProperty(midday[0]!, 'volume')
    const r = onlyVersion(compareHome(createCatalogue(source), standard))
    assert.equal(r.summer.netAUD.status, 'indicative')
    assert.deepEqual(r.winter.netAUD, { status: 'held', reasons: ['daily-tier-unconfirmed'] })
    assert.equal(
      importsFor(terms(source), { midnightTo6: 0n, peak: 0n, shoulder: 0n, midday: kWh }),
      null,
    )
    for (const change of [
      () => {
        midday[1]!.unitPrice = '0.32'
      },
      () => {
        midday[1]!.unitPrice = '0.3197'
        midday[0]!.unitPrice = '0.00000001'
      },
      () => {
        midday[0]!.unitPrice = '0.00'
        bands[2]!.timeOfUse[0]!.endTime = '06:00'
      },
      () => {
        bands[2]!.timeOfUse[0]!.endTime = '05:59'
        bands[3]!.timeOfUse[0]!.days = ['MON']
      },
      () => {
        bands[3]!.timeOfUse[0]!.days = bands[0]!.timeOfUse[0]!.days
        period.startDate = '11-01'
      },
      () => {
        period.startDate = '01-01'
        Object.assign(period, { demandCharges: [] })
      },
    ]) {
      change()
      const partial = onlyVersion(compareHome(createCatalogue(source), standard)).summer
      assert.deepEqual(partial.netAUD, { status: 'held', reasons: ['import-terms'] })
      assert.equal(partial.adelaideWindows?.free, null)
      assert.equal(partial.storedSolarKWh, '8.25')
      assert.equal(partial.eveningCreditAUD?.status, 'indicative')
    }
  })

  it('the clock, identity, requirements and tariff shape are scoped to the selected listing', () => {
    const home = createHome()

    for (const change of [
      (v: ReturnType<typeof solarMax>) => {
        v.selection.scope.lastUpdated = at
      },
      (v: ReturnType<typeof solarMax>) => {
        v.selection.scope.endpoint = 'example'
      },
      (v: ReturnType<typeof solarMax>) => {
        v.selection.scope.planId = 'COV1117617MRE3@EME'
      },
      (v: ReturnType<typeof solarMax>) => {
        v.electricityContract.meterTypes.pop()
      },
      (v: ReturnType<typeof solarMax>) => {
        v.electricityContract.eligibility.push({ type: 'EXISTING_BATTERY' })
      },
      (v: ReturnType<typeof solarMax>) => {
        v.electricityContract.timeZone = 'LOCAL'
      },
      (v: ReturnType<typeof solarMax>) => {
        Object.assign(v.electricityContract.tariffPeriod[0]!, { timeZone: 'LOCAL' })
      },
      (v: ReturnType<typeof solarMax>) => {
        v.selection.fairUseExampleKWh = 24
      },
    ]) {
      const v = solarMax()
      change(v)
      assert.throws(() => terms(v), /Unreviewed|Unexpected/)
    }
    const c = buildCatalogue(at, [input(solarMax())], [])
    const v = c.versions[0]!
    assert.equal(v.family, 'solarmax')
    assert.throws(() =>
      compareHome(c, { at, home, solarMaxClock: 'UTC' } as unknown as HomeRequest),
    )
    for (const extra of [
      { privateNotes: 'never publish' },
      { clockPrecedence: 'AEST' },
      { freeWindow: null },
      { retailer: { ...v.retailer, applies: null } },
    ])
      assert.throws(() =>
        compareHome({ ...c, versions: [Object.assign({}, v, extra)] }, { at, home }),
      )
  })

  it('at 6 kW the assumed timer changes which annual example costs less than standard ZEROHERO', () => {
    const c = buildCatalogue(at, [solarMax(), zerohero()].map(input), [])
    for (const solarMaxClock of ['LOCAL', 'AEST'] as const) {
      const r = compareHome(c, { at, home: createHome({ solarKW: 6 }), solarMaxClock })
      const solar = r.versions[c.versions[0]!.key]!
      const hero = r.versions[c.versions[1]!.key]!
      assert.equal(hero.annualAUD.status, 'indicative')
      assert.equal(hero.annualAUD.value, '549.616714030471')
      assert.equal(solar.annualAUD.status, 'indicative')
      assert.equal(
        solar.annualAUD.value,
        solarMaxClock === 'LOCAL' ? '485.086011972992' : '572.064639972992',
      )
      assert.equal(
        decimalNumber(solar.annualAUD.value) < decimalNumber(hero.annualAUD.value),
        solarMaxClock === 'LOCAL',
      )
      // Independent winter calculation. The early half hour already has
      // surplus PV. Heating in the last half hour moves to peak on AEST.
      let winter = 0
      for (const [days, pv] of [
        [30, 33.7],
        [31, 24],
        [30, 19.5],
        [31, 21.5],
        [31, 28.5],
        [30, 39.3],
      ] as const) {
        const hourly = pv * 0.6 * 0.2
        const imports = Math.max(0, 4.7 - hourly)
        const surplus = hourly + 4 * Math.max(0, hourly - 4.7)
        const room = (solarMaxClock === 'LOCAL' ? 3 : 2.5) * (6 - imports)
        const input = surplus + (imports > 0 ? room : 0)
        const refill = Math.max(0, 8 / 0.9025 - input)
        const overnight = Math.max(0, 12 - (input + refill) * 0.9025)
        const heating = imports * (0.3197 + (solarMaxClock === 'LOCAL' ? 0 : 0.5344 / 2))
        winter += days * (heating + (refill + overnight) * 0.15) * 1.1
      }
      assertNear(solar.winter.purchasesAUD, winter / 183)
    }
  })

  it('paid charging must beat later purchases after losses and never uses an estimated rate', () => {
    const batteryOnly = createHome({ solar: false })

    const v = solarMax()
    const bands = v.electricityContract.tariffPeriod[0]!.timeOfUseRates
    const night = bands[2]!.rates[0]!
    const winter = () =>
      onlyVersion(compareHome(createCatalogue(v), createRequest({ home: batteryOnly }))).winter
    night.unitPrice = '0.31'
    assertNear(winter().paidChargeKWh, 8 / 0.9025 - 3.9)
    bands[0]!.rates[0]!.unitPrice = '0.33'
    assert.equal(winter().paidChargeKWh, '0')
    night.unitPrice = '0.34'
    assert.equal(winter().purchasesAUD, null)
    night.unitPrice = 'invalid'
    assert.equal(winter().purchasesAUD, null)
    night.unitPrice = '0.15'
    Object.assign(v.electricityContract, { variation: 'Test monthly PEA.' })
    assert.equal(winter().purchasesAUD, null)
    assert.equal(winter().creditAUD, '0')
    v.displayName = 'Wholesale export'
    assert.equal(terms(v).retailer.applies, null)
  })
})
