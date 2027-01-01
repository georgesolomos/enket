import assert from 'node:assert/strict'
import { it } from 'node:test'
import { applyOrdinaryReview } from './automatic-review.ts'
import { hash } from './store.ts'
import type { Projection } from '../national/regions.ts'

const distributor = 'Example Network'
const endpoint = 'test'
const lastUpdated = '2026-09-01T00:00:00Z'
const observedAt = '2027-01-01T00:00:00Z'
const effectiveFrom = lastUpdated
const postcodes = ['2113', '2114', '2115']
const planId = 'ordinary'
const listing = {
  brand: endpoint,
  planId,
  lastUpdated,
  effectiveFrom,
  type: 'MARKET',
  displayName: 'Ordinary',
  fuelType: 'ELECTRICITY',
  customerType: 'RESIDENTIAL',
  geography: {
    distributors: [distributor],
    includedPostcodes: postcodes,
    excludedPostcodes: ['2115'],
  },
}
function sample(extra: Record<string, unknown> = {}) {
  const contract = {
    pricingModel: 'SINGLE_RATE',
    tariffPeriod: [
      {
        dailySupplyCharge: '1.25',
        dailySupplyChargeType: 'SINGLE',
        rateBlockUType: 'singleRate',
        startDate: '01-01',
        endDate: '12-31',
        singleRate: { rates: [{ unitPrice: '0.27' }] },
      },
    ],
    solarFeedInTariff: [
      {
        tariffUType: 'singleTariff',
        scheme: 'OTHER',
        payerType: 'RETAILER',
        singleTariff: { rates: [{ unitPrice: '0.03', measureUnit: 'KWH' }] },
      },
    ],
    ...extra,
  }
  const raw = Buffer.from(JSON.stringify({ data: { ...listing, electricityContract: contract } }))
  const sha256 = hash(raw)
  const source = { endpoint, listing, raw, sha256 }
  const offer = {
    endpoint,
    planId,
    lastUpdated,
    sha256,
    name: 'Ordinary',
    observedAt,
    effectiveFrom,
    effectiveTo: null,
    controlledLoad: false,
    offerType: 'MARKET' as const,
  }
  const p: Projection = {
    distributor,
    rows: [],
    notices: [],
    sites: postcodes.map((postcode) => ({
      postcode,
      usageRegion: 'NSW',
      solarCity: 'Sydney',
      zone: 'Australia/Sydney',
      solarYield: null,
    })),
    listings: [
      { postcodes: postcodes.slice(0, 2), offers: [offer, { ...offer, planId: 'other' }] },
    ],
  }
  const review = {
    endpoint,
    planId,
    lastUpdated,
    sha256,
    distributor,
    postcodes: ['2113'],
    reviewedAt: observedAt,
    evidence: 'private source note',
    basis: 'ordinary-general-use',
    conditions: 'conditional-access-no-required-extras',
    credit: 'direct-retailer-only',
    checks: ['confirm-meter'],
  }
  return { p, source, review }
}

it('takes prices only from verified bytes and leaves other scopes and offers inspectable', () => {
  const { p, source, review } = sample()
  const original = structuredClone(p)
  const result = applyOrdinaryReview(p, source, review)
  assert.deepEqual(original, p)
  const row = result.rows[0]!
  assert.ok(row.kind === 'recurring')
  assert.equal(row.supplyAUD, '1.25')
  assert.equal(row.purchaseGST, 'add-10-percent')
  assert.deepEqual(row.schedule, {
    clock: 'LOCAL',
    buy: { default: '0.27', periods: [] },
    sell: { default: '0.03', periods: [] },
  })
  assert.equal(row.postcode, '2113')
  assert.ok(!JSON.stringify(result).includes(review.evidence))
  assert.deepEqual(
    result.listings!.map((g) => [g.postcodes, g.offers.map((r) => r.planId)]),
    [
      [['2113', '2114'], ['other']],
      [['2114'], [planId]],
    ],
  )
  assert.throws(() => applyOrdinaryReview(result, source, review), /Outside reviewed sites/)
})

it('rejects mismatches, malformed reviews, and unsupported charges', () => {
  const { p, source, review } = sample()
  for (const changes of [
    { distributor: 'Other' },
    { postcodes: ['2113', '2113'] },
    { supplyAUD: '0' },
    { sha256: '0'.repeat(64) },
    { evidence: '' },
    { lastUpdated: observedAt },
  ]) {
    assert.throws(() => applyOrdinaryReview(p, source, { ...review, ...changes }))
  }
  assert.throws(
    () => applyOrdinaryReview(p, { ...source, raw: Buffer.from('') }, review),
    /digest mismatch/,
  )
  p.listings![0]!.postcodes.push('2115')
  assert.throws(
    () => applyOrdinaryReview(p, source, { ...review, postcodes: ['2113', '2115'] }),
    /Outside reviewed sites/,
  )
  delete p.sites[0]!.usageRegion
  assert.throws(() => applyOrdinaryReview(p, source, review), /Outside reviewed sites/)
  for (const field of [
    'discounts',
    'incentives',
    'controlledLoad',
    'eligibility',
    'solarFeedInTariff',
  ]) {
    const s = sample({ [field]: [] })
    assert.throws(() => applyOrdinaryReview(s.p, s.source, s.review), /Outside ordinary review/)
  }
})
