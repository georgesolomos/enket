import assert from 'node:assert/strict'
import { it } from 'node:test'
import { schedule, resolveDays, type Schedule, type Period } from './schedule.ts'
import { rate } from './day.ts'

const peak: Period = { from: '16:00', until: '20:00', days: 'daily', price: '0.60' }
function plan(...periods: Period[]): Schedule {
  return { clock: 'LOCAL', buy: { default: '0.30', periods }, sell: { default: null, periods: [] } }
}
const day = (s: Schedule, date = '2027-01-01') =>
  resolveDays(s, date, 1, 'Australia/Sydney')[0]!.intervals
it('moves only A’s price, keeping 2 kW at 16–20 on both sides of the reversal', () => {
  function cost(p: Period) {
    let sum = 0n
    for (const { from, until, buy } of day(plan(p))) {
      const minutes = Math.max(0, Math.min(1200, until) - Math.max(960, from))
      sum += BigInt(2 * minutes) * rate(buy.price!)
    }
    return sum / 60n
  }
  assert.equal(cost(peak), rate('4.80'))
  assert.equal(cost({ ...peak, price: '0.40' }), rate('3.20'))
  assert.equal(cost({ ...peak, from: '19:00', until: '23:00' }), rate('3.00'))
})
it('keeps Friday’s season, tier and reset across midnight, rejecting a Saturday conflict', () => {
  const night: Period = {
    from: '22:00',
    until: '06:00',
    days: 'weekdays',
    price: '0',
    season: { from: '12-01', through: '01-01' },
    allowance: { firstKWh: 24, excess: null },
  }
  const weekend: Period = { ...peak, from: '05:00', days: 'weekends' }
  assert.equal(schedule.safeParse(plan(night, weekend)).success, false)
  const touch = { ...weekend, from: '06:00' }
  const a = day(schedule.parse(plan(night, touch)), '2027-01-02')
  assert.deepEqual(a, day(schedule.parse(plan(touch, night)), '2027-01-02'))
  assert.equal(a[0]!.buy.reset, '2027-01-01')
  assert.deepEqual(a[0]!.buy.source, night)
  assert.equal(a[1]!.buy.price, '0.60')
  assert.equal(a[2]!.buy.price, '0.30')
  assert.equal(a[0]!.sell.reason, 'missing-price')
  assert.equal(day(plan(night), '2027-01-06')[0]!.buy.price, '0.30')
})
it('rejects invalid, ambiguous and unqualified free periods', () => {
  for (const p of [
    { from: '20:00' },
    { until: '24:01' },
    { from: '2:00' },
    { from: '12:60' },
    { price: '0' },
    { season: { from: '02-30', through: '12-31' } },
  ])
    assert.throws(() => schedule.parse(plan({ ...peak, ...p })))
  assert.throws(() => schedule.parse(plan(peak, peak)))
  assert.doesNotThrow(() => schedule.parse(plan({ ...peak, price: '0', allowance: 'uncapped' })))
})
it('splits both directions at actual minutes, including repeated, skipped and fixed clocks', () => {
  const s = plan({ ...peak, from: '02:00', until: '03:00' })
  const minutes = (date: string) =>
    day(s, date)
      .filter((x) => x.buy.source)
      .reduce((n, x) => n + x.until - x.from, 0)
  assert.equal(minutes('2027-04-04'), 120)
  assert.equal(minutes('2027-10-03'), 0)
  s.clock = 'AEST'
  s.sell.periods.push({ ...peak, from: '02:15', until: '02:45', price: '0' })
  const middle = day(s).find((x) => x.sell.source)!
  assert.deepEqual(
    [middle.from, middle.until, middle.sell.price, middle.buy.price],
    [195, 225, '0', '0.60'],
  )
})
it('keeps concurrent weekday and weekend prices distinct and counts leap carries', () => {
  const p = { ...peak, days: 'weekdays' as const }
  const q = { ...peak, days: 'weekends' as const, price: '0.10' }
  const parsed = schedule.parse(plan(p, q))
  assert.equal(day(parsed)[1]!.buy.price, '0.60')
  assert.equal(day(parsed, '2027-01-02')[1]!.buy.price, '0.10')
  const season = { from: '03-01', through: '03-01' }
  for (const last of ['02-28', '02-29']) {
    const carry = { ...peak, season: { from: last, through: last }, until: '05:00' }
    assert.throws(() => schedule.parse(plan(carry, { ...peak, season, from: '04:59' })))
  }
})

it('requires matching daily meter terms before sharing a tier', () => {
  const band = { ...peak, allowance: { firstKWh: 5, excess: '0.05' } }
  const s = {
    ...plan(),
    sell: { default: '0', periods: [band] },
    stored: { default: null, periods: [band] },
    sharedExportTier: true,
  }
  assert.ok(schedule.safeParse(s).success)
  for (const patch of [
    { stored: undefined },
    { clock: 'AEST' },
    { sell: { default: '0.05', periods: [band] } },
    { stored: { default: null, periods: [{ ...band, price: '0.59' }] } },
  ])
    assert.equal(schedule.safeParse({ ...s, ...patch }).success, false)
})
it('retains a small positive outside credit when even the lower shared price pays for losses', () => {
  const band = { ...peak, allowance: { firstKWh: 10, excess: '0.03' } }
  const read = (price: string) =>
    schedule.safeParse({
      ...plan(),
      sell: { default: price, periods: [band] },
      stored: { default: null, periods: [band] },
      sharedExportTier: true,
    }).success
  assert.equal(read('0.000001'), true)
  assert.equal(read('0.027075'), false)
})

it('keeps direct-only shoulders out of the shared battery window after decoding', () => {
  const tier = {
    ...peak,
    from: '18:00',
    until: '21:00',
    price: '0.10',
    allowance: { firstKWh: 15, excess: '0.01' },
  }
  const shoulder = { ...peak, until: '18:00', price: '0.01' }
  const s: Schedule = {
    ...plan(),
    sell: {
      default: '0',
      periods: [shoulder, tier, { ...shoulder, from: '21:00', until: '23:00' }],
    },
    stored: { default: null, periods: [tier] },
    sharedExportTier: 'direct-first',
  }
  const periods = day(schedule.parse(JSON.parse(JSON.stringify(s))))
  assert.deepEqual(
    periods.map((x) => [x.sell.price, x.stored.price]),
    [
      ['0', null],
      ['0.01', null],
      ['0.10', '0.10'],
      ['0.01', null],
      ['0', null],
    ],
  )
  assert.equal(periods[2]!.sell.source, periods[2]!.stored.source)
  s.sell.periods[0]!.allowance = tier.allowance
  assert.equal(schedule.safeParse(s).success, false)
})
