import { it } from 'node:test'
import assert from 'node:assert/strict'
import { discounts, feeTerms, accessTerms } from './conditions.ts'
import { compilePlan } from './compile.ts'
const detail = {
  planId: 'example',
  customerType: 'RESIDENTIAL',
  brand: 'Example',
  displayName: 'Annual',
  fuelType: 'ELECTRICITY',
  lastUpdated: '2026-12-01T00:00:00Z',
  electricityContract: {
    pricingModel: 'SINGLE_RATE',
    tariffPeriod: [
      {
        startDate: '01-01',
        endDate: '12-31',
        rateBlockUType: 'singleRate',
        singleRate: { rates: [{ unitPrice: '0.3' }] },
        dailySupplyChargeType: 'SINGLE',
        dailySupplyCharge: '1',
      },
    ],
  },
}
it('distinguishes required equipment, future installations, and existing customers', () => {
  const read = (description: string) =>
    accessTerms({
      ...detail,
      electricityContract: {
        ...detail.electricityContract,
        eligibility: [{ type: 'EXISTING_SOLAR', description }, { type: 'EXISTING_CUST' }],
      },
    })
  assert.deepEqual(read('installed').requires, ['solar'])
  assert.equal(read('installed').enrolment, 'closed')
  assert.deepEqual(read('in the process of installing').requires, [])
})
it('distinguishes bill, usage, payment, and uncertain discounts', () => {
  const bill = { type: 'GUARANTEED', methodUType: 'percentOfBill', percentOfBill: { rate: '0.19' } }
  assert.equal(discounts([bill], '1 Year')?.guaranteed?.bill, 19)
  assert.equal(
    discounts(
      [{ type: 'GUARANTEED', methodUType: 'percentOfUse', percentOfUse: { rate: '0.05' } }],
      undefined,
    )?.guaranteed?.usage,
    5,
  )
  assert.deepEqual(
    discounts([{ ...bill, type: 'CONDITIONAL', category: 'PAY_ON_TIME' }], undefined)?.payment,
    { onTime: 19, debit: 0 },
  )
  for (const d of [bill, { ...bill, endDate: '2027-05-01' }, { ...bill, description: 'estimate' }])
    assert.equal(discounts([d], d === bill ? '3 months' : undefined), null)
})
it('keeps annual access separate from event fees and missing meter amounts', () => {
  const annual = {
    type: 'MEMBERSHIP',
    term: 'ANNUAL',
    amount: '300',
    description: '$25 a month inc. GST',
  }
  assert.equal(feeTerms([annual, { type: 'DISCONNECTION', term: 'FIXED' }]).annual, '300')
  assert.ok(
    feeTerms([{ type: 'OTHER', term: 'FIXED', description: 'Per day for each meter' }]).hold,
  )
  const result = compilePlan({ ...detail, meteringCharges: [{ minimumValue: '0' }] })
  assert.equal(result.purchase?.buy.default, '0.3')
  assert.equal(result.credit, null)
  assert.deepEqual(result.holds, ['meter charge depends on installation'])
})
it('preserves usage under a separate demand block without pricing an unresolved peak', () => {
  const c = detail.electricityContract
  const read = (amount: string) =>
    compilePlan({
      ...detail,
      electricityContract: {
        ...c,
        tariffPeriod: [
          ...c.tariffPeriod,
          { rateBlockUType: 'demandCharges', demandCharges: [{ amount }] },
        ],
      },
    })
  assert.equal(read('0.35').purchase?.buy.default, '0.3')
  assert.equal(read('0.35').holds.length, 1)
  assert.deepEqual(read('0.00').holds, [])
})

it('applies a stated per-kWh rebate independently of an estimated percentage', () => {
  const description =
    'Discount amount stated is an estimate. Daytime Rebate period of 11am - 4pm daily. Credit of 13.15c/kWh (inc GST) for electricity all year, between 11am and 4pm applies to usage charges only, and excludes controlled load.'
  const price = (text: string) =>
    compilePlan({
      ...detail,
      electricityContract: {
        ...detail.electricityContract,
        discounts: [
          {
            description: text,
            type: 'GUARANTEED',
            methodUType: 'percentOfUse',
            percentOfUse: { rate: '0.01' },
          },
        ],
      },
    })
  assert.deepEqual(price(description).charges.rebate, {
    from: '11:00',
    until: '16:00',
    price: '0.1315',
  })
  assert.ok(price(description.replace('4pm daily', '3pm daily')).holds.length)
})

it('prices a precise bundled daily fee once and flags eligibility embedded in a band', () => {
  const c = detail.electricityContract
  const terms = (include: boolean) =>
    compilePlan({
      ...detail,
      electricityContract: {
        ...c,
        tariffPeriod: c.tariffPeriod.map((p) => ({ ...p, displayName: 'EV Off-Peak' })),
        fees: [
          {
            type: 'OTHER',
            term: 'FIXED',
            amount: '0.14',
            description: 'GreenPower accredited program a daily charge of 14.28c (inc GST)',
          },
        ],
        greenPowerCharges: [
          {
            type: 'FIXED_PER_DAY',
            scheme: 'GREENPOWER',
            tiers: [{ amount: '0.1428', percentGreen: '1' }],
          },
        ],
        incentives: include
          ? [{ eligibility: '100% of your electricity will be matched with GreenPower' }]
          : [],
      },
    })
  assert.equal(terms(true).charges.greenDaily, '0.1428')
  assert.ok(terms(true).checks.some((x) => x.includes('electric vehicle')))
  assert.deepEqual(terms(true).holds, [])
  assert.ok(terms(false).holds.includes('additional fees unresolved'))
  assert.equal(
    feeTerms([
      {
        type: 'MEMBERSHIP',
        term: 'FIXED',
        amount: '300.00',
        description: 'Membership of $25 per month (inc. GST) to access these wholesale rates.',
      },
    ]).annual,
    '300.00',
  )
})
it('requires matching full terms before applying a billing average described outside the volume field', () => {
  const days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
  const entry = (description: string, startTime: string, endTime: string, unitPrice: string) => ({
    payerType: 'RETAILER',
    scheme: 'OTHER',
    tariffUType: 'timeVaryingTariffs',
    description,
    timeVaryingTariffs: [
      { timeVariations: [{ days, startTime, endTime }], rates: [{ unitPrice }] },
    ],
  })
  const credit = (tail: string) =>
    compilePlan({
      ...detail,
      electricityContract: {
        ...detail.electricityContract,
        timeZone: 'LOCAL',
        billFrequency: ['P1M'],
        solarFeedInTariff: [
          entry(
            'A daily export limit of 10 kWh is reached during Peak hours between 6pm to 9pm all days. The daily export limit is averaged across your billing period.',
            '18:00',
            '20:59',
            '0.11',
          ),
          entry(tail, '21:00', '17:59', '0.03'),
        ],
      },
    })
  const named = credit(
    'For any amount above the Peak hour daily export, and all export during Off-Peak hours',
  )
  assert.equal(named.averageMonths, 1)
  assert.deepEqual(named.credit?.sell.periods[0]?.allowance, { firstKWh: 10, excess: '0.03' })
  assert.equal(credit('Outside the window only').credit, null)
})
