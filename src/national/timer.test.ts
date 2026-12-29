import { it } from 'node:test'
import assert from 'node:assert/strict'
import { timer, settings } from '../../test/fixtures/national.ts'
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
it('compares the local Victorian benefit while showing fixed-clock listing hours separately', () => {
  const r = {
    ...timer(),
    distributor: 'Jemena',
    offerType: 'STANDING' as const,
    basis: 'midday-power-saver' as const,
    clock: 'AEST' as const,
    unit: 'missing' as const,
  }
  const s = { ...settings({ solar: false }), zone: 'Australia/Melbourne' as const }
  const jan = timerDay(r, s, '2027-01-12')
  assert.equal(jan.status, 'indicative')
  assert.equal(jan.charging.from, '11:00')
  assert.equal(jan.listedLocal.from, '12:00')
  assert.equal(timerDay(r, s, '2027-07-01').status, 'held')
})

const january = '2027-01-12'
const june = '2027-06-12'
const fixed = { ...timer(), clock: 'AEST', from: '12:00', until: '15:00' } as const
const battery = settings({ solar: false, heatingKW: 3 })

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
  const s = settings({ solarKW: 0.1, heatingKW: 3, solarYieldKWhPerKW: 1 })
  const sun = timerDay(r, s, january)
  assert.equal(sun.status, 'indicative')
  // No morning demand. Even 10 W is surplus. From 11, 15 W offsets heating.
  assert.equal(sun.charging.houseKWh, '8.955')
  assert.equal(sun.charging.usefulInputKWh, '9.045')
  assert.equal(sun.noonTimer.usefulInputKWh, '6.03')
  for (const dark of [battery, settings({ heatingKW: 3, solarYieldKWhPerKW: 0 })]) {
    const day = timerDay(r, dark, january)
    assert.equal(day.status, 'indicative')
    assert.equal(day.charging.usefulInputKWh, '13.296398891967')
    assert.equal(day.noonTimer.usefulInputKWh, '6')
  }
})

it('restores the hour after generation ends even while Sydney still observes daylight saving', () => {
  const s = settings({ solarKW: 0.1, solarYieldKWhPerKW: 1 })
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
    assert.deepEqual(timerDay(r, s, june), { status: 'held', date: june, reason })
  })
}
