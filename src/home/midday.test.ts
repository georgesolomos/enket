import { decimalNumber } from '../../test/helpers/assertions.ts'
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { juneCharging, junePair, middayCharging, juneDiversion } from './midday.ts'
import { at, createHome, createRequest } from '../../test/fixtures/home.ts'

describe('June charging after household demand', () => {
  const home = { postcode: '5000', solar: false, battery: true }
  const battery = { at, home }
  const noon = { from: '12:00', until: '15:00', assumedDailyKWh: 24 }
  const weekend = { from: '10:00', until: '16:00', assumedDailyKWh: 15 }

  it('three hours on 6 kW leave 3.9 kWh after heating and 6 kWh of the listed tier beyond reach', () => {
    const light = juneCharging(battery, noon, 1)
    assert.equal(light.physicalInputKWh, '15')
    assert.equal(light.usefulInputKWh, '13.296398891967')
    assert.equal(light.conditional!.deliveredFromChargeKWh, '12')
    const heated = juneCharging(battery, noon)
    assert.equal(heated.physicalInputKWh, '3.9')
    assert.equal(heated.houseKWh, '14.1')
    assert.equal(heated.outsideHouseKWh, '4.7')
    assert.deepEqual(heated.conditional, {
      firstHouseKWh: '14.1',
      excessHouseKWh: '0',
      firstChargeKWh: '3.9',
      deliveredFromChargeKWh: '3.51975',
      unusedKWh: '6',
    })
    assert.equal(heated.permission, 'unknown')
    assert.equal(heated.gridCharging, 'ask')
    assert.equal(juneCharging(battery, noon, 6).physicalInputKWh, '0')
  })

  it('a longer weekend window can leave no first-tier charging even with spare connection capacity', () => {
    const heated = juneCharging(battery, weekend)
    assert.equal(heated.physicalInputKWh, '17.2')
    assert.equal(heated.outsideHouseKWh, '0')
    assert.equal(heated.conditional!.firstChargeKWh, '0')
    assert.equal(heated.conditional!.excessHouseKWh, '3.8')
    assert.equal(juneCharging(battery, weekend, 1).conditional!.firstChargeKWh, '11')
    for (const [kw, charge, excess] of [
      [3.74, '0.04', '0'],
      [3.75, '0', '0'],
      [3.76, '0', '0.04'],
    ] as const) {
      const split = juneCharging(battery, weekend, kw).conditional!
      assert.equal(split.firstChargeKWh, charge)
      assert.equal(split.excessHouseKWh, excess)
    }
  })

  it('June PV serves heating first and both windows can cover the remaining 12 kWh target', () => {
    const both = { at, home: { ...home, solar: true } }
    for (const w of [noon, weekend]) {
      const r = juneCharging(both, w)
      assert.equal(r.houseKWh, w === noon ? '2.4' : '3.2')
      assert.equal(r.solarChargeKWh, '3.9')
      assert.equal(r.usefulInputKWh, '9.396398891967')
      assert.equal(r.conditional!.deliveredFromChargeKWh, '8.48025')
    }
    assert.equal(juneCharging(both, noon, 1).physicalInputKWh, '0')
    assert.equal(juneCharging(both, weekend).physicalInputKWh, '26.8')
  })

  it('reserve, inverter and a charging veto constrain different parts of the quantity example', () => {
    const sized = (changes: object) => juneCharging({ at, home: { ...home, ...changes } }, noon)
    assert.equal(sized({ usableKWh: 2.95 }).physicalInputKWh, '1')
    assert.equal(sized({ inverterKW: 1 }).physicalInputKWh, '3')
    assert.equal(sized({ battery: false }).physicalInputKWh, '0')
    const veto = juneCharging({ ...battery, gridCharging: 'decline' }, noon)
    assert.equal(veto.physicalInputKWh, '3.9')
    assert.equal(veto.usefulInputKWh, '0')
    assert.equal(veto.conditional!.firstHouseKWh, '14.1')
    assert.equal(veto.conditional!.firstChargeKWh, '0')
    assert.equal(juneCharging({ ...battery, gridCharging: 'allow' }, noon).permission, 'unknown')
  })

  it('missing and zero allowances differ and unsupported hours cannot be rounded into the window', () => {
    const unknown = juneCharging(battery, { ...noon, assumedDailyKWh: null })
    assert.equal(unknown.physicalInputKWh, '3.9')
    assert.equal(unknown.conditional, null)
    assert.equal(
      juneCharging(battery, { ...noon, assumedDailyKWh: 0 }).conditional!.excessHouseKWh,
      '14.1',
    )
    for (const change of [
      { from: '09:30' },
      { until: '14:59' },
      { until: '12:00' },
      { assumedDailyKWh: -1 },
      { permission: true },
    ])
      assert.throws(() => juneCharging(battery, { ...noon, ...change }))
    for (const kW of [-0.01, 6.01, 0.001]) assert.throws(() => juneCharging(battery, noon, kW))
  })
})

describe('Seasonal charging with a fixed timer', () => {
  const battery = { at, home: { postcode: '5000', battery: true, solar: false } }
  const both = { at, home: { ...battery.home, solar: true } }
  const early = { from: '10:30', until: '14:30', assumedDailyKWh: 24 }
  const late = { from: '11:30', until: '15:30', assumedDailyKWh: 24 }
  const timer = { from: '11:30', until: '14:30' }

  it('the common three hours reduce charging but leave the whole four-hour tier shared with heating', () => {
    for (const hours of [early, late]) {
      const full = middayCharging(battery, hours, 6)
      // 3.5 × (6 − 4.7) + 0.5 × 6, then 95% each way.
      assert.equal(full.physicalInputKWh, '7.55')
      assert.equal(full.outsideHouseKWh, '2.35')
      assert.deepEqual(full.conditional, {
        firstHouseKWh: '16.45',
        excessHouseKWh: '0',
        firstChargeKWh: '7.55',
        deliveredFromChargeKWh: '6.813875',
        unusedKWh: '0',
      })
      const fixed = middayCharging(battery, { ...hours, timer }, 6)
      assert.equal(fixed.houseKWh, '16.45')
      assert.equal(fixed.physicalInputKWh, '7.55')
      assert.equal(fixed.usefulInputKWh, '3.9')
      assert.equal(fixed.conditional!.unusedKWh, '3.65')
      assert.equal(fixed.conditional!.deliveredFromChargeKWh, '3.51975')
      assert.equal(middayCharging(battery, hours, 6, 6).usefulInputKWh, '3')
      assert.equal(middayCharging(battery, { ...hours, timer }, 6, 6).usefulInputKWh, '0')
      assert.equal(
        middayCharging({ ...battery, gridCharging: 'decline' }, hours, 6).usefulInputKWh,
        '0',
      )
      assert.equal(
        middayCharging(battery, hours, 6, 1).conditional!.firstChargeKWh,
        '13.296398891967',
      )
    }
  })

  it('a timer must fit the tariff and the month must be explicit and valid', () => {
    for (const change of [
      { from: '11:00' },
      { until: '16:00' },
      { until: '11:30' },
      { from: '11:31' },
    ])
      assert.throws(() => middayCharging(battery, { ...late, timer: { ...timer, ...change } }, 6))
    for (const month of [0, 13, 6.5]) assert.throws(() => middayCharging(battery, late, month))
  })

  it('monthly solar changes the useful refill independently of the timer', () => {
    // June 10 kW array. 3.9 kW covers most heating, 3.9 kWh of other PV
    // goes into storage. The 15:00 half-hour adds 3 kWh of connection room.
    const june = middayCharging(both, late, 6)
    assert.equal(june.houseKWh, '2.8')
    assert.equal(june.outsideHouseKWh, '0.4')
    assert.equal(june.solarChargeKWh, '3.9')
    assert.equal(june.physicalInputKWh, '21.2')
    assert.equal(june.usefulInputKWh, '9.396398891967')
    assert.equal(middayCharging(both, { ...late, timer }, 6).usefulInputKWh, june.usefulInputKWh)
    // May and August surplus blocks grid charging until 15:00. The earlier window
    // would miss the only useful grid half-hour.
    for (const month of [5, 8]) {
      assert.equal(middayCharging(both, late, month).usefulInputKWh, '3')
      assert.equal(middayCharging(both, early, month).usefulInputKWh, '0')
      assert.equal(middayCharging(both, { ...late, timer }, month).usefulInputKWh, '0')
    }
    // July provides 4.3 kWh of spare solar, leaving 12 / 0.95² − 4.3.
    assert.equal(middayCharging(both, late, 7).usefulInputKWh, '8.996398891967')
    assert.equal(middayCharging(both, { ...late, timer }, 7).usefulInputKWh, '8.996398891967')
    assert.equal(middayCharging(both, late, 9).usefulInputKWh, '0')
    assert.equal(middayCharging(both, late, 4).usefulInputKWh, '0')
    assert.equal(middayCharging(both, late, 10).physicalInputKWh, '0')
  })
})

describe('Allowances on consecutive June days', () => {
  const battery = { at, home: { postcode: '5000', battery: true, solar: false } }
  const both = { at, home: { ...battery.home, solar: true } }
  const noon = { from: '12:00', until: '15:00' }
  const daily = { dailyKWh: 24 }
  const shared = { sharedOpeningKWh: 24 }

  it('daily renewal restores the tier after heating and a refill use 18 of 24 kWh', () => {
    const fresh = junePair(battery, noon, daily)
    const carried = junePair(battery, noon, shared)
    for (const day of [fresh, carried]) {
      assert.equal(day.physicalInputKWh, '3.9')
      assert.equal(day.outsideHouseKWh, '4.7')
      assert.equal(day.gridCharging, 'ask')
      assert.equal(day.permission, 'unknown')
      assert.deepEqual(day.conditional!.first, {
        firstHouseKWh: '14.1',
        excessHouseKWh: '0',
        firstChargeKWh: '3.9',
        deliveredFromChargeKWh: '3.51975',
        unusedKWh: '6',
      })
    }
    assert.deepEqual(fresh.conditional!.second, fresh.conditional!.first)
    assert.equal(fresh.conditional!.totalChargeKWh, '7.8')
    assert.equal(fresh.conditional!.totalDeliveredKWh, '7.0395')
    assert.deepEqual(carried.conditional!.second, {
      firstHouseKWh: '6',
      excessHouseKWh: '8.1',
      firstChargeKWh: '0',
      deliveredFromChargeKWh: '0',
      unusedKWh: '0',
    })
    assert.equal(carried.conditional!.totalDeliveredKWh, '3.51975')
  })

  it('at 2 kW the second day’s heating takes the last of a shared tier', () => {
    for (const [kw, charge, excess] of [
      [1.99, '0.03', '0'],
      [2, '0', '0'],
      [2.01, '0', '0.03'],
    ] as const) {
      const pair = junePair(battery, noon, shared, kw).conditional!
      assert.equal(pair.first.unusedKWh, '6')
      assert.equal(pair.second.firstChargeKWh, charge)
      assert.equal(pair.second.excessHouseKWh, excess)
    }
  })

  it('June solar can leave enough for both refills but a partially used tier changes day two', () => {
    // Each day uses 2.4 + (12 / .95² − 3.9). Compare the exact second
    // balance with the result of independently rounding the final remainder.
    const pair = junePair(both, noon, shared)
    assert.equal(pair.houseKWh, '2.4')
    assert.equal(pair.solarChargeKWh, '3.9')
    assert.equal(pair.conditional!.first.firstChargeKWh, '9.396398891967')
    assert.equal(pair.conditional!.second.firstChargeKWh, '9.396398891967')
    assert.equal(pair.conditional!.totalDeliveredKWh, '16.9605')
    assert.equal(pair.conditional!.second.unusedKWh, '0.407202216066')
    for (const [opening, unused, delivered] of [
      [23.59, '0', '16.957975'],
      [23.6, '0.007202216066', '16.9605'],
    ] as const) {
      const r = junePair(both, noon, { sharedOpeningKWh: opening }).conditional!
      assert.equal(r.second.unusedKWh, unused)
      assert.equal(r.totalDeliveredKWh, delivered)
    }
  })

  it('shared balance respects equality, exhaustion, vetoes and unknowns independently', () => {
    for (const [opening, charge, excess] of [
      [14.09, '0', '0.01'],
      [14.1, '0', '0'],
      [14.11, '0.01', '0'],
    ] as const) {
      const r = junePair(battery, noon, { sharedOpeningKWh: opening }).conditional!
      assert.equal(r.first.firstChargeKWh, charge)
      assert.equal(r.first.excessHouseKWh, excess)
      assert.equal(r.second.excessHouseKWh, '14.1')
    }
    const unknown = junePair(battery, noon, null)
    assert.equal(unknown.conditional, null)
    assert.equal(unknown.physicalInputKWh, '3.9')
    const spent = junePair(battery, noon, { sharedOpeningKWh: 0 }).conditional!
    assert.equal(spent.totalChargeKWh, '0')
    assert.equal(spent.first.excessHouseKWh, '14.1')
    const veto = junePair({ ...battery, gridCharging: 'decline' }, noon, shared)
    assert.equal(veto.physicalInputKWh, '3.9')
    assert.equal(veto.conditional!.totalChargeKWh, '0')
    assert.equal(veto.conditional!.second.firstHouseKWh, '9.9')
    assert.equal(junePair({ ...both, gridCharging: 'allow' }, noon, daily).permission, 'unknown')
    for (const bad of [
      { dailyKWh: -1 },
      { sharedOpeningKWh: -1 },
      { sharedOpeningKWh: 0.001 },
      { ...daily, ...shared },
      { ...daily, permission: true },
    ])
      assert.throws(() => junePair(battery, noon, bad))
    assert.throws(() => junePair(battery, { ...noon, until: '14:59' }, daily))
  })

  it('shortfall includes limits on discharge and consent, and uses the actual second balance', () => {
    const home = { postcode: '5000', solar: false, battery: true }
    const hours = { from: '12:00', until: '15:00' }
    const daily = { dailyKWh: 24 }
    const pair = junePair({ at, home }, hours, { sharedOpeningKWh: 24 }).conditional!
    assert.equal(pair.firstShortfallKWh, '8.48025')
    assert.equal(pair.secondShortfallKWh, '12')
    const declined = junePair(
      { at, home: { ...home, solar: true }, gridCharging: 'decline' },
      hours,
      daily,
    )
    assert.equal(declined.conditional?.firstShortfallKWh, '8.48025')
    for (const limits of [{ inverterKW: 1 }, { usableKWh: 2 }, { battery: false }]) {
      const day = junePair({ at, home: { ...home, ...limits } }, hours, daily, 0)
      assert.equal(day.conditional?.firstShortfallKWh, 'inverterKW' in limits ? '9.2925' : '12')
    }
    assert.equal(junePair({ at, home }, hours, null).conditional, null)
  })
})

describe('Replacing morning solar with a later refill', () => {
  const home = createHome()
  const both = createRequest()
  const noon = { from: '12:00', until: '15:00', assumedDailyKWh: 24 } as const
  const early = { from: '11:00', until: '15:00', assumedDailyKWh: 28 } as const

  it('replacing a morning solar kWh increases the home refill once on either sale route', () => {
    for (const hours of [noon, early]) {
      const r = juneDiversion(both, hours)
      assert.equal(r.reason, null)
      assert.equal(r.reserveKWh, 2)
      assert.equal(r.houseKWh, hours === noon ? '2.4' : '3.2')
      assert.equal(r.keep!.gridForHomeKWh, juneCharging(both, hours).conditional!.firstChargeKWh)
      assert.deepEqual(r.keep, {
        solarForHomeKWh: '3.9',
        gridForHomeKWh: '9.396398891967',
        shortfallKWh: '0',
      })
      const use = {
        solarForHomeKWh: '2.9',
        gridForHomeKWh: '10.396398891967',
        deliveredToHomeKWh: '12',
      }
      assert.deepEqual(r.direct, { ...use, directSolarKWh: '1' })
      assert.deepEqual(r.evening, { ...use, solarForSaleKWh: '1', storedSolarExportKWh: '0.9025' })
      for (const sale of [r.direct, r.evening]) {
        const ac = decimalNumber(sale.solarForHomeKWh) + decimalNumber(sale.gridForHomeKWh)
        // The two AC quantities are displayed to 12 decimal places.
        assert.ok(Math.abs(ac * 0.95 * 0.95 - 12) < 1e-12)
      }
      assert.deepEqual(
        [r.permission, r.directPermission, r.storedPermission],
        ['unknown', 'unknown', 'unknown'],
      )
    }
  })

  it('with half the panels, only the fourth hour leaves another kWh after heating', () => {
    const small = { at, home: { ...home, solarKW: 5 } }
    const late = juneDiversion(small, noon)
    assert.equal(late.reason, 'insufficient-refill')
    assert.deepEqual(late.keep, {
      solarForHomeKWh: '1.95',
      gridForHomeKWh: '9.75',
      shortfallKWh: '1.44075',
    })
    assert.equal(late.direct, null)
    assert.equal(late.evening, null)
    const longer = juneDiversion(small, early)
    assert.equal(juneCharging(small, early).physicalInputKWh, '13')
    assert.equal(longer.evening?.gridForHomeKWh, '12.346398891967')
    assert.equal(longer.evening?.solarForHomeKWh, '0.95')
  })

  it('reserve protects the home before the extra 0.95 stored kWh', () => {
    const inspect = (usableKWh: number) => juneDiversion({ at, home: { ...home, usableKWh } }, noon)
    // 2 + 12/.95 for direct, plus .95 for storage.
    assert.equal(inspect(14.63).reason, 'home-and-reserve')
    assert.equal(inspect(14.64).direct?.directSolarKWh, '1')
    assert.equal(inspect(15.58).reason, 'storage-room')
    assert.equal(inspect(15.58).evening, null)
    assert.ok(inspect(15.59).evening)
    assert.equal(
      juneDiversion({ at, home: { ...home, inverterKW: 1.99 } }, noon).reason,
      'home-and-reserve',
    )
  })

  it('the general-use tier must cover the house, ordinary refill and the additional kWh', () => {
    const check = (assumedDailyKWh: number | null) =>
      juneDiversion(both, { ...noon, assumedDailyKWh })
    assert.equal(check(null).reason, 'unknown-allowance')
    assert.equal(check(0).keep?.gridForHomeKWh, '0')
    assert.equal(check(12).keep?.shortfallKWh, '0')
    assert.equal(check(12).direct, null)
    assert.ok(check(13).evening)
    assert.throws(() => check(-1))
    const injected = { ...noon, permission: true }
    assert.throws(() => juneDiversion(both, injected))
    assert.equal(
      juneDiversion({ at, home: { ...home, solarKW: 15 } }, early).reason,
      'insufficient-refill',
    )
  })

  it('a veto, missing equipment or too little morning sun cannot release a solar kWh', () => {
    for (const change of [{ solar: false }, { battery: false }])
      assert.equal(juneDiversion({ at, home: { ...home, ...change } }, early).reason, 'equipment')
    assert.equal(
      juneDiversion({ at, home: { ...home, solarKW: 2 } }, early).reason,
      'insufficient-solar',
    )
    assert.equal(juneDiversion({ ...both, gridCharging: 'decline' }, early).reason, 'grid-declined')
    for (const change of [{ storedSales: 'decline' }, { strategy: 'set-and-forget' }] as const) {
      const r = juneDiversion({ ...both, ...change }, early)
      assert.equal(r.reason, 'stored-sale-off')
      assert.equal(r.evening, null)
      assert.ok(r.direct)
    }
  })
})
