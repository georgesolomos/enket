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
