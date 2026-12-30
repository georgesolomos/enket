import assert from 'node:assert/strict'
import { it } from 'node:test'
import { dailySolar, dailyUse, defaultUsage, withUsage } from '../../site/ui/usage.ts'
import { request } from '../../src/national/request.ts'

it('adds the three household loads once in each season, independently of generation', () => {
  assert.deepEqual(dailyUse(defaultUsage), { summer: 16, winter: 30.8 })
  const change = {
    ...defaultUsage,
    summerMiddayKWh: 0,
    eveningKWh: 7.2,
    overnightKWh: 0,
    winterSolarPercent: 0,
  }
  assert.deepEqual(dailyUse(change), { summer: 7.2, winter: 26 })
})
it('maps four-hour winter totals to average power across all four homes', () => {
  for (const solar of [true, false])
    for (const battery of [true, false]) {
      const home = { postcode: '5000', solar, battery }
      const usage = {
        ...defaultUsage,
        winterMiddayKWh: 14.8,
        summerMiddayKWh: 6.2,
        overnightKWh: 0,
        summerSolarPercent: 80,
        winterSolarPercent: 0,
      }
      const parsed = request.parse({
        at: '2026-12-29T04:00:00Z',
        home: withUsage(home, usage),
      }).home
      assert.equal(parsed.heatingKW, 3.7)
      assert.equal(parsed.summerMiddayKWh, 6.2)
      assert.equal(parsed.overnightKWh, 0)
      assert.equal(parsed.summerSolarPercent, solar ? 80 : 100)
      assert.equal(parsed.winterSolarPercent, solar ? 0 : 100)
    }
})
it('shows average pre-inverter kWh per day and keeps missing output distinct from zero', () => {
  const profile = { solarKW: 10, monthly: [6, 6, 6, 1.7, 1.7, 1.7, 1.7, 1.7, 1.7, 6, 6, 6] }
  const usage = { ...defaultUsage, summerSolarPercent: 50, winterSolarPercent: 0 }
  assert.deepEqual(dailySolar(profile, usage), { summer: 30, winter: 0 })
  assert.equal(dailySolar({ ...profile, monthly: null }, usage), null)
  // Production only in February and April, weighted over 182 and 183 days.
  const uneven = { ...profile, monthly: [0, 5, 0, 5, 0, 0, 0, 0, 0, 0, 0, 0] }
  assert.deepEqual(dailySolar(uneven, defaultUsage), { summer: 7.7, winter: 8.2 })
})
