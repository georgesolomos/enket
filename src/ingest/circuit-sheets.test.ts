import assert from 'node:assert/strict'
import { it } from 'node:test'
import { recurring } from '../../test/fixtures/national.ts'
import type { Recurring } from '../national/terms.ts'
import { circuitEstimate, listedCircuitEstimate, circuitWarning } from '../national/terms.ts'
import { estimateCircuitFee } from './circuit-sheets.ts'

function ausnet(): Recurring {
  return {
    ...recurring(),
    endpoint: 'origin',
    distributor: 'AusNet Services (electricity)',
    postcode: '3061',
    planId: 'OR2803039MR@VEC',
    sha256: 'ec21322a9f4dfa077fb98ecfcf80952aafc01affd1836ad0fa8e1c12830f3819',
    lastUpdated: '2026-10-27T03:57:44Z',
    effectiveFrom: '2026-10-20T13:00:00Z',
    effectiveTo: null,
    reviewedAt: '2027-01-02T00:00:00Z',
    controlledLoad: true,
    offerType: 'MARKET',
    purchaseGST: 'add-10-percent',
    supplyAUD: '1.118',
    automatic: {
      circuits: [{ index: 0, from: null, through: null, supplyAUD: null, unitPrice: '0.201' }],
      changes: null,
      guaranteed: null,
      metering: null,
      membership: null,
      holds: ['meter charge depends on installation'],
    },
  }
}
it('estimates a single supply charge on the exact sheet and preserves installation holds', () => {
  const row = ausnet()
  const expected = structuredClone(row)
  expected.automatic!.circuits[0]!.supplyAUD = '0'
  expected.checks.push(circuitEstimate)
  estimateCircuitFee(row)
  estimateCircuitFee(row)
  assert.deepEqual(row, expected)
})
it('requires the reviewed source, dates, network, class, and charges', () => {
  for (const change of [
    { sha256: '1'.repeat(64) },
    { planId: 'OR2803041MR@VEC' },
    { endpoint: 'other' },
    { distributor: 'Powercor' },
    { offerType: 'STANDING' },
    { effectiveFrom: '2026-10-21T13:00:00Z' },
    { lastUpdated: '2026-10-27T03:57:45Z' },
    { supplyAUD: '1.12' },
    { controlledLoad: false },
    { reviewedAt: '2027-01-01T23:59:59Z' },
    { reviewedAt: '2027-06-30T14:00:00Z' },
  ]) {
    const row = ausnet()
    Object.assign(row, change)
    estimateCircuitFee(row)
    assert.equal(row.automatic!.circuits[0]!.supplyAUD, null)
  }
})
it('never replaces an explicit fee or extends the estimate to another circuit', () => {
  for (const change of [
    { supplyAUD: '0.15' },
    { supplyAUD: '0' },
    { unitPrice: '0.202' },
    { index: 1 },
  ]) {
    const row = ausnet()
    Object.assign(row.automatic!.circuits[0]!, change)
    const original = structuredClone(row)
    estimateCircuitFee(row)
    assert.deepEqual(row, original)
  }
})

it('estimates one listed charge for a single priced circuit without a reviewed sheet', () => {
  const row = ausnet()
  row.sha256 = '1'.repeat(64)
  estimateCircuitFee(row, true)
  assert.equal(row.automatic!.circuits[0]!.supplyAUD, '0')
  assert.equal(circuitWarning(row.checks), listedCircuitEstimate)
  assert.deepEqual(row.automatic!.holds, ['meter charge depends on installation'])
  for (const fee of ['0', '0.12', null]) {
    const other = ausnet()
    other.sha256 = row.sha256
    other.automatic!.circuits[0]!.supplyAUD = fee
    estimateCircuitFee(other, fee !== null)
    assert.equal(other.automatic!.circuits[0]!.supplyAUD, fee)
    assert.equal(circuitWarning(other.checks), undefined)
  }
})
