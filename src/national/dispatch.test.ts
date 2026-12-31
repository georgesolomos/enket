import assert from 'node:assert/strict'
import { it } from 'node:test'
import { recurring, settings, at } from '../../test/fixtures/national.ts'
import { dispatch } from './dispatch.ts'
import { recurringCosts } from './recurring.ts'
import { aud, kWh, output, quantity } from './day.ts'
import type { Schedule, Period } from './schedule.ts'

const date = '2027-01-01'
const conditions = {
  ...recurring(),
  purchaseGST: 'included' as const,
  supplyAUD: '0',
  creditDates: 'revision' as const,
}
const home = settings({ solar: false, battery: false })
function plan(...periods: Period[]): Schedule {
  return { clock: 'LOCAL', buy: { default: '0.30', periods }, sell: { default: null, periods: [] } }
}
const peak: Period = { from: '16:00', until: '20:00', price: '0.60', days: 'daily' }
const free: Period = {
  from: '11:00',
  until: '15:00',
  days: 'daily',
  price: '0',
  allowance: { firstKWh: 24, excess: '0.30' },
}
function year(schedule: Schedule, s = home) {
  return recurringCosts({ ...conditions, schedule }, s, date, Date.parse(at))
}
it('counts 261 weekdays and 104 weekend evenings over real local dates', () => {
  const cost = year(plan({ ...peak, days: 'weekdays' }))
  // 365 × 12 kWh, 182 × 4 summer, 183 × 18.8 winter. 261 × 8 kWh extra at 30 cents.
  assert.equal(aud(cost.annual!), '3190.92')
})
it('moves only the price, preserving 8 kWh of evening use', () => {
  const bill = (p: Period) => year(plan(p)).summer.result.purchasesAUD
  // All three have another $2.40 in night and midday use.
  assert.deepEqual(
    [
      bill(peak),
      bill({ ...peak, price: '0.40' }),
      bill({ ...peak, from: '19:00', until: '23:00' }),
    ],
    ['7.2', '5.6', '5.4'],
  )
})
it('takes 4.7 kWh per hour first, then the smaller of room and remaining allowance', () => {
  const s = settings({ solar: false }, { strategy: 'set-and-forget' })
  const read = (p: Period) => year(plan(p), s).winter.result
  assert.equal(read(free).freeChargeKWh, '5.2')
  const later = read({ ...free, from: '12:00' })
  assert.equal(later.freeChargeKWh, '9.9')
  const limited = year(plan({ ...free, from: '12:00' }), { ...s, importLimitKW: 6 })
  assert.equal(limited.winter.result.freeChargeKWh, '3.9')
  assert.equal(later.shoulderKWh, '4.7')
  assert.equal(read({ ...free, allowance: { firstKWh: 20, excess: null } }).freeChargeKWh, '1.2')
  assert.equal(read({ ...free, allowance: null }).netAUD.status, 'held')
})
it('distinguishes two unpriced exported kWh from zero and ten cents', () => {
  const s = settings({ battery: false, solarYieldKWhPerKW: 0.5 })
  const read = (credit: string | null) => {
    const tariff = plan()
    tariff.sell = { default: credit, periods: [{ ...peak, price: '0.25' }] }
    return year(tariff, s).summer.result
  }
  assert.equal(read(null).directSolarKWh, '2')
  assert.deepEqual(
    [read(null).creditAUD, read('0').creditAUD, read('0.05').creditAUD],
    [null, '0', '0.1'],
  )
  assert.equal(year(plan()).summer.result.creditAUD, '0')
})
it('opens and closes with the same inventory and conserves flows through DST and weekday changes', () => {
  const s = settings({ solar: false, importLimitKW: 6 })
  const days = dispatch(s, plan({ ...free, days: 'weekdays' }, peak), date, conditions)
  assert.equal(days.length, 365)
  let inventory = days.at(-1)!.activity.closing
  for (const { activity: a } of days) {
    assert.equal(a.opening, inventory)
    let load = 0n
    for (const row of a.rows) {
      inventory += output(row.charge) - row.served
      assert.ok(inventory >= 0n)
      assert.ok(row.connection !== null && row.house + row.charge <= row.connection)
      load += row.house + row.served
    }
    assert.equal(inventory, a.closing)
    assert.equal(quantity(load), a.month >= 3 && a.month <= 8 ? '30.8' : '16')
  }
})
it('shares the inverter with evening use and sells only spare solar at the actual time', () => {
  const s = settings({ solarYieldKWhPerKW: 6 })
  const tariff = plan()
  tariff.sell.default = '0.04'
  tariff.stored = {
    default: null,
    periods: [
      {
        ...peak,
        from: '19:30',
        until: '20:30',
        price: '0.30',
        allowance: { firstKWh: 2, excess: '0.10' },
      },
    ],
  }
  const a = dispatch(s, tariff, date, conditions)[0]!
  assert.equal(a.exports.sold, (9n * kWh) / 2n)
  assert.equal(a.activity.rows.find((x) => x.sold)!.from, 1170)
  assert.equal(a.exports.direct + a.exports.storedInput + a.day.solarCharge, 56n * kWh)
  assert.equal(
    a.exports.credit,
    a.exports.direct * 400000000000000000n + 8500000000000000000n * kWh,
  )
  assert.equal(year(tariff, { ...s, storedSales: 'decline' }).summer.result.storedSolarKWh, '0')
})

it('keeps the same dispatch when the opposite track splits a capped period', () => {
  const s = settings({ solar: false })
  const tariff = plan(free, peak)
  const before = year(tariff, s)
  tariff.sell.periods = [{ ...peak, from: '11:37', until: '17:23' }]
  const after = year(tariff, s)
  assert.equal(after.annual, before.annual)
  assert.deepEqual(after.winter.result, before.winter.result)
})
it('uses a quarter-hour refill only at its actual power and enforces vetoes', () => {
  const s = settings({ solar: false })
  const tariff = plan({ ...peak, from: '07:15', until: '07:30', price: '0.10' })
  const read = (home: typeof s) => year(tariff, home).summer.result
  assert.equal(read(s).paidChargeKWh, '2.5')
  assert.equal(read({ ...s, importLimitKW: 6 }).paidChargeKWh, '1.5')
  assert.equal(read({ ...s, gridCharging: 'decline' }).paidChargeKWh, '0')
  assert.equal(read({ ...s, reserveKWh: 32 }).paidChargeKWh, '0')
  assert.equal(read({ ...s, importLimitKW: 1 }).netAUD.status, 'held')
})
it('retains a single shared tier across midnight and other price cuts', () => {
  const tariff = plan({
    ...free,
    from: '19:00',
    until: '03:00',
    allowance: { firstKWh: 3, excess: '0.60' },
  })
  tariff.sell.periods = [{ ...peak, from: '01:15', until: '01:40' }]
  const days = dispatch(home, tariff, date, conditions)
  assert.equal(quantity(days[0]!.buys.excess!), '2')
  const second = days[1]!
  assert.equal(quantity(second.buys.excess!), '2')
  assert.equal(quantity(second.buys.freeHouse!), '3')
})
it('separates a general-use midday price from a cheaper eligible refill', () => {
  const early = { ...peak, from: '04:00', until: '06:00', price: '0.20' }
  const midday = { ...peak, from: '11:00', until: '15:00', price: '0.10' }
  const s = settings({ solar: false, importLimitKW: 6 })
  const bill = (houseOnly: boolean) =>
    year(plan(early, { ...midday, ...(houseOnly ? { houseOnly: true as const } : {}) }, peak), s)
      .annual!
  // Summer can refill all 8 / 0.9025 kWh. Winter has 5.2 kWh of input room.
  assert.equal(aud(bill(true) - bill(false)), '256.489639889197')
})
it('keeps elapsed overnight capacity and season boundaries when grouping equal dates', () => {
  const s = settings({ solar: false, inverterKW: 1, eveningKWh: 0 })
  const tariff = plan({ ...free, allowance: 'uncapped' })
  const read = (mode: 'all' | 'repeating') =>
    dispatch(s, tariff, date, conditions, mode).reduce(
      (total, x) => total + x.buys.cost! * x.weight,
      0n,
    )
  assert.equal(read('repeating'), read('all'))
})

it('keeps adjusted imports unpriced even when the solar example needs no summer grid energy', () => {
  const held = recurringCosts(
    { ...conditions, imports: null, importHold: 'adjusted-imports' },
    settings({ solarYieldKWhPerKW: 6 }),
    date,
    Date.parse(at),
  )
  assert.equal(held.summer.result.purchasesAUD, null)
  assert.deepEqual(held.summer.result.netAUD, { status: 'held', reasons: ['adjusted-imports'] })
})

it('keeps the shared free refill without a paid top-up under an active routine', () => {
  const tariff = plan(free, peak)
  const s = settings({ solar: false, freeCharging: 'only' }, { strategy: 'maximise-earnings' })
  const winter = year(tariff, s).winter.result
  assert.equal(winter.freeHouseKWh, '18.8')
  assert.equal(winter.freeChargeKWh, '5.2')
  assert.equal(winter.paidChargeKWh, '0')
  assert.equal(year(tariff, { ...s, gridCharging: 'decline' }).winter.result.freeChargeKWh, '0')
  assert.ok(Number(year(tariff, { ...s, freeCharging: 'ask' }).winter.result.paidChargeKWh) > 0)
  assert.equal(year(plan({ ...free, allowance: null }), s).winter.result.netAUD.status, 'held')
})

it('spends one daily export tier across direct and stored solar, including after a rate split', () => {
  const s = {
    ...settings({ solarYieldKWhPerKW: 6 }),
    solarCity: 'Adelaide' as const,
    zone: 'Australia/Adelaide' as const,
    solarYieldKWhPerKW: 6,
  }
  const band = {
    ...peak,
    until: '23:00',
    price: '0.10',
    allowance: { firstKWh: 5, excess: '0.06' },
  }
  const schedule: Schedule = {
    ...plan(peak),
    sell: { default: '0', periods: [band] },
    stored: { default: null, periods: [structuredClone(band)] },
    sharedExportTier: true,
  }
  const days = dispatch(s, schedule, date, conditions)
  assert.equal(days.length, 365)
  for (const { activity, exports } of days.slice(0, 2)) {
    const direct = activity.rows
      .filter((x) => x.from >= 960 && x.from < 1380)
      .reduce((sum, x) => sum + x.direct, 0n)
    assert.ok(direct > 0n && exports.sold > 0n && direct + exports.sold > 5n * kWh)
    assert.equal(
      exports.credit,
      (direct + exports.sold) * 600000000000000000n + 2n * kWh * 1000000000000000000n,
    )
  }
})
