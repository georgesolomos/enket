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

it('resolves only the reviewed SA Three for Free hours, leaving other holds intact', () => {
  const agl = {
    ...offer,
    endpoint: 'agl',
    planId: 'AGL1175228MRE2@EME',
    sha256: '764a5976faf203a36a9e1f3e871957752334f8795b60e9ed66ddac1afbe7e148',
  }
  const input = { ...compiled, holds: ['other', 'conflicting free period or hourly cap'] }
  const read = (source: Listing, network = 'SA Power Networks') => {
    const row = marketRow(source, network, '5024', '2027-01-01T13:03:00Z', input)
    assert.equal(row.kind, 'recurring')
    return row.automatic?.holds
  }
  assert.deepEqual(read(agl), ['other'])
  assert.deepEqual(read({ ...agl, sha256: offer.sha256 }), input.holds)
  assert.deepEqual(read(agl, 'Ausgrid'), input.holds)
})
