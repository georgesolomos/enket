import assert from 'node:assert/strict'
import { it } from 'node:test'
import { electricityPlans } from '../../../src/ingest/snapshot.ts'
import { exactDetail, sameOfferPeriod, territory } from '../../../audit/market/inventory.ts'

const at = '2026-12-31T12:00:00Z'
const plan = {
  brand: 'Retailer ',
  planId: 'a/@b',
  displayName: 'Plan',
  customerType: 'RESIDENTIAL',
  fuelType: 'ELECTRICITY',
  lastUpdated: at,
  effectiveFrom: at,
  geography: {
    distributors: ['North', 'South', 'North'],
    includedPostcodes: ['0800', '0800', '0801'],
    excludedPostcodes: ['0801', '0802'],
  },
}
const encode = (data: unknown, totalPages = 1) =>
  Buffer.from(JSON.stringify({ data, meta: { totalRecords: 2, totalPages } }))

it('requires a complete endpoint even when the second page contains only business plans', async () => {
  const page = encode({ plans: [plan] }, 2)
  await assert.rejects(
    electricityPlans('test', async () => page, 950),
    /Duplicate/,
  )
  const business = { ...plan, planId: 'b', customerType: 'BUSINESS' }
  const read = async ({ url }: { url: string }) =>
    url.endsWith('page=1') ? page : encode({ plans: [business] }, 2)
  const result = await electricityPlans('test', read, 950)
  assert.deepEqual(result, [{ ...plan, brand: 'Retailer' }])
})

it('counts each possible supply once and observes exclusive ends', () => {
  assert.deepEqual(territory(plan, at), {
    status: 'current',
    codes: ['0800'],
    networks: ['North', 'South'],
    excluded: 1,
  })
  assert.equal(
    territory({ ...plan, effectiveFrom: '2025-01-01T00:00:00Z', effectiveTo: at }, at).status,
    'ended',
  )
  assert.equal(territory({ ...plan, effectiveFrom: '2027-01-01T00:00:00Z' }, at).status, 'future')
  assert.throws(() => territory({ ...plan, effectiveTo: 'unknown' }, at))
  assert.throws(() =>
    territory({ ...plan, geography: { ...plan.geography, excludedPostcodes: null } }, at),
  )
})

it('rejects changed scope and raw identity before using normalised terms', () => {
  const data = {
    ...plan,
    electricityContract: { tariffPeriod: [{ rateBlockUType: 'singleRate' }] },
  }
  assert.equal(exactDetail(plan, encode(data)).brand, 'Retailer')
  for (const patch of [
    { brand: 'Retailer' },
    { geography: {} },
    { lastUpdated: '2026-12-30T00:00:00Z' },
  ])
    assert.throws(() => exactDetail(plan, encode({ ...data, ...patch })), /mismatch/)
})

it('permits later price reviews only within the same inventory period', () => {
  const later = '2026-12-31T13:00:00Z'
  sameOfferPeriod([{ plan }], at, later)
  assert.throws(() => sameOfferPeriod([{ plan }], later, at), /predates/)
  for (const field of ['effectiveFrom', 'effectiveTo']) {
    const rows = [{ plan: { ...plan, [field]: later } }]
    assert.throws(() => sameOfferPeriod(rows, at, later), /period changed/)
    sameOfferPeriod(rows, later, later)
  }
})
