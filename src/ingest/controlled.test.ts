import assert from 'node:assert/strict'
import { it } from 'node:test'
import { controlledRates, overnightRate } from './controlled.ts'

it('keeps dated circuit prices, absent fees, explicit zeroes, and malformed neighbours distinct', () => {
  const base = { rateBlockUType: 'singleRate', startDate: '2026-01-01', endDate: '2026-12-31' }
  const rows = controlledRates([
    { ...base, singleRate: { rates: [{ unitPrice: '0.2' }] } },
    { ...base, singleRate: { rates: [{ unitPrice: '0.12', measureUnit: 'KW' }] } },
    { ...base, singleRate: { rates: [{ unitPrice: '0.2', volume: 10 }] } },
    { ...base, endDate: '2025-12-31', singleRate: { rates: [{ unitPrice: '0.3' }] } },
    {
      rateBlockUType: 'singleRate',
      singleRate: { dailySupplyCharge: '0', rates: [{ unitPrice: '0.12', measureUnit: 'KWH' }] },
    },
  ])
  assert.deepEqual(rows, [
    {
      index: 0,
      rate: {
        unitPrice: '0.2',
        supplyAUD: null,
        defaultKWh: true,
        from: '2026-01-01',
        through: '2026-12-31',
      },
    },
    { index: 1, rate: null },
    { index: 2, rate: null },
    { index: 3, rate: null },
    {
      index: 4,
      rate: { unitPrice: '0.12', supplyAUD: '0', defaultKWh: false, from: null, through: null },
    },
  ])
  assert.equal(controlledRates([]), null)
})
it('checks each dedicated half hour before using a local overnight price', () => {
  const read = (endTime: string, clock = 'LOCAL', startTime = '23:30') =>
    overnightRate(
      [
        {
          rateBlockUType: 'timeOfUseRates',
          timeOfUseRates: [
            {
              dailySupplyCharge: '0',
              rates: [{ unitPrice: '0.12' }],
              timeOfUse: [
                {
                  startTime,
                  endTime,
                  days: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
                },
              ],
            },
          ],
        },
      ],
      clock,
    )
  assert.equal(read('03:59')?.rate.unitPrice, '0.12')
  assert.equal(read('03:29'), undefined)
  assert.equal(read('03:59', 'AEST'), undefined)
  assert.equal(read('06:00', 'AEST', '23:00')?.rate.unitPrice, '0.12')
  assert.equal(read('06:00', 'AEST', '23:30'), undefined)
  assert.equal(read('05:30', 'AEST', '23:00'), undefined)
})

it('requires every operating day and unambiguous overnight coverage', () => {
  const days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
  const window = { days, startTime: '00:00', endTime: '04:00' }
  const band = {
    rateBlockUType: 'timeOfUseRates',
    timeOfUseRates: [
      {
        dailySupplyCharge: '0',
        rates: [{ unitPrice: '0.11' }],
        timeOfUse: [window],
      },
    ],
  }
  const read = () => overnightRate([band], 'LOCAL')
  assert.equal(read()?.rate.unitPrice, '0.11')
  window.days = days.slice(0, 5)
  assert.equal(read(), undefined)
  window.days = [...days.slice(0, 6), 'SAT']
  assert.equal(read(), undefined)
  window.days = days
  assert.equal(overnightRate([band, band], 'LOCAL'), undefined)
  const dated = { ...band, startDate: '2027-01-02', endDate: '2027-12-31' }
  assert.equal(overnightRate([dated], 'LOCAL')?.rate.from, '2027-01-02')
  assert.equal(overnightRate([dated], 'AEST'), undefined)
  assert.equal(overnightRate([{ ...dated, endDate: '2027-01-01' }], 'LOCAL'), undefined)
})

it('keeps a timed usage price without inventing or duplicating a circuit fee', () => {
  const band = (startTime: string, endTime: string, dailySupplyCharge?: string) => ({
    rateBlockUType: 'timeOfUseRates',
    timeOfUseRates: [
      {
        dailySupplyCharge,
        rates: [{ unitPrice: '0.14' }],
        timeOfUse: [
          { days: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'], startTime, endTime },
        ],
      },
    ],
  })
  const night = (fee?: string) => band('00:00', '04:00', fee)
  const read = (...bands: ReturnType<typeof band>[]) => overnightRate(bands, 'LOCAL')?.rate
  assert.equal(read(night())?.unitPrice, '0.14')
  assert.equal(read(night())?.supplyAUD, null)
  assert.equal(read(night('0.035'))?.supplyAUD, '0.035')
  assert.equal(read(night('0'), band('04:00', '22:00', '0.00'))?.supplyAUD, '0')
  assert.equal(read(night('0'), band('04:00', '22:00'))?.supplyAUD, null)
  assert.equal(read(night('0.035'), band('04:00', '22:00', '0.035'))?.supplyAUD, null)
})
