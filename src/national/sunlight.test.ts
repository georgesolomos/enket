import { scale } from '../billing/money.ts'
import { it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { sunlight } from './sunlight.ts'
import { balance, capacity, output, kWh, quantity } from './day.ts'
import { recurringCosts } from './recurring.ts'
import { recurringTimeline } from './timeline.ts'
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
      const evening = hours.slice(16, 20)
      assert.deepEqual(
        evening,
        evening.toSorted((a, b) => b - a),
      )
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
  assert.equal(
    quantity(jan.direct - jan.sun.hours.slice(0, 16).reduce((n, h) => n + h.direct, 0n)),
    '6.39284',
  )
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
    let inventory = 0n
    for (const x of activity.rows) {
      const minutes = BigInt(x.until - x.from)
      const used = x.load - x.house - x.served
      assert.equal(x.pv, used + x.direct + x.curtailed + x.solar)
      assert.ok(x.pv + x.served + x.sold + x.charge <= (5n * kWh * minutes) / 60n)
      assert.ok(x.direct + x.sold <= (2n * kWh * minutes) / 60n)
      if (x.solar) assert.equal(x.served + x.sold, 0n)
      if (x.from >= 240) {
        inventory += output(x.solar + x.charge) - x.served - x.sold
        assert.ok(inventory >= 0n && inventory <= output(capacity(s)))
      }
      generation += x.pv
    }
    assert.equal(generation, day.sun.production)
    assert.equal(inventory, activity.closing)
  }
})
it('keeps weak afternoon sunshine for overnight use instead of exporting it or buying a larger refill', () => {
  const s = { ...example(true, 0.5), eveningKWh: 0 }
  const free: Schedule = {
    ...plan,
    buy: {
      ...plan.buy,
      periods: [
        { from: '11:00', until: '15:00', days: 'daily', price: '0', allowance: 'uncapped' },
      ],
    },
  }
  const day = dispatch(s, free, date, terms, 'repeating')[0]!
  const afternoon = day.activity.rows.filter((x) => x.from >= 960)
  const late = afternoon.reduce((n, x) => n + x.solar, 0n)
  // 5 kWh daily, with 21.34% at or after 16:00. No evening load.
  assert.equal(quantity(late), '1.067')
  assert.equal(day.exports.direct, 0n)
  assert.equal(day.activity.closing, 4n * kWh)
  assert.equal(day.buys.night, 0n)
  assert.equal(quantity(day.buys.freeCharge! + day.day.solarCharge), '4.432132963989')
})
it('recharges freed space after evening demand without borrowing from the future', () => {
  const s = { ...example(true), usableKWh: 0.5, reserveKWh: 0.05 }
  const day = dispatch(s, plan, date, terms, 'repeating')[0]!
  // The first 0.45 kWh above reserve delivers 0.4275. At 20:00 another
  // 0.18299 kWh arrives for the night, too late to meet 19:00 demand.
  assert.equal(quantity(day.buys.peak!), '0.4998')
  assert.equal(quantity(day.activity.rows.find((x) => x.from === 1200)!.solar), '0.18299')
  assert.equal(quantity(day.activity.closing), '0.165148475')
})
it('allows a profitable sale only after the cheaper afternoon solar has arrived', () => {
  const s = { ...example(true), eveningKWh: 0, strategy: 'maximise-earnings' as const }
  const sale = (from: string, until: string): Schedule => ({
    ...plan,
    sell: {
      default: '0.4',
      periods: [{ from: '17:00', until: '19:00', price: '0', days: 'daily' }],
    },
    stored: { default: null, periods: [{ from, until, days: 'daily', price: '0.30' }] },
  })
  const first = (from: string, until: string) =>
    dispatch(s, sale(from, until), date, terms, 'repeating')[0]!
  assert.equal(first('16:00', '17:00').exports.sold, 0n)
  // 17–19 produces 6.6886 kWh. Reserve a 4 kWh delivery for the night.
  const later = first('19:00', '20:00')
  assert.equal(quantity(later.exports.sold), '2.0364615')
  assert.ok(later.activity.rows.find((x) => x.from === 1080)!.solar > 0n)
})
it('keeps the overnight share before offering any new surplus for a later sale', () => {
  const s = {
    ...example(true),
    usableKWh: 5.7,
    reserveKWh: 0.57,
    strategy: 'maximise-earnings' as const,
  }
  const schedule: Schedule = {
    ...plan,
    stored: {
      default: null,
      periods: [{ from: '21:00', until: '22:00', days: 'daily', price: '0.30' }],
    },
  }
  const day = dispatch(s, schedule, date, terms, 'repeating')[0]!
  // 5.13 stored delivers 4.8735. Evening and night use 4.9273. Only
  // the remaining part of the 0.165148475 late delivery may be sold.
  assert.equal(day.activity.closing, 4n * kWh)
  assert.equal(quantity(day.exports.sold), '0.111348475')
})

it('shows the late refill on the clock and prices only the residual overnight imports', () => {
  const s = { ...example(true), usableKWh: 0.5, reserveKWh: 0.05 }
  const r = {
    ...terms,
    schedule: plan,
    imports: null,
    directAUDPerKWh: null,
    purchaseGST: 'included' as const,
  }
  const costs = recurringCosts(r, s, date, Date.parse(at))
  const timeline = recurringTimeline(r, costs, s, date)
  const jan = timeline.find((x) => x.date === date)!
  const charge = jan.bands.find((b) => b.action === 'solar-for-house' && b.from === '20:00')
  assert.equal(charge?.kWh, '0.18299')
  const first = costs.summer.samples[0]!
  assert.equal(quantity(first.buys.night!), '3.834851525')
  assert.equal(first.buys.cost, (first.buys.night! + first.buys.peak!) * 3n * scale)
})
