import { it } from 'node:test'
import assert from 'node:assert/strict'
import { timedDraft, timedPurchases } from './timed.ts'

const weekdays = ['MON', 'TUE', 'WED', 'THU', 'FRI']
const weekend = ['SAT', 'SUN']
const all = [...weekdays, ...weekend]
function period(days: string[], startTime: string, endTime: string, price: string) {
  return {
    rates: [{ measureUnit: 'KWH', unitPrice: price }],
    timeOfUse: [{ days, startTime, endTime }],
  }
}
function plan(...blocks: unknown[]) {
  return {
    pricingModel: 'TIME_OF_USE',
    tariffPeriod: [
      {
        rateBlockUType: 'timeOfUseRates',
        startDate: '07-01',
        endDate: '06-30',
        timeOfUseRates: blocks,
      },
    ],
  }
}
it('keeps cheaper daytime power between the morning and evening peaks on weekdays only', () => {
  const offer = plan(
    period(weekdays, '07:00', '09:59', '0.4'),
    period(weekdays, '10:00', '15:59', '0.2'),
    period(weekdays, '16:00', '20:59', '0.4'),
    period(weekdays, '21:00', '06:59', '0.2'),
    period(weekend, '00:00', '23:59', '0.2'),
  )
  assert.deepEqual(timedPurchases(offer), {
    default: '0.2',
    periods: [
      { days: 'weekdays', from: '07:00', until: '10:00', price: '0.4' },
      { days: 'weekdays', from: '16:00', until: '21:00', price: '0.4' },
    ],
  })
})
it('preserves a daily positive sub-cent price through the last inclusive minute', () => {
  assert.deepEqual(
    timedPurchases(
      plan(period(all, '00:00', '10:59', '0.30'), period(all, '11:00', '23:59', '0.000001')),
    ),
    {
      default: '0.30',
      periods: [{ days: 'daily', from: '11:00', until: '24:00', price: '0.000001' }],
    },
  )
})
it('refuses to complete gaps, resolve overlaps, or infer units or charging allowances', () => {
  const full = period(all, '00:00', '23:59', '0.30')
  for (const offer of [
    plan(),
    plan(full, full),
    plan(period(all, '00:00', '22:59', '0.30')),
    plan(period(all, '00:00', '23:59', '0')),
    plan({ ...full, rates: [{ unitPrice: '0.30' }] }),
    plan({ ...full, rates: [{ unitPrice: '0.30', measureUnit: 'KWH', volume: 4 }] }),
    plan(period(['MON'], '00:00', '23:59', '0.50'), period(all.slice(1), '00:00', '23:59', '0.30')),
    { ...plan(full), controlledLoad: [] },
  ])
    assert.throws(() => timedPurchases(offer))
})
it('keeps summer across New Year without extending it into autumn or accepting missing dates', () => {
  const offer = plan(period(all, '00:00', '23:59', '0.2'))
  const summer = { ...offer.tariffPeriod[0]!, startDate: '11-01', endDate: '03-31' }
  const other = {
    ...summer,
    startDate: '04-01',
    endDate: '10-31',
    timeOfUseRates: [period(all, '00:00', '23:59', '0.3')],
  }
  const purchase = (patch: Partial<typeof other>) =>
    timedPurchases({ ...offer, tariffPeriod: [summer, { ...other, ...patch }] })
  assert.deepEqual(purchase({}), {
    default: '0.2',
    periods: [
      {
        from: '00:00',
        until: '24:00',
        price: '0.3',
        days: 'daily',
        season: { from: '04-01', through: '10-31' },
      },
    ],
  })
  for (const change of [{ startDate: '05-01' }, { startDate: '03-01' }, { endDate: '10-30' }])
    assert.throws(() => purchase(change))
})

it('reads adjacent exclusive hours only as a complete draft without changing the source', () => {
  const intervals = [
    period(all, '00:00', '11:00', '0.3'),
    period(all, '11:00', '16:00', '0.2'),
    period(all, '16:00', '00:00', '0.3'),
  ]
  for (const b of intervals) Reflect.deleteProperty(b.rates[0]!, 'measureUnit')
  const original = structuredClone(intervals)
  const read = () => timedDraft(plan(...intervals).tariffPeriod)
  assert.deepEqual(read(), {
    exclusive: true,
    buy: {
      default: '0.3',
      periods: [{ from: '11:00', until: '16:00', days: 'daily', price: '0.2' }],
    },
  })
  assert.deepEqual(intervals, original)
  assert.throws(() => timedPurchases(plan(...intervals)))
  for (const endTime of ['15:59', '11:00', '15:00', '17:00']) {
    intervals[1]!.timeOfUse[0]!.endTime = endTime
    assert.throws(read)
  }
})
