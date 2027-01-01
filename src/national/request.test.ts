import { balance, kWh } from './day.ts'
import { it } from 'node:test'
import assert from 'node:assert/strict'
import { assumptions, request } from './request.ts'
import { sunlight } from './sunlight.ts'
import { projection } from './regions.ts'
const home = { postcode: '7000', solar: true, battery: true }
const at = '2026-12-29T04:00:00Z'
it('never borrows another city’s yields or accepts product switches', () => {
  const settings = assumptions(request.parse({ at, home }), {
    postcode: '7000',
    solarYield: null,
    zone: 'Australia/Hobart',
  })
  assert.equal(settings.solarYield, null)
  assert.equal(settings.solarKW, 10)
  assert.equal(settings.usableKWh, 32)
  assert.equal(settings.vpp, 'ask')
  assert.throws(() => request.parse({ at, home, solarMaxClock: 'AEST' }))
})
it('rejects impossible reserve and preserves an explicit zero', () => {
  assert.throws(() => request.parse({ at, home: { ...home, reserveKWh: 32.01 } }))
  assert.equal(
    assumptions(request.parse({ at, home: { ...home, reserveKWh: 0 } }), undefined).reserveKWh,
    0,
  )
})
it('accepts nonnegative comparisons in dollars and cents with a $50 default', () => {
  assert.equal(request.parse({ at, home }).closeThresholdAUD, 50)
  for (const closeThresholdAUD of [0, 0.01, 49.99, 100.1])
    assert.equal(
      request.parse({ at, home, closeThresholdAUD }).closeThresholdAUD,
      closeThresholdAUD,
    )
  for (const closeThresholdAUD of [-0.01, 10.001, 50.00000000000001, Infinity, NaN, '50', null])
    assert.throws(() => request.parse({ at, home, closeThresholdAUD }))
})
it('protects 10% of usable capacity, including batteries smaller than 2 kWh', () => {
  for (const [usableKWh, expected] of [
    [32, 3.2],
    [13.5, 1.35],
    [2.01, 0.201],
    [0.01, 0.001],
  ] as const)
    assert.equal(
      assumptions(request.parse({ at, home: { ...home, usableKWh } }), undefined).reserveKWh,
      expected,
    )
})
it('preserves optional, zero and explicit whole-home import limits through JSON', () => {
  for (const importLimitKW of [undefined, 0, 6, 12.5]) {
    const original = request.parse({ at, home: { ...home, importLimitKW } })
    const restored = request.parse(JSON.parse(JSON.stringify(original)))
    assert.equal(restored.home.importLimitKW, importLimitKW)
    assert.equal(assumptions(restored, undefined).importLimitKW, importLimitKW)
  }
})

it('scales each local month within its season without replacing the hourly profile', () => {
  const site = {
    postcode: home.postcode,
    zone: 'Australia/Hobart' as const,
    solarCity: 'Hobart' as const,
    solarYield: [6, 5, 4, 3, 2, 1, 1.01, 2, 3, 4, 5, 6],
  }
  const query = request.parse({
    at,
    home: { ...home, summerSolarPercent: 125, winterSolarPercent: 50 },
  })
  const adjusted = assumptions(query, site)
  assert.deepEqual(adjusted.solarYield, [7.5, 6.25, 5, 1.5, 1, 0.5, 0.51, 1, 1.5, 5, 6.25, 7.5])
  assert.equal(adjusted.solarCity, 'Hobart')
  assert.deepEqual(assumptions(request.parse({ at, home }), site).solarYield, site.solarYield)
  assert.equal(assumptions(query, undefined).solarYield, null)
  const manual = { ...query, home: { ...query.home, solarYieldKWhPerKW: 4, winterSolarPercent: 0 } }
  assert.deepEqual(assumptions(manual, undefined).solarYield, [5, 5, 5, 0, 0, 0, 0, 0, 0, 5, 5, 5])
  assert.deepEqual(
    assumptions({ ...manual, home: { ...manual.home, solar: false } }, site).solarYield,
    Array(12).fill(0),
  )
})
it('accepts zero use or generation but rejects invalid magnitudes and precision', () => {
  for (const field of [
    'overnightKWh',
    'summerMiddayKWh',
    'summerSolarPercent',
    'winterSolarPercent',
  ]) {
    const parse = (value: number) => request.parse({ at, home: { ...home, [field]: value } })
    assert.doesNotThrow(() => parse(0))
    assert.throws(() => parse(-1))
    assert.throws(() => parse(0.001))
    const limit = field.endsWith('Percent') ? 150 : 100
    assert.doesNotThrow(() => parse(limit))
    assert.throws(() => parse(limit + 1))
  }
})

it('uses the reviewed whole-day example with or without panels and keeps each explicit edit', () => {
  // Independent 2027 RBS results in kWh over 11–15, 16–20, and 00–04. The winter request uses average kW.
  for (const [usageRegion, postcode, solarCity, summer, winter, evening, night] of [
    ['ACT', '2600', 'Canberra', 2.4, 2.8, 3.8, 1.6],
    ['NSW', '2040', 'Sydney', 2.8, 2.8, 3.2, 1.8],
    ['QLD', '4000', 'Brisbane', 3.6, 3.2, 3.4, 1.4],
    ['SA', '5000', 'Adelaide', 2.6, 2.2, 3.2, 2],
    ['TAS', '7000', 'Hobart', 3, 3.6, 3.8, 2.2],
    ['VIC', '3105', 'Melbourne', 2.4, 2, 2.6, 1.2],
  ] as const) {
    const { zone, daily } = sunlight[solarCity]
    const site = projection.shape.sites.element.parse({
      postcode,
      zone,
      solarCity,
      solarYield: daily,
      usageRegion,
    })
    for (const solar of [true, false]) {
      const start = { ...home, postcode, solar }
      const settings = assumptions(request.parse({ at, home: start }), site)
      assert.equal(settings.summerMiddayKWh, summer)
      assert.equal(settings.heatingKW * 4, winter)
      assert.equal(settings.usageRegion, usageRegion)
      assert.equal(settings.eveningKWh, evening)
      assert.equal(settings.overnightKWh, night)

      const edit = assumptions(
        request.parse({ at, home: { ...start, heatingKW: 0, eveningKWh: 0, overnightKWh: 0 } }),
        site,
      )
      assert.equal(edit.heatingKW, 0)
      assert.equal(edit.eveningKWh, 0)
      assert.equal(edit.overnightKWh, 0)
      assert.equal(edit.summerMiddayKWh, summer)

      const other = assumptions(request.parse({ at, home: { ...start, summerMiddayKWh: 0 } }), site)
      assert.equal(other.summerMiddayKWh, 0)
      assert.equal(other.heatingKW * 4, winter)
    }
  }
})

it('applies the edited daily average to the whole season and restores the exact local example', () => {
  const site = projection.shape.sites.element.parse({
    postcode: '3056',
    solarCity: 'Melbourne',
    usageRegion: 'VIC',
    zone: 'Australia/Melbourne',
    solarYield: sunlight.Melbourne.daily,
  })
  const read = (edits: Record<string, number>) =>
    assumptions(request.parse({ at, home: { ...home, postcode: site.postcode, ...edits } }), site)
  const defaults = read({})
  const reset = read({
    summerDailyKWh: 11.3,
    winterDailyKWh: 11.1,
    summerSolarKWh: 49.7,
    winterSolarKWh: 22.3,
  })
  for (let month = 0; month < 12; month++)
    assert.deepEqual(balance(defaults, month), balance(reset, month))
  const edit = read({ winterDailyKWh: 25, summerSolarKWh: 0 })
  assert.equal(balance(edit, 0)!.sun.production, 0n)
  const june = balance(edit, 5)!
  assert.equal(june.sun.production, balance(defaults, 5)!.sun.production)
  // The VIC Apr–Sep average includes 61 autumn, 92 winter, and 30 spring days.
  const wh = 61 * 10081 + 92 * 11919 + 30 * 10923
  for (const hour of [1, 7, 12, 18, 22]) {
    const load = balance(defaults, 5)!.sun.hours[hour]!.load
    const targetWh = Math.round((Number((load * 1000n) / kWh) * 25000 * 183) / wh)
    assert.equal(june.sun.hours[hour]!.load, (BigInt(targetWh) * kWh) / 1000n)
  }
  const zero = read({ summerDailyKWh: 0 })
  assert.ok(balance(zero, 0)!.sun.hours.every((x) => x.load === 0n))
  assert.deepEqual(balance(zero, 5), balance(defaults, 5))
  assert.throws(() => read({ winterSolarKWh: 20, winterSolarPercent: 50 }))
  assert.throws(() => read({ summerDailyKWh: 100.1 }))
  assert.throws(() => read({ winterSolarKWh: 20.01 }))
})
