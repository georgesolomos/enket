import { scale } from '../billing/money.ts'
import { it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { sunlight } from './sunlight.ts'
import { balance, kWh, quantity } from './day.ts'
import { dispatch } from './dispatch.ts'
import { pricesFor } from './purchases.ts'
import { projection } from './regions.ts'
import { assumptions, request } from './request.ts'
import { at, recurring } from '../../test/fixtures/national.ts'
import type { Schedule } from './schedule.ts'

const site = {
  postcode: '5000',
  zone: 'Australia/Adelaide',
  solarCity: 'Adelaide',
  solarYield: sunlight.Adelaide.daily,
} as const
function example(battery: boolean, override?: number) {
  const q = request.parse({
    at,
    home: { postcode: site.postcode, solar: true, battery, solarYieldKWhPerKW: override },
  })
  return assumptions(q, site)
}
it('keeps 96 local shapes normalised against the eight original monthly yield series', () => {
  const [cities, ...months] = readFileSync('design/solar-kwh-per-kw-day.csv', 'utf8')
    .trim()
    .split(/\r?\n/)
    .map((line) => line.split(','))
  assert.deepEqual(Object.keys(sunlight), cities!.slice(1))
  for (const [i, city] of Object.values(sunlight).entries()) {
    assert.deepEqual(
      city.daily,
      months.map((row) => Number(row[i + 1])),
    )
    assert.equal(city.hours.length, 12)
    for (const hours of city.hours) {
      assert.equal(hours.length, 24)
      assert.equal(
        hours.reduce((sum, n) => sum + n, 0),
        10000,
      )
      assert.ok(hours.every((n) => Number.isInteger(n) && n >= 0))
      assert.deepEqual(hours.slice(0, 4), [0, 0, 0, 0])
    }
    assert.ok(city.hours[0]![18]! > 0)
    assert.ok(city.hours[5]![16]! > 0)
  }
  assert.notDeepEqual(sunlight.Sydney.hours, sunlight.Canberra.hours)
  assert.throws(() => projection.shape.sites.parse([{ ...site, zone: 'Australia/Perth' }]))
  assert.throws(() => projection.shape.sites.parse([{ ...site, solarCity: 'Unknown' }]))
})
it('serves evening demand from local sunlight before estimating a refill and scales an edited yield', () => {
  const jan = balance(example(false), 0)!
  assert.equal(quantity(jan.sun.production), '63.1')
  assert.equal(quantity(jan.sun.hours[18]!.pv), '2.56186')
  assert.equal(quantity(jan.peakTarget), '0.9273')
  assert.equal(quantity(jan.sun.late), '6.39284')
  const june = balance(example(false), 5)!
  assert.equal(quantity(june.sun.hours[16]!.pv), '0.54405')
  assert.equal(quantity(june.peakTarget), '7.3955')
  assert.equal(quantity(balance(example(true, 1), 0)!.sun.hours[18]!.pv), '0.406')
  assert.equal(balance(example(true, 0), 0)!.sun.production, 0n)
})
const plan: Schedule = {
  clock: 'LOCAL',
  buy: { default: '0.3', periods: [] },
  sell: { default: '0.04', periods: [] },
}
const terms = recurring()
const date = '2027-01-01'
it('prices a split evening export only on the exported fraction and holds unsampled hours', () => {
  const s = example(false)
  const timed: Schedule = {
    ...plan,
    sell: {
      ...plan.sell,
      periods: [{ from: '18:30', until: '19:00', price: '0.25', days: 'daily' }],
    },
  }
  const first = (schedule: Schedule) => dispatch(s, schedule, date, terms, 'repeating')[0]!
  const a = first(plan),
    b = first(timed)
  assert.deepEqual(a.buys, b.buys)
  assert.equal(a.exports.direct, b.exports.direct)
  const half = b.activity.rows.find((x) => x.from === 1110)!
  assert.equal(quantity(half.direct), '0.28093')
  assert.equal(b.exports.credit! - a.exports.credit!, (half.direct * 21n * scale) / 10n)
  assert.equal(first(pricesFor(terms)).exports.credit, null)
})
it('shares the inverter and export limit during a stored sale without spending future generation', () => {
  const s = { ...example(true), inverterKW: 5, exportLimitKW: 2 }
  const schedule: Schedule = {
    ...plan,
    stored: {
      default: null,
      periods: [{ from: '16:00', until: '21:00', price: '0.30', days: 'daily' }],
    },
  }
  const days = dispatch(s, schedule, date, terms, 'repeating')
  assert.ok(days.some((d) => d.exports.sold))
  for (const { activity, day } of days) {
    let generation = day.sun.clipped
    for (const x of activity.rows) {
      const minutes = BigInt(x.until - x.from)
      const used = x.load - x.house - x.served
      assert.equal(x.pv, used + x.direct + x.curtailed + x.solar)
      assert.ok(x.pv + x.served + x.sold + x.charge <= (5n * kWh * minutes) / 60n)
      assert.ok(x.direct + x.sold <= (2n * kWh * minutes) / 60n)
      if (x.from >= 960) assert.equal(x.solar, 0n)
      generation += x.pv
    }
    assert.equal(generation, day.sun.production)
  }
})
