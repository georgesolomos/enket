import assert from 'node:assert/strict'
import { it } from 'node:test'
import { processPlan } from './automatic.ts'
import type { Detail } from './source.ts'

const flat = {
  startDate: '07-01',
  endDate: '06-30',
  dailySupplyChargeType: 'SINGLE',
  dailySupplyCharge: '1.023',
  rateBlockUType: 'singleRate',
  singleRate: { rates: [{ unitPrice: '0.23123456789' }] },
}
const fit = {
  payerType: 'RETAILER',
  scheme: 'OTHER',
  tariffUType: 'singleTariff',
  singleTariff: { rates: [{ measureUnit: 'KWH', unitPrice: '0.00' }] },
}
function examplePlan(changes: Record<string, unknown> = {}): Detail {
  return {
    planId: 'flat',
    brand: 'test',
    displayName: 'Anytime',
    type: 'MARKET',
    geography: { includedPostcodes: ['2113', '2114'], distributors: ['Example Network'] },
    effectiveFrom: '2026-07-01T00:00:00Z',
    lastUpdated: '2026-12-01T00:00:00Z',
    fuelType: 'ELECTRICITY',
    customerType: 'RESIDENTIAL',
    electricityContract: {
      pricingModel: 'SINGLE_RATE',
      tariffPeriod: [flat],
      solarFeedInTariff: [fit],
      ...changes,
    },
  }
}

it('keeps v3 source decimals, defaults only absent kWh, and preserves an explicit zero credit', () => {
  const source = examplePlan()
  const before = structuredClone(source)
  const result = processPlan(source)
  assert.deepEqual(result.purchase, {
    clock: 'LOCAL',
    supplyAUD: '1.023',
    buy: { default: '0.23123456789', periods: [] },
  })
  assert.deepEqual(result.defaultKWh, ['/electricityContract/tariffPeriod/0/singleRate'])
  assert.deepEqual(result.direct, { unitPrice: '0.00', dates: 'revision', defaultKWh: false })
  assert.deepEqual(source, before)
  assert.throws(() => processPlan({ ...source, customerType: 'BUSINESS' }))
})

it('requires a full leap calendar even for rates that change part way through a month', () => {
  const first = { ...flat, endDate: '02-29' }
  const second = { ...flat, startDate: '03-01', singleRate: { rates: [{ unitPrice: '0.4' }] } }
  const read = (changes: Record<string, unknown>) =>
    processPlan(
      examplePlan({ timeZone: 'LOCAL', tariffPeriod: [{ ...first, ...changes }, second] }),
    )
  assert.deepEqual(read({}).purchase?.buy.periods, [
    {
      from: '00:00',
      until: '24:00',
      days: 'daily',
      season: { from: '03-01', through: '06-30' },
      price: '0.4',
    },
  ])
  for (const endDate of ['02-28', '02-30', '03-01']) assert.equal(read({ endDate }).purchase, null)
  assert.deepEqual(read({ dailySupplyCharge: '1' }).engine, ['seasonal-supply'])
  assert.equal(processPlan(examplePlan({ tariffPeriod: [first, second] })).purchase, null)
})

it('keeps demand, dedicated circuits, tiers and price conflicts out of ordinary purchases', () => {
  for (const changes of [
    { dailySupplyChargeType: 'BANDED' },
    { dailySupplyCharge: '-1' },
    { demandCharges: [{}] },
    { timeZone: 'LOCAL' },
    { singleRate: { rates: [{ unitPrice: '0' }] } },
    { singleRate: { rates: [{ unitPrice: '0.2', volume: 2 }] } },
    { singleRate: { rates: [{ unitPrice: '0.2', measureUnit: 'KW' }] } },
  ])
    assert.equal(
      processPlan(examplePlan({ tariffPeriod: [{ ...flat, ...changes }] })).purchase,
      null,
    )
  const mixed = processPlan(
    examplePlan({ controlledLoad: [], discounts: [], eligibility: [], fees: [] }),
  )
  assert.deepEqual(mixed.engine, ['controlled-load', 'discounts'])
  assert.deepEqual(mixed.evidence, ['circuit-structure', 'fees', 'eligibility'])
  assert.equal(mixed.purchase, null)
})

it('keeps unknown or disputed export terms separate from usable purchases', () => {
  for (const entries of [
    undefined,
    [],
    [fit, fit],
    [{ ...fit, startDate: '2027-01-01' }],
    [{ ...fit, payerType: 'GOVERNMENT' }],
    [{ ...fit, singleTariff: { rates: [{ unitPrice: '0.1', volume: 10 }] } }],
  ]) {
    const r = processPlan(examplePlan({ solarFeedInTariff: entries }))
    assert.ok(r.purchase)
    assert.equal(r.direct, null)
  }
  const dated = processPlan(
    examplePlan({
      solarFeedInTariff: [{ ...fit, startDate: '2026-01-01', endDate: '2026-12-31' }],
    }),
  )
  assert.deepEqual(dated.direct?.dates, { from: '2026-01-01', through: '2026-12-31' })
})

it('requires every timed hour and preserves the local contract clock', () => {
  const days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
  const { singleRate, ...common } = flat
  const read = (startTime: string) =>
    processPlan(
      examplePlan({
        timeZone: 'AEST',
        pricingModel: 'TIME_OF_USE',
        tariffPeriod: [
          {
            ...common,
            rateBlockUType: 'timeOfUseRates',
            timeOfUseRates: [
              {
                rates: [{ unitPrice: '0.234', measureUnit: 'KWH' }],
                timeOfUse: [{ startTime, endTime: '23:59', days }],
              },
            ],
          },
        ],
      }),
    )
  assert.equal(read('00:00').purchase?.clock, 'AEST')
  assert.equal(read('01:00').purchase, null)
  assert.equal(read('00:30').purchase, null)
})

it('keeps an observed controlled circuit separate from the ordinary purchase and credit', () => {
  const result = processPlan(
    examplePlan({
      pricingModel: 'SINGLE_RATE_CONT_LOAD',
      controlledLoad: [
        { rateBlockUType: 'singleRate', singleRate: { rates: [{ unitPrice: '0.12' }] } },
        { rateBlockUType: 'timeOfUseRates' },
      ],
    }),
  )
  assert.ok('general' in result)
  assert.equal(result.purchase, null)
  assert.equal(result.general?.buy.default, '0.23123456789')
  assert.equal(result.controlled?.[0]?.rate?.unitPrice, '0.12')
  assert.deepEqual(result.engine, ['controlled-load', 'controlled-rate'])
  assert.deepEqual(result.evidence, ['circuit-supply', 'circuit-choice'])
  assert.equal(result.direct?.unitPrice, '0.00')
})

it('keeps a current-scheme credit conditional even when the price is clear', () => {
  const result = processPlan(
    examplePlan({
      solarFeedInTariff: [
        {
          ...fit,
          scheme: 'CURRENT',
          singleTariff: { rates: [{ unitPrice: '0.0004' }] },
        },
      ],
    }),
  )
  assert.deepEqual(result.direct, { unitPrice: '0.0004', dates: 'revision', defaultKWh: true })
  assert.deepEqual(result.evidence, ['current-scheme'])
})
