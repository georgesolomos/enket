import assert from 'node:assert/strict'
import { it } from 'node:test'
import {
  at,
  recurring,
  seasonalTimer,
  settings,
  strategy,
  timer,
} from '../../test/fixtures/national.ts'
import { recurringCosts } from './recurring.ts'
import { recurringTimeline, timerPeriod, strategyPeriod } from './timeline.ts'
import { timerDay } from './timer.ts'
import { evaluateStrategy } from './strategy.ts'

const date = '2026-12-29'
const battery = settings({ solar: false })
it('splits the shoulder from the house-first allowance and preserves the unpriced tail', () => {
  const r = recurring()
  r.imports!.window = { from: '12:00', until: '15:00', dailyKWh: 12, excessAUDPerKWh: null }
  const costs = recurringCosts(r, battery, date, Date.parse(at))
  const [summer, winter] = recurringTimeline(r, costs, battery, date)
  assert.deepEqual(winter!.gaps, ['unknown-excess'])
  const bands = winter!.bands
  const shoulder = bands.find((b) => b.action === 'shoulder')!
  assert.deepEqual(
    [shoulder.from, shoulder.until, shoulder.kWh, shoulder.priceAUDPerKWh],
    ['11:00', '12:00', '4.7', '0.20'],
  )
  const window = bands.find((b) => b.action === 'allowance')!
  assert.deepEqual(
    [window.kWh, window.excessKWh, window.tier],
    ['12', '2.1', { firstKWh: 12, excessAUDPerKWh: null, shared: true }],
  )
  assert.equal(bands.find((b) => b.action === 'free-refill')!.kWh, '0')
  assert.equal(summer!.bands.find((b) => b.action === 'free-refill')!.kWh, '9')
  assert.equal(bands.find((b) => b.action === 'paid-refill')!.from, '04:00')
})
it('keeps a dated sale distinct from expired or unconfirmed export prices', () => {
  const r = recurring()
  r.sale = { from: '18:00', until: '21:00', firstKWh: 2, first: '0.30', tail: '0.10' }
  const s = settings({ solarYieldKWhPerKW: 6 })
  const bands = () =>
    recurringTimeline(r, recurringCosts(r, s, date, Date.parse(at)), s, date)[0]!.bands
  const sell = bands().find((b) => b.action === 'stored-sale')!
  assert.deepEqual(
    [sell.from, sell.until, sell.kWh, sell.priceAUDPerKWh],
    ['18:00', '21:00', '7.68', '0.30'],
  )
  assert.deepEqual(sell.tier, { firstKWh: 2, excessAUDPerKWh: '0.10', shared: false })
  r.creditDates = null
  for (const b of bands().filter((b) => b.track === 'sell')) {
    assert.equal(b.priceAUDPerKWh, null)
    assert.equal(b.tier?.excessAUDPerKWh ?? null, null)
  }
})
it('never prices disputed room and shows no successor at a cutoff', () => {
  const r = timer()
  r.basis = 'disputed'
  r.retailerDailyKWh = null
  const period = timerPeriod('current', r, timerDay(r, battery, date), battery)
  assert.ok(period.gaps.includes('conflicting-price'))
  assert.ok(period.bands.length)
  assert.ok(period.bands.every((b) => b.priceAUDPerKWh === null && b.kWh === null))
  const vic = seasonalTimer()
  const s = { ...battery, zone: 'Australia/Melbourne' as const }
  const read = (date: string) => timerPeriod('current', vic, timerDay(vic, s, date), s)
  assert.equal(read('2027-04-30').bands[0]!.from, '11:00')
  assert.equal(read('2027-04-30').bands[0]!.tier?.firstKWh, 24)
  assert.deepEqual(read('2027-07-01').bands, [])
})
it('preserves an overnight wrap and hypothetical refill without inventing missing prices', () => {
  const { day } = evaluateStrategy(battery, null)
  const period = strategyPeriod(strategy(), day)
  const night = period.bands.find((b) => b.action === 'overnight')!
  assert.deepEqual([night.from, night.until, night.priceAUDPerKWh], ['21:00', '09:00', null])
  assert.equal(period.bands.find((b) => b.track === 'charge')?.basis, 'alternative')
  assert.ok(period.gaps.includes('missing-import-unit'))
})

it('retains reviewed hours when generation is unknown but offers no timer quantity', () => {
  const s = settings()
  const r = timer()
  const period = timerPeriod('current', r, timerDay(r, s, date), s)
  assert.deepEqual(period.gaps, ['missing-solar-yield'])
  assert.deepEqual(
    period.bands.map((b) => [b.action, b.from, b.until, b.kWh]),
    [['allowance', '11:00', '14:00', null]],
  )
})

it('keeps scheduled prices inspectable when yield prevents a quantity', () => {
  const r = recurring()
  r.imports = null
  r.directAUDPerKWh = null
  r.schedule = {
    clock: 'LOCAL',
    buy: {
      default: null,
      periods: [{ from: '10:15', until: '12:30', price: '0.10', days: 'daily' }],
    },
    sell: { default: '0', periods: [] },
  }
  const s = settings()
  const costs = recurringCosts(r, s, date, Date.parse(at))
  const example = recurringTimeline(r, costs, s, date)[0]!
  assert.deepEqual(example.gaps, ['missing-solar-yield'])
  assert.deepEqual(
    example.bands.filter((x) => x.track === 'buy').map((x) => x.priceAUDPerKWh),
    [null, '0.10', null],
  )
  assert.ok(example.bands.every((x) => x.kWh === null))
})

it('shows the local overnight split or included tier on the same four kWh', () => {
  const r = strategy()
  const daily = {
    dailyAUD: '1',
    middayAUDPerKWh: '0.3',
    eveningAUDPerKWh: '0.3',
    nightAUDPerKWh: '0.3',
  }
  function bands(option: NonNullable<typeof r.rates>['nightOption']) {
    r.rates = { ...daily, nightOption: option }
    const { day } = evaluateStrategy(settings(), r.rates)
    return strategyPeriod(r, day).bands.filter((b) => b.action === 'overnight')
  }
  assert.deepEqual(
    bands({ kind: '23–06', price: '0.19' }).map((b) => [b.from, b.until, b.priceAUDPerKWh]),
    [
      ['21:00', '23:00', '0.3'],
      ['23:00', '06:00', '0.19'],
      ['06:00', '09:00', '0.3'],
    ],
  )
  const [included] = bands({ kind: 'included', dailyFeeAUD: '0.9', firstKWh: 4 })
  assert.equal(included?.priceAUDPerKWh, '0')
  assert.deepEqual(included?.tier, { firstKWh: 4, excessAUDPerKWh: '0.3', shared: false })
})
