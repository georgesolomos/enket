import { it } from 'node:test'
import assert from 'node:assert/strict'
import { seasonalTimer, timer, settings } from '../../test/fixtures/national.ts'
import { timerDay } from './timer.ts'
it('uses local standing hours, preserves a larger retailer benefit and stops at the cutoff', () => {
  const r = {
    ...timer(),
    distributor: 'Ausgrid',
    offerType: 'STANDING' as const,
    basis: 'solar-sharer' as const,
    clock: 'AEST' as const,
    retailerDailyKWh: 30,
  }
  const s = settings({ solar: false, heatingKW: 3, freeCharging: 'decline' })
  const jan = timerDay(r, s, '2027-01-12')
  assert.equal(jan.status, 'indicative')
  assert.equal(jan.listedLocal.from, '12:00')
  assert.equal(jan.charging.from, '11:00')
  assert.equal(jan.charging.dailyKWh, 30)
  assert.equal(jan.charging.conditional?.firstChargeKWh, '0')
  assert.equal(jan.charging.houseKWh, '9')
  assert.equal(timerDay(r, s, '2027-07-01').status, 'held')
})
const january = '2027-01-12'
const june = '2027-06-12'
const fixed = { ...timer(), clock: 'AEST', from: '12:00', until: '15:00' } as const
const battery = settings({ solar: false, heatingKW: 3, importLimitKW: 6 })

it('counts both partial hours in Eucla and charges only after reserving the full house share', () => {
  const s = { ...battery, zone: 'Australia/Eucla' as const }
  const day = timerDay(fixed, s, january)
  assert.equal(day.status, 'indicative')
  assert.deepEqual(day.listedLocal, { from: '10:45', until: '13:45' })
  // 15 minutes at 6 kW then 165 minutes at 3 kW. Noon leaves 105 minutes.
  assert.equal(day.charging.usefulInputKWh, '9.75')
  assert.equal(day.noonTimer.usefulInputKWh, '5.25')
  const capped = timerDay({ ...fixed, retailerDailyKWh: 12 }, s, january)
  assert.equal(capped.status, 'indicative')
  for (const option of [capped.charging, capped.noonTimer]) {
    assert.equal(option.houseKWh, '8.25')
    assert.deepEqual(option.conditional, {
      firstHouseKWh: '8.25',
      excessHouseKWh: '0',
      firstChargeKWh: '3.75',
      deliveredFromChargeKWh: '3.384375',
    })
  }
})

for (const [date, from, until, house, full, noon] of [
  [january, '12:30', '15:30', '7.5', '10.5', '10.5'],
  [june, '11:30', '14:30', '9', '9', '7.5'],
] as const) {
  it('uses the Adelaide half-hour offset on ' + date, () => {
    const day = timerDay(fixed, { ...battery, zone: 'Australia/Adelaide' }, date)
    assert.equal(day.status, 'indicative')
    assert.deepEqual(day.listedLocal, { from, until })
    assert.equal(day.charging.houseKWh, house)
    assert.equal(day.noonTimer.houseKWh, house)
    assert.equal(day.charging.usefulInputKWh, full)
    assert.equal(day.noonTimer.usefulInputKWh, noon)
  })
}

it('excludes a sunny morning shoulder even with a small panel, but uses a dark one', () => {
  const r = { ...timer(), from: '10:00' } as const
  const s = settings({ solarKW: 0.1, importLimitKW: 6, heatingKW: 3, solarYieldKWhPerKW: 1 })
  const sun = timerDay(r, s, january)
  assert.equal(sun.status, 'indicative')
  // No morning demand. Even 10 W is surplus. From 11, 15 W offsets heating.
  assert.equal(sun.charging.houseKWh, '8.955')
  assert.equal(sun.charging.usefulInputKWh, '9.045')
  assert.equal(sun.noonTimer.usefulInputKWh, '6.03')
  for (const dark of [
    battery,
    settings({ heatingKW: 3, solarYieldKWhPerKW: 0, importLimitKW: 6 }),
  ]) {
    const day = timerDay(r, dark, january)
    assert.equal(day.status, 'indicative')
    assert.equal(day.charging.usefulInputKWh, '13.296398891967')
    assert.equal(day.noonTimer.usefulInputKWh, '6')
  }
})

it('restores the hour after generation ends even while Sydney still observes daylight saving', () => {
  const s = settings({ solarKW: 0.1, importLimitKW: 6, solarYieldKWhPerKW: 1 })
  // Both 12–15 AEST windows are 13–16 local. The first two hours have
  // 1.315 or 1.32 kW spare. April has no generation in the final hour.
  for (const [date, room] of [
    ['2027-03-31', '2.63'],
    ['2027-04-01', '8.64'],
  ] as const) {
    const day = timerDay(fixed, s, date)
    assert.equal(day.status, 'indicative')
    assert.deepEqual(day.listedLocal, { from: '13:00', until: '16:00' })
    assert.equal(day.charging.usefulInputKWh, room)
    assert.deepEqual(day.noonTimer, day.charging)
  }
})

it('keeps unknown allowances and disputed prices separate from physical room', () => {
  const r = { ...timer(), retailerDailyKWh: null }
  const unknown = timerDay(r, battery, june)
  assert.equal(unknown.status, 'indicative')
  assert.equal(unknown.charging.conditional, null)
  assert.equal(unknown.noonTimer.conditional, null)
  const disputed = timerDay({ ...r, basis: 'disputed', listedPrice: '0.01' }, battery, june)
  assert.equal(disputed.status, 'physical-only')
  assert.equal(disputed.reason, 'conflicting-price')
  assert.equal(disputed.charging.usefulInputKWh, '9')
  assert.equal(disputed.charging.conditional, null)
})

it('does not grant charging room beyond household, equipment or willingness limits', () => {
  for (const s of [
    { ...battery, importLimitKW: 3 },
    { ...battery, inverterKW: 0 },
    { ...battery, reserveKWh: 32 },
    { ...battery, freeCharging: 'decline' as const },
    { ...battery, gridCharging: 'decline' as const },
  ]) {
    const day = timerDay({ ...timer(), retailerDailyKWh: 8 }, s, june)
    assert.equal(day.status, 'indicative')
    for (const option of [day.charging, day.noonTimer]) {
      assert.equal(option.usefulInputKWh, '0')
      assert.equal(option.conditional?.firstHouseKWh, '8')
      assert.equal(option.conditional.excessHouseKWh, '1')
    }
  }
})

for (const [reason, s] of [
  ['missing-clock', { ...battery, zone: null }],
  ['missing-solar-yield', settings()],
  ['import-limit', { ...battery, importLimitKW: 2.99 }],
  ['unsupported-hours', { ...battery, zone: 'Australia/Perth' }],
] as const) {
  it('holds the timer for ' + reason, () => {
    const r = { ...timer(), clock: 'AEST' as const }
    const held = timerDay(r, s, june)
    const expected = { status: 'held', date: june, reason }
    if (reason === 'missing-solar-yield' || reason === 'import-limit') {
      const listedLocal = { from: '11:00', until: '14:00' }
      assert.deepEqual(held, { ...expected, listedLocal, window: { ...listedLocal, dailyKWh: 24 } })
    } else assert.deepEqual(held, expected)
  })
}

for (const [date, from, until] of [
  ['2026-10-01', '10:00', '14:00'],
  ['2026-10-04', '11:00', '15:00'],
  [january, '11:00', '15:00'],
  ['2027-04-04', '10:00', '14:00'],
  ['2027-04-30', '10:00', '14:00'],
  ['2027-05-01', '11:00', '14:00'],
  ['2027-06-30', '11:00', '14:00'],
] as const) {
  it('keeps the Victorian benefit at three hours despite the AEST listing on ' + date, () => {
    const s = { ...battery, zone: 'Australia/Melbourne' as const }
    const day = timerDay(seasonalTimer(), s, date)
    assert.equal(day.status, 'indicative')
    assert.deepEqual(day.listedLocal, { from, until })
    assert.equal(day.charging.from, '11:00')
    assert.equal(day.charging.until, '14:00')
    assert.equal(day.charging.dailyKWh, 24)
    assert.equal(day.charging.houseKWh, '9')
    assert.equal(day.charging.conditional?.firstChargeKWh, '9')
    assert.equal(day.noonTimer.conditional?.firstChargeKWh, '6')
  })
}

it('preserves a verified larger daily allowance without extending either determination', () => {
  const vic = { ...seasonalTimer(), effectiveFrom: '2026-06-01T00:00:00Z' }
  const sa = {
    ...fixed,
    distributor: 'SA Power Networks',
    basis: 'solar-sharer' as const,
    offerType: 'STANDING' as const,
    effectiveFrom: vic.effectiveFrom,
  }
  for (const [r, zone, first, before] of [
    [vic, 'Australia/Melbourne', '2026-10-01', '2026-09-30'],
    [sa, 'Australia/Adelaide', '2026-07-01', '2026-06-30'],
  ] as const) {
    const s = { ...battery, heatingKW: 6, importLimitKW: 10, zone }
    for (const date of [first, '2027-06-30']) {
      // 18 kWh house load leaves 6 of 24 or 12 of 30. Connection room is 12.
      for (const [retailerDailyKWh, charge] of [
        [null, '6'],
        [20, '6'],
        [30, '12'],
      ] as const) {
        const day = timerDay({ ...r, retailerDailyKWh }, s, date)
        assert.equal(day.status, 'indicative')
        assert.equal(day.charging.conditional?.firstChargeKWh, charge)
        assert.equal(day.charging.from, r === sa ? '12:00' : '11:00')
      }
    }
    for (const date of [before, '2027-07-01']) {
      assert.deepEqual(timerDay({ ...r, retailerDailyKWh: 30 }, s, date), {
        status: 'held',
        date,
        reason: 'unreviewed-window',
      })
    }
  }
})

it('requires complete days on both clocks even if all the midday hours fit', () => {
  // Sydney local midnight is 13:00 UTC, fixed AEST midnight is 14:00 UTC.
  const r = {
    ...timer(),
    distributor: 'Ausgrid',
    basis: 'solar-sharer' as const,
    offerType: 'STANDING' as const,
    clock: 'AEST' as const,
    effectiveFrom: '2027-01-11T13:00:00Z',
    effectiveTo: '2027-01-12T14:00:00Z',
  }
  assert.equal(timerDay(r, battery, january).status, 'indicative')
  for (const revision of [
    { ...r, effectiveFrom: '2027-01-11T13:00:00.001Z' },
    { ...r, effectiveTo: '2027-01-12T13:59:59.999Z' },
  ])
    assert.deepEqual(timerDay(revision, battery, january), {
      status: 'held',
      date: january,
      reason: 'revision',
    })
})

it('withholds the local entitlement when the seasonal listing is reduced to one start', () => {
  const s = { ...battery, zone: 'Australia/Melbourne' as const }
  const r = { ...seasonalTimer(), from: '11:00' as const }
  assert.deepEqual(timerDay(r, s, january), {
    status: 'held',
    date: january,
    reason: 'unreviewed-window',
  })
})
