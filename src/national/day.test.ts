import { it } from 'node:test'
import assert from 'node:assert/strict'
import { settings } from '../../test/fixtures/national.ts'
import { balance, kWh, rate } from './day.ts'
it('balances clipped production, self-use, spare energy and direct exports at a full reserve', () => {
  // 60 kWh before clipping. 4 × 9 + 4 × 6, clipped at 5 kW.
  const d = balance(
    settings({ solarYieldKWhPerKW: 6, exportLimitKW: 2, inverterKW: 5, reserveKWh: 32 }),
    0,
  )!
  assert.equal(d.sun.clipped, 20n * kWh)
  assert.equal(d.solarCharge, 0n)
  assert.equal(d.available, 0n)
  assert.equal(d.direct, 16n * kWh)
  assert.equal(d.curtailed, 20n * kWh)
  assert.equal(d.direct + d.curtailed + d.sun.clipped + 4n * kWh, d.sun.production)
})
it('takes solar from otherwise curtailed hours first and leaves no negative import room', () => {
  const d = balance(settings({ solarYieldKWhPerKW: 6, exportLimitKW: 1 }), 0)!
  assert.equal(d.direct, 8n * kWh)
  assert.equal(d.available, 3n * kWh)
  assert.equal(balance(settings({ solar: false, importLimitKW: 0 }), 6)?.sun.hours[11]?.room, 0n)
})

it('conserves both shoulder bands when April removes afternoon generation', () => {
  const s = settings({ solarYieldKWhPerKW: 1 })
  const march = balance(s, 2, 3)!
  const april = balance(s, 3, 3)!
  for (const day of [march, april]) {
    assert.equal(day.sun.hours[9]?.pv, kWh)
    assert.equal(day.sun.surplus + day.sun.hours[11]!.pv * 4n, 10n * kWh)
  }
  assert.equal(march.sun.hours[15]?.pv, kWh)
  assert.equal(april.sun.hours[15]?.pv, 0n)
  assert.equal(march.solarCharge, 4n * kWh)
  assert.equal(april.solarCharge, 2n * kWh)
})

it('spreads summer midday demand over four hours and preserves the winter load', () => {
  const home = settings({ solar: false, summerMiddayKWh: 6.25, overnightKWh: 0 })
  const march = balance(home, 2)!
  assert.equal(march.sun.hours[11]!.load, (625n * kWh) / 400n)
  assert.equal(march.midday, (625n * kWh) / 100n)
  assert.equal(march.night, 0n)
  assert.equal(balance(home, 3)!.midday, (188n * kWh) / 10n)
})

it('keeps energy for an edited overnight load before offering spare solar', () => {
  const home = settings({ solarYieldKWhPerKW: 6, overnightKWh: 7 })
  const d = balance(home, 0)!
  assert.equal(d.night, 7n * kWh)
  // 28.8 kWh above reserve delivers 27.36 kWh, less 8 evening and 7 overnight.
  assert.equal(d.available, (1236n * kWh) / 100n)
})

it('scales every part of the fallback day together, including overnight', () => {
  const home = settings({ solar: false, summerDailyKWh: 24, winterDailyKWh: 0 })
  const summer = balance(home, 0)!
  assert.deepEqual(
    [summer.midday, summer.evening, summer.night].map((v) => v / kWh),
    [6n, 12n, 6n],
  )
  const winter = balance(home, 5)!
  assert.equal(winter.midday + winter.evening + winter.night, 0n)
})

it('preserves zero and distinct 18-place rates across repeated prices and cache turnover', () => {
  for (let round = 0; round < 2; round++) {
    assert.equal(rate('0.00'), 0n)
    assert.equal(rate('0.020000000000000001'), 20_000_000_000_000_001n)
    assert.equal(rate('0.02'), 20_000_000_000_000_000n)
    assert.equal(rate('0.020000000000000001'), 20_000_000_000_000_001n)
    for (let i = 0; i < 600; i++) assert.equal(rate(String(i)), BigInt(i) * 10n ** 18n)
  }
})
