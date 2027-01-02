import assert from 'node:assert/strict'
import { it } from 'node:test'
import { recurring } from '../../test/fixtures/national.ts'
import type { Recurring } from '../national/terms.ts'
import { applyBundledSupply } from './vdo.ts'

function powercor(): Recurring {
  return {
    ...recurring(),
    endpoint: '1st-energy',
    distributor: 'Powercor',
    postcode: '3008',
    planId: '1ST764130SR@VEC',
    sha256: '523b19c1cb038c070573d4daa5b8835f7a694166deec2b348c9fce0d0f6043c1',
    lastUpdated: '2026-06-30T04:49:27Z',
    effectiveFrom: '2026-06-30T14:00:00Z',
    effectiveTo: null,
    reviewedAt: '2027-01-02T00:00:00Z',
    controlledLoad: true,
    offerType: 'STANDING',
    pricingModel: 'SINGLE_RATE',
    purchaseGST: 'add-10-percent',
    clock: 'LOCAL',
    supplyAUD: '1.255',
    schedule: {
      clock: 'LOCAL',
      buy: { default: '0.25655', periods: [] },
      sell: { default: '0.005', periods: [] },
    },
    automatic: {
      circuits: [{ index: 0, unitPrice: '0.15691', supplyAUD: null, from: null, through: null }],
      guaranteed: null,
      changes: null,
      membership: null,
      metering: null,
      holds: ['meter charge depends on installation'],
    },
  }
}
it('counts the Powercor domestic daily charge once and keeps other holds', () => {
  const row = powercor()
  row.reviewedAt = '2027-06-30T13:59:59Z'
  applyBundledSupply(row)
  assert.equal(row.automatic?.circuits[0]?.supplyAUD, '0')
  assert.equal(row.supplyAUD, '1.255')
  assert.deepEqual(row.automatic?.holds, ['meter charge depends on installation'])
  assert.match(row.checks.at(-1)!, /Victorian Default Offer/)
})
it('requires the exact standing tariff, revision, network, and review period', () => {
  for (const change of [
    { offerType: 'MARKET' },
    { sha256: 'a'.repeat(64) },
    { distributor: 'Jemena' },
    { planId: 'other' },
    { lastUpdated: '2026-06-30T04:49:28Z' },
    { reviewedAt: '2027-01-01T23:59:59Z' },
    { reviewedAt: '2027-06-30T14:00:00Z' },
    { supplyAUD: '1.256' },
    { controlledLoad: false },
  ] as const) {
    const row = powercor()
    Object.assign(row, change)
    applyBundledSupply(row)
    assert.equal(row.automatic?.circuits[0]?.supplyAUD, null)
  }
  const row = powercor()
  row.automatic!.circuits[0]!.supplyAUD = '0.21'
  applyBundledSupply(row)
  assert.equal(row.automatic!.circuits[0]!.supplyAUD, '0.21')
})
