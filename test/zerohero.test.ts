import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { assertNear, decimalNumber } from './helpers/assertions.ts'
import { onlyVersion } from './helpers/comparison.ts'
import { compareHome } from '../src/engine.ts'
import { aud, kWh, lowImportReward } from '../src/home/day.ts'
import { eveningSale } from '../src/home/sales.ts'
import { buildCatalogue } from '../src/ingest/catalogue.ts'
import { at, createHome, createRequest } from './fixtures/home.ts'
import { anytime, createCorrection, versions } from './fixtures/pilot.ts'
import { createCatalogue, input } from './fixtures/catalogue.ts'
import { flowVersions } from './fixtures/offers/flow.ts'
import { zerohero } from './fixtures/offers/zerohero.ts'

describe('ZEROHERO', () => {
  it('both standard ZEROHERO circuits exclude missing systems, even with VPP willingness and example sizes', () => {
    const c = createCatalogue(zerohero(), zerohero({ controlledLoad: true }))
    for (const [solar, battery, reasons] of [
      [false, true, ['requires-solar']],
      [true, false, ['requires-battery']],
      [false, false, ['requires-solar', 'requires-battery']],
    ] as const) {
      for (const vpp of ['allow', 'decline', 'ask'] as const) {
        const rows = Object.values(
          compareHome(c, {
            at,
            home: createHome({ solar, battery, solarKW: 10, usableKWh: 32 }),
            vpp,
          }).versions,
        )
        assert.equal(rows.length, 2)
        for (const r of rows) {
          assert.equal(r.eligibility, 'excluded')
          assert.deepEqual(r.exclusions, reasons)
          assert.equal(r.facts.family, 'zerohero')
          assert.equal(r.facts.vpp.participation, 'optional')
          for (const season of [r.summer, r.winter]) {
            assert.equal(season.freeChargeKWh, null)
            assert.equal(season.storedSolarKWh, null)
            assert.equal(season.purchasesAUD, null)
            assert.equal(season.supplyAUD, null)
            assert.equal(season.creditAUD, null)
            assert.equal(season.netAUD.status, 'held')
          }
          assert.equal(r.annualAUD.status, 'held')
        }
      }
    }
  })

  it('declining VPP and retailer control preserves both self-scheduled versions, without granting rights', () => {
    const home = createHome()
    const independent = createRequest({ vpp: 'decline', retailerControl: 'decline' })

    const c = createCatalogue(zerohero(), zerohero({ controlledLoad: true }))
    const result = compareHome(c, independent)
    assert.equal(Object.keys(result.versions).length, 2)
    assert.deepEqual(result.versions, compareHome(c, { at, home }).versions)
    for (const r of Object.values(result.versions)) {
      assert.equal(r.eligibility, 'needs-confirmation')
      assert.deepEqual(r.exclusions, [])
      assert.equal(r.facts.family, 'zerohero')
      assert.deepEqual(r.facts.requires, ['solar', 'battery', 'smart-meter'])
      assert.deepEqual(r.facts.vpp, {
        participation: 'optional',
        signUpCheckbox: 'required',
        connection: 'separate-inverter-details',
        selfScheduling: true,
        eventCredit: 'excluded',
      })
      assert.ok(r.checks.includes('smart-meter'))
      assert.equal(r.gridPermission, 'unknown')
      assert.equal(r.storedExportPermission, 'unknown')
      assert.ok(decimalNumber(r.winter.freeChargeKWh) > 0)
      assert.equal(r.summer.storedSolarKWh, '8.25')
    }
  })

  it('adding both circuits preserves the eight earlier rows, including the original Free 4 suggestion', () => {
    const home = createHome()
    const independent = createRequest({ vpp: 'decline', retailerControl: 'decline' })

    const eight = [...versions(), anytime(), ...flowVersions()]
    const old = buildCatalogue(at, eight.map(input), [createCorrection()])
    const c = buildCatalogue(
      at,
      [...eight, zerohero(), zerohero({ controlledLoad: true })].map(input),
      [createCorrection()],
    )
    for (const strategy of ['set-and-forget', 'balanced', 'maximise-earnings'] as const) {
      const before = compareHome(old, { at, home, strategy })
      const result = compareHome(c, { ...independent, strategy })
      assert.equal(Object.keys(result.versions).length, 10)
      assert.deepEqual(result.free4, before.free4)
      for (const [key, value] of Object.entries(before.versions))
        assert.deepEqual(result.versions[key], value)
      const [general, controlled] = c.versions.slice(8).map((v) => result.versions[v.key]!)
      assert.equal(general!.facts.planId, 'GLO1127666MRE2@EME')
      assert.equal(controlled!.facts.planId, 'GLO1127667MRE2@EME')
      assert.deepEqual(general!.summer, controlled!.summer)
      assert.deepEqual(general!.winter, controlled!.winter)
      assert.equal(general!.annualAUD.status, 'indicative')
      assert.deepEqual(controlled!.annualAUD, { status: 'held', reasons: ['controlled-load'] })
    }
  })

  it('sign-up and VPP willingness never grant control, sales rights, rewards or event income', () => {
    const home = createHome()
    const independent = createRequest({ vpp: 'decline', retailerControl: 'decline' })

    const c = createCatalogue(zerohero())
    const original = compareHome(c, { at, home })
    assert.equal(original.assumptions.vpp, 'ask')
    assert.equal(original.assumptions.retailerControl, 'ask')
    assert.deepEqual(original.assumptions.zerohero, {
      rewardPercent: 85,
      rewardBasis: 'no-evening-imports',
      eveningIncentive: true,
      assumeDailyTier: true,
    })
    for (const vpp of ['allow', 'decline'] as const)
      for (const retailerControl of ['allow', 'decline'] as const) {
        const r = compareHome(c, { at, home, vpp, retailerControl })
        assert.equal(r.assumptions.vpp, vpp)
        assert.equal(r.assumptions.retailerControl, retailerControl)
        assert.deepEqual(r.versions, original.versions)
        const v = onlyVersion(r)
        assert.equal(v.retailerControlPermission, 'unknown')
        assert.equal(v.rewardEligibility, 'unknown')
        assert.equal(v.summer.supplyAUD, '2.035')
        assert.equal(v.summer.creditAUD, '0.825')
        assert.equal(v.summer.lowImportRewardAUD, '0.85')
        assert.deepEqual(v.summer.netAUD, { status: 'indicative', value: '0.36' })
      }
    assert.doesNotMatch(
      JSON.stringify(c),
      /dispatch event|incentives|electricityContract|discounts|description|eligibility|365-day/,
    )
    for (const rewardPercent of [-1, 100.1, 101, 0.5])
      assert.throws(() => compareHome(c, { ...independent, zerohero: { rewardPercent } }))
    assert.throws(() => compareHome(c, Object.assign({ eventCredit: true }, independent)))
    assert.throws(() =>
      compareHome(c, Object.assign({ retailerControlPermission: 'allow' }, independent)),
    )
  })

  it('the inclusive incentive replaces the base on 15 kWh, independently of reward and sales vetoes', () => {
    const independent = createRequest({ vpp: 'decline', retailerControl: 'decline' })
    const catalogue = createCatalogue(zerohero())

    const strategy = 'maximise-earnings'
    const active = onlyVersion(compareHome(catalogue, { ...independent, strategy }))
    assert.equal(active.summer.storedSolarKWh, '16.5')
    assert.equal(active.summer.creditAUD, '1.53')
    const base = onlyVersion(
      compareHome(catalogue, { ...independent, strategy, zerohero: { eveningIncentive: false } }),
    )
    assert.equal(base.summer.creditAUD, '0.33')
    assert.equal(base.summer.lowImportRewardAUD, '0.85')
    const noReward = onlyVersion(
      compareHome(catalogue, { ...independent, strategy, zerohero: { rewardPercent: 0 } }),
    )
    assert.equal(noReward.summer.creditAUD, '1.53')
    assert.equal(noReward.summer.lowImportRewardAUD, '0')
    assert.deepEqual(noReward.summer.netAUD, { status: 'indicative', value: '0.505' })
    const noSale = onlyVersion(
      compareHome(catalogue, { ...independent, strategy, storedSales: 'decline' }),
    )
    assert.equal(noSale.summer.storedSolarKWh, '0')
    assert.equal(noSale.summer.creditAUD, '0')
    assert.equal(noSale.summer.lowImportRewardAUD, '0.85')
    assertNear(
      noSale.summer.directSolarKWh,
      decimalNumber(active.summer.directSolarKWh) + 16.5 / 0.95 ** 2,
    )
    assert.deepEqual(
      noSale.summer,
      onlyVersion(compareHome(catalogue, { ...independent, strategy: 'set-and-forget' })).summer,
    )
    assert.deepEqual(eveningSale(0n, null), { sold: 0n, credit: 0n })
    for (const [wh, credit] of [
      [14999n, '1.4999'],
      [15000n, '1.5'],
      [15001n, '1.50002'],
    ] as const) {
      const sale = eveningSale((wh * kWh) / 1000n, {
        firstKWh: 15,
        firstAUDPerKWh: '0.10',
        tailAUDPerKWh: '0.02',
        dailyOrder: 'volume-first',
      })
      assert.ok('credit' in sale)
      assert.equal(aud(sale.credit), credit)
    }
  })

  it('assume a single daily reward only when the entire evening load is covered', () => {
    const independent = createRequest({ vpp: 'decline', retailerControl: 'decline' })
    const catalogue = createCatalogue(zerohero())

    const v = catalogue.versions[0]!
    assert.equal(v.family, 'zerohero')
    assert.deepEqual(v.lowImport, {
      from: '18:00',
      until: '21:00',
      maxKWhPerHour: '0.03',
      audPerDay: '1',
    })
    for (const [wh, expected] of [
      [7999n, '0'],
      [8000n, '0.85'],
      [8001n, '0.85'],
    ] as const)
      assert.equal(aud(lowImportReward((wh * kWh) / 1000n, v.lowImport, 85)!), expected)
    assert.equal(
      onlyVersion(compareHome(catalogue, { ...independent, zerohero: { rewardPercent: 100 } }))
        .summer.lowImportRewardAUD,
      '1',
    )
    assert.equal(
      onlyVersion(
        compareHome(catalogue, { ...independent, home: createHome({ usableKWh: 10.42 }) }),
      ).summer.lowImportRewardAUD,
      '0',
    )
    assert.equal(
      onlyVersion(
        compareHome(catalogue, { ...independent, home: createHome({ usableKWh: 10.43 }) }),
      ).summer.lowImportRewardAUD,
      '0.85',
    )
    const off = onlyVersion(compareHome(catalogue, { ...independent, gridCharging: 'decline' }))
    assert.equal(off.winter.freeChargeKWh, '0')
    assert.equal(off.winter.paidChargeKWh, '0')
    assert.ok(decimalNumber(off.winter.freeHouseKWh) > 0)
    // April, August and September cover the peak directly from stored PV.
    assertNear(off.winter.lowImportRewardAUD, (91 * 0.85) / 183)
    assert.equal(off.summer.creditAUD, '0.825')
  })

  it('the noon start leaves one paid heating hour and three shared hours, with a separate paid refill', () => {
    const independent = createRequest({ vpp: 'decline', retailerControl: 'decline' })
    const catalogue = createCatalogue(zerohero())

    const r = onlyVersion(compareHome(catalogue, independent))
    assert.equal(r.facts.family, 'zerohero')
    assert.deepEqual(r.facts.noonWindow, {
      from: '12:00',
      until: '15:00',
      listedDailyKWh: 50,
      excessAUDPerKWh: '0.28',
      conflictingPeriodDays: 28,
    })
    assert.ok(r.checks.includes('daily-vs-28-day') && r.checks.includes('charging-pauses'))
    // June and July need grid energy at midday. May and August have
    // simultaneous surplus, so only paid charging can complete a refill.
    assertNear(r.winter.freeHouseKWh, (3 * (30 * 0.8 + 31 * 0.4)) / 183)
    assertNear(
      r.winter.freeChargeKWh,
      (30 * (12 / 0.95 ** 2 - 3.9) + 31 * (12 / 0.95 ** 2 - 4.3)) / 183,
    )
    const mayTopUp = 8 / 0.95 ** 2 - 5.2
    assertNear(r.winter.paidChargeKWh, (31 * mayTopUp) / 183)
    assertNear(
      r.winter.purchasesAUD,
      ((30 * 0.8 + 31 * 0.4 + 31 * (mayTopUp + 4 + 12 - 9.7 * 0.95 ** 2)) * 0.45 * 1.1) / 183,
    )
    assert.equal(
      onlyVersion(compareHome(catalogue, { ...independent, strategy: 'set-and-forget' })).winter
        .paidChargeKWh,
      '0',
    )
    assertNear(
      r.winter.creditAUD,
      ((30 * (14.9 * 0.95 ** 2 - 12) + 30 * (20.5 * 0.95 ** 2 - 12)) * 0.5 * 0.1) / 183,
    )
  })

  it('4.4 kW reference for payment comparisons uses each monthly reward and refill once', () => {
    const independent = createRequest({ vpp: 'decline', retailerControl: 'decline' })
    const catalogue = createCatalogue(zerohero())

    // At 4.4 kW each summer day has spare PV and each winter day has
    // heating imports. Winter solar outside the four heating hours goes
    // into storage. No month needs a paid refill to cover the evening.
    const solarKW = 4.4
    let cost = 365 * (1.85 * 1.1 - 0.85)
    for (const [n, sun] of [
      [31, 4.95],
      [30, 5.69],
      [31, 6.41],
      [31, 6.31],
      [28, 5.8],
      [31, 4.66],
    ] as const) {
      const extra = (solarKW * sun - 4) * 0.95 ** 2 - 12
      cost -= n * extra * 0.5 * 0.1
    }
    for (const [n, sun] of [
      [30, 3.37],
      [31, 2.4],
      [30, 1.95],
      [31, 2.15],
      [31, 2.85],
      [30, 3.93],
    ] as const) {
      const solar = solarKW * sun * 0.2
      const heating = 4.7 - solar
      const delivery = (solar + 3 * (6 - heating)) * 0.95 ** 2
      assert.ok(delivery >= 8)
      cost += n * (heating + Math.max(0, 12 - delivery)) * 0.45 * 1.1
    }
    const r = onlyVersion(compareHome(catalogue, { ...independent, home: createHome({ solarKW }) }))
    assert.equal(r.annualAUD.status, 'indicative')
    assertNear(r.annualAUD.value, cost)
    assert.equal(Math.round(cost), 648)
    for (const [strategy, annual] of [
      ['set-and-forget', 762],
      ['balanced', 719],
    ] as const) {
      const a = onlyVersion(
        compareHome(catalogue, { ...independent, home: createHome({ solarKW: 4 }), strategy }),
      ).annualAUD
      assert.equal(a.status, 'indicative')
      assert.equal(Math.round(decimalNumber(a.value)), annual)
    }
  })

  it('missing or disputed daily allowance holds only days that use the tier', () => {
    const independent = createRequest({ vpp: 'decline', retailerControl: 'decline' })
    const catalogue = createCatalogue(zerohero())

    const v = zerohero()
    Reflect.deleteProperty(
      v.electricityContract.tariffPeriod[0]!.timeOfUseRates[1]!.rates[0]!,
      'volume',
    )
    for (const r of [
      onlyVersion(compareHome(createCatalogue(v), independent)),
      onlyVersion(compareHome(catalogue, { ...independent, zerohero: { assumeDailyTier: false } })),
    ]) {
      assert.deepEqual(r.summer, onlyVersion(compareHome(catalogue, independent)).summer)
      assert.equal(r.winter.freeChargeKWh, null)
      assert.equal(
        r.winter.creditAUD,
        onlyVersion(compareHome(catalogue, independent)).winter.creditAUD,
      )
      assert.deepEqual(r.annualAUD, { status: 'held', reasons: ['daily-tier-unconfirmed'] })
    }
  })

  it('drift and incomplete schedules withhold affected pricing independently', () => {
    const independent = createRequest({ vpp: 'decline', retailerControl: 'decline' })
    const catalogue = createCatalogue(zerohero())

    for (const edit of [
      'hour',
      'peak',
      'volume',
      'gap',
      'tail',
      'rate',
      'adjustment',
      'demand',
      'clock',
    ]) {
      const v = zerohero()
      const c = v.electricityContract
      const p = c.tariffPeriod[0]!
      const [peak, noon, shoulder] = p.timeOfUseRates
      if (edit === 'hour') noon!.timeOfUse[0]!.startTime = '11:00'
      if (edit === 'peak') peak!.timeOfUse[0]!.days = ['SUN']
      if (edit === 'volume') Object.assign(peak!.rates[0]!, { volume: 4 })
      if (edit === 'gap') shoulder!.timeOfUse[0]!.endTime = '15:58'
      if (edit === 'tail') noon!.rates.pop()
      if (edit === 'rate') noon!.rates[0]!.unitPrice = '0.00000001'
      if (edit === 'adjustment') Object.assign(c, { variation: 'monthly PEA' })
      if (edit === 'demand') Object.assign(p, { demandCharges: [{}] })
      if (edit === 'clock') c.timeZone = 'AEST'
      const r = onlyVersion(compareHome(createCatalogue(v), independent))
      assert.equal(r.summer.purchasesAUD, null, edit)
      assert.equal(r.summer.supplyAUD, '2.035')
      assert.equal(r.summer.creditAUD, edit === 'clock' ? null : '0.825')
      assert.equal(r.annualAUD.status, 'held')
    }
    for (const edit of ['period', 'extra', 'volume', 'gap', 'price', 'outside', 'estimate']) {
      const v = zerohero()
      const rates = v.electricityContract.solarFeedInTariff
      const b = rates[1]!.timeVaryingTariffs[0]!
      if (edit === 'period') b.period = 'P1D'
      if (edit === 'extra') rates.push(rates[0]!)
      if (edit === 'volume') Object.assign(b.rates[0]!, { volume: 15 })
      if (edit === 'gap') b.timeVariations[0]!.endTime = '15:58'
      if (edit === 'price') Reflect.deleteProperty(b.rates[0]!, 'unitPrice')
      if (edit === 'outside') b.rates[0]!.unitPrice = '0.01'
      if (edit === 'estimate') Object.assign(rates[0]!, { description: 'Export estimate' })
      const r = onlyVersion(compareHome(createCatalogue(v), independent))
      assert.equal(r.summer.creditAUD, null, edit)
      assert.equal(r.summer.availableStoredSolarKWh, '16.5')
      assert.equal(r.summer.lowImportRewardAUD, '0.85')
      assert.equal(
        r.winter.purchasesAUD,
        onlyVersion(compareHome(catalogue, independent)).winter.purchasesAUD,
      )
    }
  })

  it('a missing base holds excess or base-only sales, while a zero base stops them', () => {
    const independent = createRequest({ vpp: 'decline', retailerControl: 'decline' })

    const v = zerohero()
    const price = v.electricityContract.solarFeedInTariff[0]!.timeVaryingTariffs[0]!.rates[0]!
    Reflect.deleteProperty(price, 'unitPrice')
    assert.equal(
      onlyVersion(compareHome(createCatalogue(v), independent)).summer.creditAUD,
      '0.825',
    )
    const active = { strategy: 'maximise-earnings' } as const
    const base = { zerohero: { eveningIncentive: false } }
    assert.deepEqual(
      onlyVersion(compareHome(createCatalogue(v), { ...independent, ...active })).summer.netAUD,
      { status: 'held', reasons: ['tail-price'] },
    )
    assert.deepEqual(
      onlyVersion(compareHome(createCatalogue(v), { ...independent, ...base })).summer.netAUD,
      { status: 'held', reasons: ['evening-price'] },
    )
    price.unitPrice = '0.00'
    assert.equal(
      onlyVersion(compareHome(createCatalogue(v), { ...independent, ...active })).summer
        .storedSolarKWh,
      '15',
    )
    assert.equal(
      onlyVersion(compareHome(createCatalogue(v), { ...independent, ...base })).summer
        .storedSolarKWh,
      '0',
    )
  })

  it('unrecognised, duplicate or changed benefit clauses cannot create a credit', () => {
    const independent = createRequest({ vpp: 'decline', retailerControl: 'decline' })

    for (const index of [1, 2])
      for (const edit of ['missing', 'duplicate', 'changed', 'discount']) {
        const v = zerohero()
        const c = v.electricityContract
        const term = c.incentives[index]!
        if (edit === 'duplicate') c.incentives.push(term)
        else if (edit === 'changed') term.description = term.description.replace('6pm', '5pm')
        else {
          c.incentives.splice(index, 1)
          if (edit === 'discount') c.discounts[0]!.description = term.description
        }
        const r = onlyVersion(compareHome(createCatalogue(v), independent))
        if (index === 1) {
          assert.equal(r.summer.lowImportRewardAUD, null)
          assert.equal(r.summer.creditAUD, '0.825')
          assert.deepEqual(r.summer.netAUD, { status: 'held', reasons: ['low-import-reward'] })
          assert.equal(
            onlyVersion(
              compareHome(createCatalogue(v), { ...independent, zerohero: { rewardPercent: 0 } }),
            ).annualAUD.status,
            'indicative',
          )
          assert.equal(
            onlyVersion(
              compareHome(createCatalogue(v), {
                ...independent,
                home: createHome({ usableKWh: 2 }),
              }),
            ).summer.lowImportRewardAUD,
            '0',
          )
        } else {
          assert.equal(r.summer.lowImportRewardAUD, '0.85')
          assert.deepEqual(r.summer.netAUD, { status: 'held', reasons: ['evening-incentive'] })
          assert.equal(
            onlyVersion(
              compareHome(createCatalogue(v), {
                ...independent,
                zerohero: { eveningIncentive: false },
              }),
            ).summer.creditAUD,
            '0.165',
          )
          assert.equal(
            onlyVersion(compareHome(createCatalogue(v), { ...independent, storedSales: 'decline' }))
              .annualAUD.status,
            'indicative',
          )
        }
      }
  })

  it('a product label alone cannot transfer ZEROHERO economics or bypass equipment and circuit checks', () => {
    for (const edit of [
      'brand',
      'family',
      'other',
      'circuit',
      'selection',
      'solar',
      'battery',
      'meter',
    ]) {
      const v = zerohero()
      if (edit === 'brand') v.selection.scope.endpoint = 'other'
      if (edit === 'family') v.selection.family = 'free4'
      if (edit === 'other') v.selection.scope.planId = 'GLO123MRE2@EME'
      if (edit === 'circuit') v.selection.scope.planId = 'GLO1127667MRE2@EME'
      if (edit === 'selection') v.selection.fairUseExampleKWh = 24
      if (edit === 'solar') v.electricityContract.eligibility.shift()
      if (edit === 'battery') v.electricityContract.eligibility.pop()
      if (edit === 'meter') v.electricityContract.eligibility.splice(1, 1)
      assert.throws(() => createCatalogue(v), /Unreviewed|Unexpected/, edit)
    }
  })
})
