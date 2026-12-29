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
