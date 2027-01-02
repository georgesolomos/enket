import { it } from 'node:test'
import assert from 'node:assert/strict'
import { flowEstimate, flowExports, flowPurchase } from './flow-estimate.ts'
import { recurring } from '../../test/fixtures/national.ts'
import { revision } from '../national/terms.ts'
import type { Detail } from './source.ts'

const detail: Detail = {
  brand: 'flow-power',
  planId: 'FP11199378MRE1@EME',
  displayName: '4Free',
  customerType: 'RESIDENTIAL',
  fuelType: 'ELECTRICITY',
  lastUpdated: '2026-12-01T00:00:00Z',
  meteringCharges: [{ minimumValue: '0.00' }],
  electricityContract: {
    tariffPeriod: [],
    variation: 'Usage rates are not fixed. 4Free: up to 8kWh/hr, capped at 32kWh over 4 hrs',
  },
}
function purchase() {
  return {
    clock: 'LOCAL' as const,
    buy: {
      default: '0.4',
      periods: [
        {
          days: 'daily' as const,
          from: '11:00',
          until: '15:00',
          price: '0',
          allowance: { firstKWh: 32, excess: '0.4' },
        },
      ],
    },
  }
}
const meter = 'meter charge depends on installation'
const limit = 'conflicting free period or hourly cap'
it('prices four separate hours without clearing an independent meter hold', () => {
  const p = purchase(),
    checks: string[] = [],
    holds = new Set([meter, limit, 'other'])
  assert.ok(flowEstimate(detail, p, checks, holds))
  assert.deepEqual(
    p.buy.periods.map((b) => [b.from, b.until, b.allowance.firstKWh, b.allowance.excess]),
    [
      ['11:00', '12:00', 8, '0.4'],
      ['12:00', '13:00', 8, '0.4'],
      ['13:00', '14:00', 8, '0.4'],
      ['14:00', '15:00', 8, '0.4'],
    ],
  )
  assert.deepEqual([...holds], [meter, 'other'])
  assert.match(checks.join(' '), /monthly adjustment/)
})
it('does not invent a meter minimum, a cap or an import price', () => {
  const holds = new Set([meter, limit]),
    p = purchase()
  assert.ok(!flowEstimate(detail, null, [], holds))
  assert.ok(!flowEstimate({ ...detail, brand: 'other' }, p, [], holds))
  assert.ok(
    !flowEstimate(
      {
        ...detail,
        electricityContract: { tariffPeriod: [], variation: 'Usage rates are not fixed.' },
      },
      p,
      [],
      holds,
    ),
  )
  assert.deepEqual(p, purchase())
  p.buy.periods = []
  assert.ok(!flowEstimate({ ...detail, displayName: 'Happy Hour' }, p, [], holds))
  holds.delete(limit)
  assert.ok(
    flowEstimate(
      { ...detail, displayName: 'Happy Hour', meteringCharges: [{ minimumValue: '1' }] },
      p,
      [],
      holds,
    ),
  )
  assert.ok(holds.has(meter))
})
it('shares the single evening export allowance without extending the window', () => {
  const row = recurring()
  row.endpoint = 'flow-power'
  row.offerType = 'MARKET'
  row.vpp = row.retailerControl = 'not-indicated'
  row.schedule = {
    clock: 'LOCAL',
    buy: purchase().buy,
    sell: {
      default: '0.00',
      periods: [
        {
          days: 'daily',
          from: '17:30',
          until: '21:30',
          price: '0.35',
          allowance: { firstKWh: 15, excess: '0.10' },
        },
      ],
    },
  }
  row.imports = row.sale = row.directAUDPerKWh = null
  delete row.directAllDay
  row.retailerControl = 'required'
  flowExports(row)
  assert.equal(row.schedule.stored, undefined)
  row.retailerControl = 'not-indicated'
  flowExports(row)
  assert.equal(row.schedule.sharedExportTier, true)
  assert.deepEqual(row.schedule.stored, { default: null, periods: row.schedule.sell.periods })
  revision.parse(row)
})

it('checks the trial joining date and equipment even when the listing omits them', () => {
  const row = recurring()
  row.endpoint = 'flow-power'
  row.offerType = 'MARKET'
  row.name = 'Happy Hour Plus'
  row.requires = []
  row.reviewedAt = '2027-01-01T00:00:00Z'
  flowExports(row)
  assert.deepEqual(row.requires, ['solar', 'battery'])
  assert.ok(row.checks.some((text) => text.includes('two-way')))
  row.reviewedAt = '2027-03-01T00:00:00Z'
  flowExports(row)
  assert.equal(row.enrolment, 'closed')
})
it('reads the omitted Victorian reset only with both limits and leaves the source intact', () => {
  const time = (startTime: string, endTime: string) => ({
    startTime,
    endTime,
    days: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
  })
  const tariffPeriod = [
    {
      startDate: '01-01',
      endDate: '12-31',
      rateBlockUType: 'timeOfUseRates',
      timeOfUseRates: [
        {
          displayName: '4Free window',
          rates: [{ unitPrice: '0', volume: 32 }, { unitPrice: '0.4' }],
          timeOfUse: [time('11:00', '15:00')],
        },
        {
          displayName: 'All other times',
          rates: [{ unitPrice: '0.4' }],
          timeOfUse: [time('00:00', '11:00'), time('15:00', '00:00')],
        },
      ],
    },
  ]
  const input = {
    ...detail,
    planId: 'FLO803657MR@VEC',
    electricityContract: {
      ...detail.electricityContract,
      pricingModel: 'TIME_OF_USE',
      timeZone: 'LOCAL',
      tariffPeriod,
    },
  }
  const before = structuredClone(input)
  const p = flowPurchase(input)
  assert.ok(p?.value)
  assert.ok(flowEstimate(input, p.value, [], new Set()))
  assert.equal(p.value.buy.periods.length, 4)
  assert.deepEqual(input, before)
})

it('keeps one separate controlled rate outside the Victorian 4Free allowance', () => {
  const circuit = { rateBlockUType: 'singleRate', singleRate: { rates: [{ unitPrice: '0.20' }] } }
  const checks: string[] = []
  const read = (controlledLoad: unknown[]) =>
    flowEstimate(
      {
        ...detail,
        planId: 'FLO803658MR@VEC',
        electricityContract: {
          ...detail.electricityContract,
          pricingModel: 'TIME_OF_USE_CONT_LOAD',
          controlledLoad,
        },
      },
      purchase(),
      checks,
      new Set([limit]),
    )
  assert.ok(read([circuit]))
  assert.match(checks.join(' '), /general usage only/)
  assert.ok(!read([circuit, circuit]))
  assert.ok(!read([{}]))
})
