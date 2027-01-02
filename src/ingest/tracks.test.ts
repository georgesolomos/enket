import { it } from 'node:test'
import assert from 'node:assert/strict'
import { purchaseTrack, exportTrack } from './tracks.ts'

const year = { startDate: '07-08', endDate: '07-07' }
const steps = [{ unitPrice: '0.05', volume: 8 }, { unitPrice: '0.34' }]
const flat = (rates: unknown, period?: string) =>
  purchaseTrack(
    [{ ...year, rateBlockUType: 'singleRate', singleRate: { rates, period } }],
    'SINGLE_RATE',
    undefined,
  )
it('distinguishes the annual block default from a daily step and an invariant price', () => {
  assert.equal(flat(steps).gap, 'tier reset')
  assert.deepEqual(flat(steps, 'P1D').value, {
    clock: 'AEST',
    buy: {
      default: null,
      periods: [
        {
          days: 'daily',
          from: '00:00',
          until: '24:00',
          price: '0.05',
          allowance: { firstKWh: 8, excess: '0.34' },
        },
      ],
    },
  })
  assert.equal(flat([steps[0], { unitPrice: '0.050' }]).value?.buy.default, '0.05')
  assert.equal(flat([steps[0]]).value, null)
  assert.equal(flat([{ unitPrice: '0.05', measureUnit: 'KW' }]).value, null)
  assert.equal(flat([{ unitPrice: '0' }]).value?.buy.periods[0]?.allowance, null)
})
const days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
it('reconciles every half-hour before admitting adjacent free and paid periods', () => {
  const read = (until: string) =>
    purchaseTrack(
      [
        {
          ...year,
          rateBlockUType: 'timeOfUseRates',
          timeOfUseRates: [
            {
              timeOfUse: [{ days, startTime: '12:30', endTime: until }],
              rates: [{ unitPrice: '0', volume: 12 }, steps[1]],
              period: 'P1D',
            },
            { timeOfUse: [{ days, startTime: '15:00', endTime: '12:30' }], rates: [steps[1]] },
          ],
        },
      ],
      'TIME_OF_USE',
      'LOCAL',
    )
  const free = {
    days: 'daily',
    price: '0',
    from: '12:30',
    until: '15:00',
    allowance: { firstKWh: 12, excess: '0.34' },
  }
  assert.deepEqual(read('15:00').value?.buy.periods, [free])
  for (const end of ['12:30', '14:30', '15:30']) assert.equal(read(end).value, null)
})
const single = {
  payerType: 'RETAILER',
  scheme: 'CURRENT',
  tariffUType: 'singleTariff',
  singleTariff: { rates: [{ unitPrice: '0.03' }], period: 'P1D' },
}
it('keeps one direct rate separate from government access, tiers, and an unknown tail', () => {
  assert.equal(
    exportTrack([single, { ...single, payerType: 'GOVERNMENT' }]).value?.sell.default,
    '0.03',
  )
  assert.equal(exportTrack([single, single]).value, null)
  const a = { ...single, singleTariff: { period: 'P1D', rates: [{ unitPrice: '0.1', volume: 8 }] } }
  assert.equal(exportTrack([a]).value, null)
  assert.deepEqual(exportTrack([a, single]).value?.sell.periods[0]?.allowance, {
    firstKWh: 8,
    excess: '0.03',
  })
  assert.equal(
    exportTrack([a, { ...single, description: 'averaged over the billing period' }]).value,
    null,
  )
})
it('accepts midnight only as the sole complete export day and preserves zero', () => {
  const b = {
    rates: [{ unitPrice: '0' }],
    timeVariations: [{ days, startTime: '00:00', endTime: '00:00' }],
  }
  const read = (blocks: unknown) =>
    exportTrack([
      {
        tariffUType: 'timeVaryingTariffs',
        payerType: 'RETAILER',
        scheme: 'VARIABLE',
        timeVaryingTariffs: blocks,
      },
    ])
  assert.equal(read([b]).value?.sell.default, '0')
  assert.equal(read([b, b]).value, null)
  assert.equal(read([{ ...b, timeVariations: [{ days }] }]).value?.sell.default, '0')
})

it('links split hours from one daily volume without joining separate blocks', () => {
  const band = (ranges: string[][]) => ({
    rates: steps,
    period: 'P1D',
    timeOfUse: ranges.map(([startTime, endTime]) => ({ days, startTime, endTime })),
  })
  const result = purchaseTrack(
    [
      {
        ...year,
        rateBlockUType: 'timeOfUseRates',
        timeOfUseRates: [
          band([
            ['00:00', '10:00'],
            ['15:00', '00:00'],
          ]),
          band([['10:00', '15:00']]),
        ],
      },
    ],
    'FLEXIBLE',
    'LOCAL',
  )
  assert.deepEqual(
    result.value?.buy.periods.map((p) => p.pool),
    [0, undefined, 0],
  )
})

it('joins only explicitly related export steps within matching windows', () => {
  function part(
    description: string,
    unitPrice: string,
    volume?: number,
    startTime = '17:00',
    endTime = '19:59',
  ) {
    return {
      payerType: 'RETAILER',
      scheme: 'OTHER',
      description,
      tariffUType: 'timeVaryingTariffs',
      timeVaryingTariffs: [
        {
          period: 'P1D',
          rates: [{ unitPrice, volume }],
          timeVariations: [{ days, startTime, endTime }],
        },
      ],
    }
  }
  const outside = part('Off peak', '0', undefined, '20:00', '16:59')
  const first = part('First 8 kWh', '0.15', 8)
  const second = part('Next 16 kWh', '0.09', 16)
  const last = part('No payment above 24 kWh', '0')
  const result = exportTrack([first, second, last, outside])
  assert.deepEqual(result.value?.sell.periods[0]?.allowance, {
    firstKWh: 8,
    excess: '0.09',
    second: { nextKWh: 16, tail: '0' },
  })
  assert.equal(exportTrack([first, second, outside]).value, null)
  assert.equal(
    exportTrack([first, part('Balance', '0.07', undefined, '18:00'), outside]).value,
    null,
  )
  assert.deepEqual(
    exportTrack([first, part('Balance', '0.07'), outside]).value?.sell.periods[0]?.allowance,
    { firstKWh: 8, excess: '0.07' },
  )
})

it('requires the stated local daily free limit before correcting an annual card period', () => {
  const read = (volume: number, words: string, clock = 'LOCAL') =>
    purchaseTrack(
      [
        {
          ...year,
          rateBlockUType: 'timeOfUseRates',
          timeOfUseRates: [
            {
              period: 'P1Y',
              rates: [{ unitPrice: '0', volume }, { unitPrice: '0.28' }],
              timeOfUse: [{ days, startTime: '11:00', endTime: '14:00' }],
            },
            {
              rates: [{ unitPrice: '0.28' }],
              timeOfUse: [{ days, startTime: '14:00', endTime: '11:00' }],
            },
          ],
        },
      ],
      'TIME_OF_USE',
      clock,
      words,
    )
  const limit = 'reasonable use cap of 24kWh/day'
  assert.equal(read(24, limit).value?.buy.periods[0]?.price, '0')
  assert.equal(read(25, limit).gap, 'tier reset')
  assert.equal(read(24, limit, 'AEST').gap, 'tier reset')
  assert.equal(read(24, 'free every day').gap, 'tier reset')
})

it('uses the explicit all-other-hours zero around a GloBird evening credit', () => {
  const band = (description: string, startTime: string, endTime: string, unitPrice: string) => ({
    payerType: 'RETAILER',
    scheme: 'OTHER',
    description,
    tariffUType: 'timeVaryingTariffs',
    timeVaryingTariffs: [
      { rates: [{ unitPrice }], timeVariations: [{ days, startTime, endTime }] },
    ],
  })
  const peak = band(
    'GloBird feed-in between 4pm and 11pm (incl. GST if any).',
    '16:00',
    '22:59',
    '0.05',
  )
  const tail = band(
    'GloBird feed-in for all other time (incl. GST if any).',
    '23:00',
    '23:59',
    '0.00',
  )
  assert.deepEqual(exportTrack([peak, tail]).value?.sell, {
    default: '0.00',
    periods: [{ from: '16:00', until: '23:00', days: 'daily', price: '0.05' }],
  })
  assert.equal(exportTrack([peak, { ...tail, description: 'Late night' }]).value, null)
  assert.equal(tail.timeVaryingTariffs[0]!.timeVariations.length, 1)
})
it('matches the additional Flow rate only within the same daily 15 kWh window', () => {
  const description =
    'Flow Power offers 35 cents per kWh for the first 15kWh exported each day between 5:30PM and 9:30PM and 10 cents per kWh for additional exports during the same time window. Flow Power offers 0 cents per kWh exported all other times. All amounts are GST-inclusive.'
  const band = (unitPrice: string, volume?: number, startTime = '17:30', endTime = '21:29') => ({
    description,
    scheme: 'OTHER',
    payerType: 'RETAILER',
    tariffUType: 'timeVaryingTariffs',
    timeVaryingTariffs: [
      {
        rates: [{ volume, unitPrice }],
        period: 'P1D',
        timeVariations: [{ days, startTime, endTime }],
      },
    ],
  })
  const first = band('0.35', 15),
    outside = band('0.00', undefined, '21:30', '17:29')
  const price = (tail: string) => exportTrack([first, band(tail), outside])
  assert.deepEqual(price('0.10').value?.sell.periods[0]?.allowance, {
    firstKWh: 15,
    excess: '0.10',
  })
  assert.equal(price('0.09').gap, 'missing excess')
})
