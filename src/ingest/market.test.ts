import assert from 'node:assert/strict'
import { it } from 'node:test'
import { compilePlan } from './compile.ts'
import { marketRow, priceListings } from './market.ts'
import { at, coast, mixed, recurring, settings } from '../../test/fixtures/national.ts'
import { recurringCosts } from '../national/recurring.ts'
import type { Listing } from '../national/regions.ts'

const { endpoint, planId, sha256, name, observedAt, effectiveFrom } = recurring()
const offer: Listing = {
  endpoint,
  planId,
  sha256,
  name,
  observedAt,
  effectiveFrom,
  lastUpdated: observedAt,
  effectiveTo: null,
  offerType: 'MARKET',
  controlledLoad: false,
}
const detail = {
  planId,
  displayName: name,
  brand: endpoint,
  lastUpdated: observedAt,
  customerType: 'RESIDENTIAL',
  fuelType: 'ELECTRICITY',
  electricityContract: {
    pricingModel: 'SINGLE_RATE',
    tariffPeriod: [
      {
        rateBlockUType: 'singleRate',
        startDate: '01-01',
        endDate: '12-31',
        dailySupplyChargeType: 'SINGLE',
        dailySupplyCharge: '1',
        singleRate: { rates: [{ unitPrice: '0.2' }] },
      },
    ],
  },
}
const compiled = compilePlan(detail)

it('keeps time of use distinct when identical rates collapse into one band', () => {
  const days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
  const period = (startTime: string, endTime: string) => ({
    timeOfUse: [{ days, startTime, endTime }],
    rates: [{ unitPrice: '0.2' }],
  })
  const electricityContract = {
    pricingModel: 'TIME_OF_USE',
    tariffPeriod: [
      {
        startDate: '01-01',
        endDate: '12-31',
        dailySupplyChargeType: 'SINGLE',
        dailySupplyCharge: '1',
        rateBlockUType: 'timeOfUseRates',
        timeOfUseRates: [period('15:00', '21:00'), period('21:00', '15:00')],
      },
    ],
  }
  const timed = compilePlan({ ...detail, electricityContract })
  const project = (terms: typeof compiled) => {
    const row = marketRow(offer, coast.distributor, coast.postcode, at, terms)
    assert.ok(row.kind === 'recurring')
    assert.equal(row.schedule?.buy.default, '0.2')
    assert.deepEqual(row.schedule.buy.periods, [])
    return row.pricingModel
  }
  assert.equal(project(compiled), 'SINGLE_RATE')
  assert.equal(project(timed), 'TIME_OF_USE')
})

it('separates the general tariff from controlled load and leaves flexible terms unlabelled', () => {
  for (const [pricingModel, expected] of [
    ['SINGLE_RATE_CONT_LOAD', 'SINGLE_RATE'],
    ['TIME_OF_USE_CONT_LOAD', 'TIME_OF_USE'],
    ['FLEXIBLE', undefined],
  ]) {
    const electricityContract = { ...detail.electricityContract, pricingModel }
    assert.equal(compilePlan({ ...detail, electricityContract }).pricingModel, expected)
  }
})

it('checks the exact source, distributor, and postcode set before replacing a listing', () => {
  const p = { ...mixed([]), listings: [{ offers: [offer], postcodes: ['2113', '2114'] }] }
  const source = {
    ...offer,
    type: 'MARKET',
    compiled,
    codes: ['2113', '2114'],
    networks: [coast.distributor],
  }
  const project = (value: typeof source) => priceListings(p, new Map([[sha256, value]]), at)
  const q = project(source)
  assert.equal(q.rows.length, 1)
  assert.deepEqual(q.shared?.[0]?.postcodes, ['2114'])
  assert.equal(q.listings, undefined)
  assert.throws(() => project({ ...source, codes: ['2113'] }), /area/)
  assert.throws(() => project({ ...source, networks: ['Elsewhere'] }), /source/)
  assert.throws(() => project({ ...source, lastUpdated: at }), /source/)
})
it('compares purchases without an export credit only when no energy is sold', () => {
  const r = marketRow(offer, coast.distributor, coast.postcode, at, compiled)
  assert.ok(r.kind === 'recurring')
  const year = (solar: boolean) =>
    recurringCosts(
      r,
      settings({ solar, battery: false, solarYieldKWhPerKW: 6 }),
      '2027-01-01',
      Date.parse(at),
    )
  assert.equal(year(false).annualBreakdownAUD?.supply, '401.5')
  assert.ok(year(true).holds.has('export-price'))
  const unmapped = recurringCosts(r, settings(), '2027-01-01', Date.parse(at))
  assert.equal(unmapped.summer.result.fixedAUD, null)
  assert.ok(unmapped.holds.has('missing-solar-yield'))
})
it('keeps corrected terms private to the matching network, even when the source is reused', () => {
  const first = marketRow(offer, coast.distributor, coast.postcode, at, compiled, (r) => {
    r.schedule!.buy.default = '0.1'
    r.requires.push('battery')
  })
  const next = marketRow(offer, 'Neighbour', coast.postcode, at, compiled)
  assert.ok(first.kind === 'recurring' && next.kind === 'recurring')
  assert.equal(first.schedule!.buy.default, '0.1')
  assert.equal(next.schedule!.buy.default, '0.2')
  assert.deepEqual(next.requires, [])
})

it('withholds unverified overnight imports without replacing them with a daytime price', () => {
  const input = { ...compiled, overnight: true }
  const row = marketRow(offer, coast.distributor, '2113', at, input)
  assert.equal(row.kind, 'recurring')
  assert.deepEqual(row.schedule?.buy, { default: null, periods: [] })
  assert.equal(row.supplyAUD, '1')
  assert.equal(input.purchase?.buy.default, '0.2')
  assert.equal(recurringCosts(row, settings(), '2027-01-01', Date.parse(at)).annual, null)
})

it('restores a reviewed tariff without changing prices or borrowing another revision', () => {
  const row = { ...recurring(), lastUpdated: observedAt }
  const source = {
    ...offer,
    type: 'MARKET',
    compiled,
    codes: ['2113'],
    networks: [coast.distributor],
  }
  const read = (lastUpdated: string) =>
    priceListings(mixed([row]), new Map([[row.sha256, { ...source, lastUpdated }]]), at).rows[0]
  assert.deepEqual(read(observedAt), { ...row, pricingModel: 'SINGLE_RATE' })
  assert.deepEqual(read(at), row)
  assert.equal(row.pricingModel, undefined)
})

it('retains a reviewed price but carries the same revision’s membership condition', () => {
  const r = recurring()
  const source = {
    ...offer,
    type: 'MARKET',
    compiled: compilePlan({
      ...detail,
      electricityContract: { ...detail.electricityContract, eligibility: [{ type: 'ORG_MEMBER' }] },
    }),
    codes: ['2113'],
    networks: [coast.distributor],
  }
  const result = priceListings(mixed([r]), new Map([[r.sha256, source]]), at)
  assert.deepEqual(result.rows[0], {
    ...r,
    signUp: ['membership'],
    checks: [...r.checks, 'membership'],
  })
  assert.equal(r.signUp, undefined)
})

it('uses the ordinary tariff compiler for the former SA hours dispute', () => {
  const agl = {
    ...offer,
    endpoint: 'agl',
    planId: 'AGL1175228MRE2@EME',
    lastUpdated: '2026-12-09T04:45:24.881Z',
  }
  const input = compilePlan({
    ...detail,
    brand: agl.endpoint,
    planId: agl.planId,
    lastUpdated: agl.lastUpdated,
  })
  assert.deepEqual(input.holds, compiled.holds)
  const holds = ['conflicting free period or hourly cap']
  const row = marketRow(
    { ...agl, sha256: '764a5976faf203a36a9e1f3e871957752334f8795b60e9ed66ddac1afbe7e148' },
    'SA Power Networks',
    '5024',
    '2027-01-01T14:00:00Z',
    { ...input, holds },
  )
  assert.equal(row.kind, 'recurring')
  assert.deepEqual(row.automatic?.holds, holds)
})

it('explains the wholesale membership even when the purchase gap is generic', () => {
  const row = marketRow(
    { ...offer, endpoint: 'silver-asset', name: 'Ezi Market: Wholesale (estimate only)' },
    coast.distributor,
    coast.postcode,
    at,
    { ...compiled, purchase: null, holds: ['purchase unresolved'] },
  )
  assert.ok(row.kind === 'recurring')
  assert.ok(row.checks.some((c) => c.includes('membership fee and wholesale prices')))
  assert.deepEqual(row.automatic?.holds, ['purchase unresolved'])
})

it('applies the Solar Sharer local clock only to matching three-hour standing periods', () => {
  const standing = {
    ...offer,
    observedAt: '2027-01-01T03:00:00Z',
    endpoint: 'covau',
    offerType: 'STANDING' as const,
    name: 'Solar Sharer Offer',
  }
  const price = (until: string, network = 'Ausgrid') =>
    marketRow(standing, network, '2113', '2027-01-02T04:00:00Z', {
      ...compiled,
      purchase: {
        clock: 'AEST',
        buy: {
          default: '0.30',
          periods: [
            {
              from: '11:00',
              until,
              price: '0',
              days: 'daily',
              allowance: { firstKWh: 24, excess: '0.30' },
            },
          ],
        },
      },
    })
  const local = price('14:00')
  assert.ok(local.kind === 'recurring')
  assert.equal(local.clock, 'LOCAL')
  for (const plan of [price('15:00'), price('14:00', 'SA Power Networks')]) {
    assert.ok(plan.kind === 'recurring')
    assert.ok(plan.automatic?.holds.includes('confirm local free hours against the standing offer'))
  }
})

it('marks only omitted or empty feed-in tariffs without a conflicting price basis', () => {
  const project = (fields: Record<string, unknown>) => {
    const electricityContract = { ...detail.electricityContract, ...fields }
    const terms = compilePlan({ ...detail, electricityContract })
    const row = marketRow(offer, coast.distributor, coast.postcode, at, terms)
    assert.ok(row.kind === 'recurring')
    assert.equal(row.schedule?.sell.default, null)
    return row.automatic?.missingFeedInTariff
  }
  assert.equal(project({}), true)
  assert.equal(project({ solarFeedInTariff: [] }), true)
  assert.equal(project({ solarFeedInTariff: [{}] }), undefined)
  assert.equal(project({ solarFeedInTariff: null }), undefined)
  assert.equal(project({ terms: 'Export rates follow wholesale prices' }), undefined)
})
