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
  assert.deepEqual(result.holds, [])
  assert.equal(result.charges.metering, null)
  assert.match(result.checks.join(' '), /No separate metering fee included/)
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

it('separates sign-up requirements from ordinary meters and excluded credits', () => {
  const read = (eligibility: unknown, terms = '') =>
    accessTerms({
      ...detail,
      electricityContract: { ...detail.electricityContract, eligibility, terms },
    })
  const card = {
    type: 'ORG_MEMBER',
    information: 'NSW Seniors',
    description: 'You must be a NSW Seniors cardholder',
  }
  assert.deepEqual(read([card]).signUp, ['Seniors Card'])
  assert.deepEqual(read([card, { type: 'ORG_MEMBER' }]).signUp, ['Seniors Card', 'membership'])
  assert.deepEqual(read([{ type: 'OTHER', description: 'Must own an electric vehicle.' }]).signUp, [
    'electric vehicle',
  ])
  assert.deepEqual(
    read([
      { type: 'EXISTING_SMART_METER' },
      {
        type: 'OTHER',
        description:
          "Credit will only be applied if you haven't received a credit in the previous 12 months",
      },
    ]).signUp,
    [],
  )
  assert.deepEqual(
    read([
      {
        type: 'OTHER',
        information:
          'Must purchase an eligible solar PV system from an Origin approved solar installer',
      },
    ]).signUp,
    ['qualifying solar purchase'],
  )
  for (const clause of [
    { type: 'OTHER', description: 'Ask an approved installer' },
    { type: 'UNKNOWN' },
    { type: 'SENIOR_CARD', description: 'Must also be a bank customer' },
  ]) {
    assert.deepEqual(read([clause]).signUp, ['other sign-up conditions'])
  }
  assert.equal(read([{}]).enrolment, 'disputed')
  assert.deepEqual(read([], 'You must hold an active ABN.').signUp, ['home business'])
  assert.deepEqual(read([{ type: 'THIRD_PARTY_ONLY' }, { type: 'NEW_CUSTOMER' }]).signUp, [
    'special sign-up channel',
    'new customers only',
  ])
})

it('retains ordinary Victorian smart meter and network checks on Red Power5', () => {
  const information =
    'This offer is available to customers on a residential tariff with a smart meter, currently within the Powercor distribution zone with applicable network tariff. For more information contact 131 806.'
  const read = (extra: string) =>
    accessTerms({
      ...detail,
      electricityContract: {
        ...detail.electricityContract,
        eligibility: [{ type: 'OTHER', information: information + extra }],
      },
    })
  assert.deepEqual(read('').signUp, [])
  assert.ok(read('').checks.includes('smart meter'))
  assert.deepEqual(read(' Conditions for members apply.').signUp, ['other sign-up conditions'])
})
it('treats the export register and smart meter as checks even when a battery is suggested', () => {
  const terms = accessTerms({
    ...detail,
    electricityContract: {
      ...detail.electricityContract,
      eligibility: [
        {
          type: 'OTHER',
          information: 'Smart Meter',
          description:
            'You must have a smart meter installed at your property. Properties with an MRAM, MRIM or Basic meter will not be eligible for this plan.',
        },
        {
          type: 'OTHER',
          information: 'Export Register',
          description:
            'This plan is best suited to properties with a battery. You must have an export register to access this plan.',
        },
      ],
    },
  })
  assert.deepEqual(terms.signUp, [])
  assert.deepEqual(terms.requires, [])
  assert.ok(terms.checks.includes('export register'))
})

it('assumes ordinary retailer credits without bypassing a qualifying purchase or an unrelated clause', () => {
  const read = (...eligibility: object[]) =>
    accessTerms({ ...detail, electricityContract: { ...detail.electricityContract, eligibility } })
  const legacy = {
    type: 'OTHER',
    information: 'Net metered Solar PV system',
    description: 'Not be receiving a feed-in tariff under any government scheme.\uFFFD',
  }
  const meter = { type: 'OTHER', description: 'Your solar PV system must be net metered' }
  const ordinary = read(meter, legacy)
  assert.deepEqual(ordinary.signUp, [])
  assert.deepEqual(ordinary.requires, ['solar'])
  assert.ok(ordinary.checks.some((c) => c.includes('Assumes no government')))
  assert.deepEqual(
    read(legacy, {
      type: 'OTHER',
      description:
        'Must purchase an eligible solar PV system from an Origin approved solar installer',
    }).signUp,
    ['qualifying solar purchase'],
  )
  assert.deepEqual(read({ ...legacy, description: legacy.description + ' Members only.' }).signUp, [
    'other sign-up conditions',
  ])
  assert.deepEqual(
    read({
      type: 'EXISTING_SOLAR',
      description:
        'Solar Max is for electricity only and is available to eligible residential solar customers not receiving any Government feed-in-tariff.',
    }).signUp,
    [],
  )
})

it('holds replacement VPP credits independently of the older participation review', () => {
  for (const [planId, field, cents] of [
    ['GLO1231516MRE1@EME', 'description', 10],
    ['GLO820761MR@VEC', 'eligibility', 8],
  ] as const) {
    const review = (terms: string) =>
      compilePlan({
        ...detail,
        brand: 'globird',
        planId,
        displayName: 'ZEROHERO Residential',
        electricityContract: {
          ...detail.electricityContract,
          terms,
          incentives: [
            {
              [field]:
                '$1/Day when imports are 0.03 kWh/hour or less, between 6pm-9pm (Local Time).',
            },
            {
              [field]:
                cents +
                ' cents/kWh applies to the first 15 kWh of exports between 6pm-9pm (Local Time) everyday, and is inclusive of any other Feed-in tariff as applicable in Energy Plan.',
            },
            { [field]: 'Critical Peak-Export Credit' },
          ],
        },
      })
    const result = review(
      'Meet all other requirements of the Virtual Power Plant Terms and Conditions.',
    )
    assert.equal(result.control, true)
    assert.ok(result.holds.includes('confirm control and reward terms'))
    assert.equal(result.vpp, 'assumed-required')
    assert.ok(result.checks.some((x) => x.startsWith('Excluded ' + cents + '¢/kWh total')))
    assert.ok(result.checks.some((x) => x.includes('exactly 0.03')))
    assert.ok(result.checks.some((x) => x.includes('Excluded event')))
    assert.equal(review('Check eligibility').control, false)
  }
})

it('ignores meter notices without overlooking a separate explicit price', () => {
  const read = (meteringCharges: unknown) => compilePlan({ ...detail, meteringCharges })
  const notice = {
    minimumValue: '0.00',
    displayName: 'Metering Cost',
    description: 'Charges may vary, please contact us on 131 806 for specific metering charges.',
  }
  for (const charges of [
    [],
    [notice],
    [{ description: 'Contact us for charges' }],
    [notice, notice],
  ]) {
    const plan = read(charges)
    assert.deepEqual(plan.holds, [])
    assert.equal(plan.charges.metering, null)
    assert.equal(plan.charges.daily, '1')
    assert.equal(
      plan.checks.some((c) => c.startsWith('No separate metering')),
      charges.length > 0,
    )
  }
  for (const item of [
    { minimumValue: '0.15' },
    { maximumValue: '0.001' },
    { description: '15 cents a day' },
    { displayName: '$1/day' },
    { amount: '0.25' },
    { minimumValue: 'unknown' },
  ]) {
    assert.deepEqual(read([notice, item]).holds, ['meter charge depends on installation'])
  }
})
it('needs an exact daily installation fee even on general supply', () => {
  const meter = (minimumValue: string, maximumValue: string, period = 'P1D') =>
    compilePlan({ ...detail, meteringCharges: [{ minimumValue, maximumValue, period }] })
  assert.equal(meter('0', '0').charges.metering, '0')
  assert.equal(meter('0.15', '0.15').charges.metering, '0.15')
  for (const plan of [meter('0', '0.15'), meter('0.15', '0.15', 'P1M')]) {
    assert.equal(plan.charges.metering, null)
    assert.deepEqual(plan.holds, ['meter charge depends on installation'])
    assert.equal(plan.charges.daily, '1')
    assert.equal(plan.purchase?.buy.default, '0.3')
  }
})

it('checks direct switching without granting account or welcome credit eligibility', () => {
  const read = (brand: string, eligibility: unknown[], terms = '') =>
    accessTerms({
      ...detail,
      brand,
      type: 'MARKET',
      electricityContract: {
        ...detail.electricityContract,
        eligibility,
        terms,
        incentives: [
          {
            description:
              'This offer includes a sign-up credit of $120 (incl. GST) for new customers after six (6) months.',
          },
        ],
      },
    })
  const account = {
    type: 'NEW_CUSTOMER',
    description:
      'Available to new customers setting up a Sumo residential account who meet our credit requirements (a satisfactory credit check).',
  }
  const online = {
    type: 'ONLINE_ONLY',
    description: 'Offer only available to customers who sign up via the Sumo website.',
  }
  const switcher = read('sumo-power', [account, online])
  assert.deepEqual(switcher.signUp, [])
  assert.equal(switcher.enrolment, 'conditional')
  assert.match(
    switcher.checks.join(' '),
    /credit check.*Returning.*Sumo website.*\$120 one-off credit excluded/,
  )
  assert.deepEqual(read('sumo-power', [account, { type: 'THIRD_PARTY_ONLY' }]).signUp, [
    'special sign-up channel',
  ])
  assert.deepEqual(read('sumo-power', [account], 'sign up a new supply address').signUp, [
    'moving house',
  ])
  assert.equal(read('sumo-power', [account, { type: 'EXISTING_CUST' }]).enrolment, 'closed')
  assert.deepEqual(read('sumo-power', [{ ...account, information: 'Partner only' }]).signUp, [
    'new customers only',
  ])
  assert.deepEqual(read('other', [online]).signUp, ['special sign-up channel'])
  const partner = read('agl', [
    {
      type: 'OTHER',
      information: 'Offer applies to new AGL customers only. Available to Westpac customers.',
    },
  ])
  assert.ok(partner.signUp.length)
  assert.match(partner.checks.join(' '), /Westpac/)
  const call = read('actewagl', [
    {
      type: 'NEW_CUSTOMER',
      description:
        'This offer is only available via phone through the ActewAGL Contact Centre or in person at the ActewAGL Energy Bar.',
    },
  ])
  assert.deepEqual(call.signUp, [])
  assert.match(call.checks.join(' '), /Contact Centre.*Energy Bar/)
})

it('requires consistent GST, period, and separate membership charges', () => {
  const annual = {
    type: 'MEMBERSHIP',
    term: 'ANNUAL',
    amount: '197.88',
    description: '$16.49 per month inc. GST',
  }
  assert.deepEqual(feeTerms([annual]), { annual: '197.88', hold: false })
  for (const change of [
    { amount: undefined },
    { amount: '197.89' },
    { term: 'FIXED' },
    { description: '$16.49 per month' },
    { description: '$16.49 per month inc. GST included in supply' },
  ]) {
    assert.deepEqual(feeTerms([{ ...annual, ...change }]), { hold: true, annual: null })
  }
  assert.deepEqual(feeTerms([annual, annual]), { hold: true, annual: null })
})

it('requires the My NRMA waiver and renewal to agree before pricing the ongoing year', () => {
  const description =
    'After the first year, the Annual Membership cost of $5.00 (incl. GST) will be added to your bill annually.'
  const fee = { type: 'OTHER', term: 'FIXED', amount: '5.00', description }
  const waiver = 'Your My NRMA Rewards Membership will be complimentary for one year. '
  const read = (fees: unknown[], eligibility = waiver + description) =>
    compilePlan({
      ...detail,
      brand: 'engie',
      electricityContract: { ...detail.electricityContract, fees, incentives: [{ eligibility }] },
    })
  assert.equal(read([fee]).charges.membership, '5.00')
  assert.match(read([fee]).checks.join(' '), /free first year/)
  for (const r of [
    read([]),
    read([fee, fee]),
    read([fee], ''),
    read([fee], waiver + 'Then $6.'),
    read([{ ...fee, amount: '6.00' }]),
  ]) {
    assert.ok(r.holds.includes('additional fees unresolved'))
    assert.equal(r.charges.membership, null)
  }
})

it('distinguishes an optional tier from an unreconciled 100% GreenPower bundle', () => {
  const read = (included: boolean) =>
    compilePlan({
      ...detail,
      electricityContract: {
        ...detail.electricityContract,
        greenPowerCharges: [
          {
            type: 'FIXED_PER_WEEK',
            scheme: 'GREENPOWER',
            tiers: [{ amount: '1.00', percentGreen: '1.0' }],
            description: 'A daily charge of 14.28c (inc GST)',
          },
        ],
        incentives: included
          ? [{ description: '100% of your electricity will be matched with GreenPower' }]
          : [],
      },
    })
  assert.deepEqual(read(false).holds, [])
  assert.ok(read(false).checks.includes('no optional GreenPower'))
  assert.ok(!read(true).checks.includes('no optional GreenPower'))
  assert.ok(read(true).holds.includes('additional fees unresolved'))
  assert.equal(read(true).charges.greenDaily, undefined)
})

it('keeps the My NRMA exclusion independent of the one-off Perks Plus credit', () => {
  const terms = accessTerms({
    ...detail,
    brand: 'engie',
    electricityContract: {
      ...detail.electricityContract,
      eligibility: [
        { type: 'OTHER', information: 'Offer not available for current My NRMA members.' },
      ],
      incentives: [
        {
          eligibility:
            'Your offer includes a one-off welcome credit of $220, on your first electricity bill, provided you have not received a welcome credit from us in the past 12 months.',
        },
      ],
    },
  })
  assert.deepEqual(terms.signUp, ['other sign-up conditions'])
  assert.match(
    terms.checks.join(' '),
    /Current My NRMA members cannot join.*\$220 first-bill credit excluded/,
  )
})

it('holds a promised GreenPower bundle with no tier at all', () => {
  const plan = compilePlan({
    ...detail,
    electricityContract: {
      ...detail.electricityContract,
      incentives: [{ description: '100% of your electricity will be matched with GreenPower' }],
    },
  })
  assert.ok(plan.holds.includes('additional fees unresolved'))
  assert.ok(!plan.checks.includes('no optional GreenPower'))
})

it('charges the listed ENGIE GreenPower daily amount once when the weekly tier agrees', () => {
  const read = (amount: string, brand = 'engie', fees: unknown[] = []) =>
    compilePlan({
      ...detail,
      brand,
      electricityContract: {
        ...detail.electricityContract,
        fees,
        greenPowerCharges: [
          {
            type: 'FIXED_PER_WEEK',
            scheme: 'GREENPOWER',
            tiers: [{ amount, percentGreen: '1.0' }],
            description:
              'To participate in the GreenPower accredited program a daily charge of 14.28c (inc GST) will be applied to your�electricity bill.',
          },
        ],
        incentives: [{ description: '100% of your electricity will be matched with GreenPower' }],
      },
    })
  assert.equal(read('1.00').charges.greenDaily, '0.1428')
  assert.deepEqual(read('1.00').holds, [])
  for (const plan of [
    read('1.10'),
    read('1.00', 'other'),
    read('1.00', 'engie', [
      { type: 'OTHER', term: 'FIXED', amount: '0.15', description: 'GreenPower fee' },
    ]),
  ]) {
    assert.ok(plan.holds.includes('additional fees unresolved'))
    assert.equal(plan.charges.greenDaily, undefined)
  }
})

it('excludes only the conditional Tango communications fee and explains the annual exposure', () => {
  const fee = {
    type: 'OTHER',
    term: 'FIXED',
    amount: '2.75',
    description:
      'COMMS Type 3-4 metering charge (if applicable) per meter per day. Additional fees may apply for the recovery of amounts connected with meter service provision and the installation of a new meter at your Supply Address.',
  }
  const read = (fees: unknown[], brand = 'tango') =>
    compilePlan({
      ...detail,
      brand,
      planId: 'TAN797773MR@VEC',
      electricityContract: { ...detail.electricityContract, fees },
    })
  assert.deepEqual(read([fee]).holds, [])
  assert.match(read([fee]).checks.join(' '), /\$2.75 per meter per day.*1,003.75/)
  for (const result of [
    read([fee, fee]),
    read([fee], 'other'),
    read([{ ...fee, amount: '2.76' }]),
    read([fee, { type: 'OTHER', term: 'FIXED', amount: '1' }]),
  ])
    assert.ok(result.holds.includes('additional fees unresolved'))
})

it('requires the exact free general circuit and excess before clearing a Victorian nominal price', () => {
  const days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
  const read = (volume: number, brand = 'globird') =>
    compilePlan({
      ...detail,
      brand,
      type: 'MARKET',
      displayName: 'GloBird FREELUNCH Residential',
      planId: 'GLO803629MR@VEC',
      electricityContract: {
        pricingModel: 'TIME_OF_USE',
        timeZone: 'LOCAL',
        incentives: [
          {
            eligibility:
              '$0.00 for the first 24kwh/day between 11am-2pm (Local Time), excluding controlled load.',
          },
        ],
        tariffPeriod: [
          {
            ...detail.electricityContract.tariffPeriod[0],
            singleRate: undefined,
            rateBlockUType: 'timeOfUseRates',
            timeOfUseRates: [
              {
                displayName: 'Free usage period',
                period: 'P1D',
                rates: [{ unitPrice: '0.000001', volume }, { unitPrice: '0.20' }],
                timeOfUse: [{ days, startTime: '11:00', endTime: '14:00' }],
              },
              {
                rates: [{ unitPrice: '0.30' }],
                timeOfUse: [{ days, startTime: '14:00', endTime: '11:00' }],
              },
            ],
          },
        ],
      },
    })
  assert.equal(read(24).purchase?.buy.periods[0]?.price, '0')
  assert.ok(read(25).holds.includes('conflicting free period or hourly cap'))
  assert.ok(read(24, 'other').holds.includes('conflicting free period or hourly cap'))
})

it('requires a reviewed Dodo standing revision for the Solar Sharer daily reset', () => {
  const days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
  const read = (lastUpdated: string) =>
    compilePlan({
      ...detail,
      brand: 'dodo',
      type: 'STANDING',
      planId: 'DOD1109070SRE2@EME',
      lastUpdated,
      displayName: 'Solar Sharer Offer',
      electricityContract: {
        pricingModel: 'TIME_OF_USE',
        timeZone: 'LOCAL',
        tariffPeriod: [
          {
            ...detail.electricityContract.tariffPeriod[0],
            singleRate: undefined,
            rateBlockUType: 'timeOfUseRates',
            timeOfUseRates: [
              {
                description: '11am to 2pm Everyday (Solar Sharer Offer Free Period)',
                period: 'P1Y',
                rates: [{ unitPrice: '0', volume: 24 }, { unitPrice: '0.20' }],
                timeOfUse: [{ days, startTime: '11:00', endTime: '13:59' }],
              },
              {
                rates: [{ unitPrice: '0.30' }],
                timeOfUse: [{ days, startTime: '14:00', endTime: '10:59' }],
              },
            ],
          },
        ],
      },
    })
  assert.deepEqual(read('2026-10-05T14:05:19.491Z').purchase?.buy.periods[0]?.allowance, {
    firstKWh: 24,
    excess: '0.20',
  })
  assert.equal(read('2026-10-05T14:05:19.492Z').buyGap, 'tier reset')
})
