import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { record } from '../../../src/ingest/history.ts'
import { managedBuild, receipt } from '../../../src/ingest/managed.ts'
import { refresh } from '../../../src/ingest/snapshot.ts'
import { createTempDirectory } from '../../helpers/temp-directory.ts'
import { exercise } from '../../fixtures/decision.ts'
import { input } from '../../fixtures/catalogue.ts'
import { versions } from '../../fixtures/pilot.ts'
import { at } from '../../fixtures/home.ts'

const initial = '2026-11-30T00:00:00.000Z'
const selection = versions()[0].selection
async function collect(
  root: string,
  source: ReturnType<typeof input> | 'failed' | null,
  time = initial,
) {
  return refresh({
    root,
    endpoints: ['ovo-energy'],
    delayMs: 0,
    force: true,
    now: () => new Date(time),
    reader: async (spec) => {
      if (source === 'failed') throw Error('Offline')
      if (spec.version === 3) {
        assert.ok(source)
        return source.capture.raw
      }
      const plans = source ? [source.capture.listing] : []
      return Buffer.from(
        JSON.stringify({ data: { plans }, meta: { totalRecords: plans.length, totalPages: 1 } }),
      )
    },
  })
}
describe('Private review across collections', () => {
  it('changes the release but keeps the exact pin and keeps review material private', async (t) => {
    const root = createTempDirectory(t)
    const source = input(versions()[0])
    const d = exercise(root)
    await collect(root, source)
    const before = await managedBuild(root, [selection], at)
    const revision = await record(root, d)
    const after = await managedBuild(root, [selection], at)
    assert.equal(after.revision, revision)
    assert.notEqual(before.catalogue?.catalogueId, after.catalogue?.catalogueId)
    assert.equal(before.catalogue?.versions[0]?.key, after.catalogue?.versions[0]?.key)
    assert.equal(after.catalogue?.versions[0]?.retailer.basis, 'corrected')
    assert.doesNotMatch(
      JSON.stringify(after.catalogue),
      /two cents|reviewer|proposal|citation|sha256|test-only/,
    )
    const row = receipt(root, after.receipt).reports[0]
    assert.equal(row.current.sha256, d.sha256)
    assert.equal(row.approval.original[0].through, '2024-06-30')
    assert.equal(row.approval.proposal, 'Use two cents')
    assert.deepEqual(row.approval.citations, d.citations)
    assert.deepEqual(row.effective, d.value)
    assert.deepEqual(receipt(root, before.receipt).catalogue, before.catalogue)
  })
  it('reports a contradiction and uses the refreshed price at expiry', async (t) => {
    const root = createTempDirectory(t)
    const d = exercise(root)
    await record(root, d)
    const changed = versions()[0]
    changed.electricityContract.solarFeedInTariff[0]!.singleTariff.rates[0]!.unitPrice = '0.09'
    await collect(root, input(changed), at)
    const current = await managedBuild(root, [selection], at)
    assert.equal(current.reports[0]?.status, 'conflict')
    assert.deepEqual(current.catalogue?.versions[0]?.retailer, d.value)
    const expired = await managedBuild(root, [selection], d.expires)
    assert.equal(expired.reports[0]?.status, 'source')
    assert.deepEqual(expired.catalogue?.versions[0]?.retailer, {
      basis: 'listed',
      audPerKWh: '0.09',
      applies: { from: '2023-07-01', through: '2024-06-30' },
    })
  })
  it('preserves the last good capture on failure and removes it only on complete withdrawal', async (t) => {
    const root = createTempDirectory(t)
    await collect(root, input(versions()[0]))
    await record(root, exercise(root))
    const before = await managedBuild(root, [selection], at)
    await collect(root, 'failed', at)
    const stale = await managedBuild(root, [selection], at)
    assert.match(stale.reports[0]?.error ?? '', /Offline/)
    assert.equal(stale.catalogue?.observedAt, initial)
    assert.deepEqual(stale.catalogue, before.catalogue)
    await collect(root, null, at)
    const withdrawn = await managedBuild(root, [selection], at)
    assert.equal(withdrawn.reports[0]?.status, 'withdrawn')
    assert.equal(withdrawn.catalogue, null)
    assert.deepEqual(receipt(root, before.receipt).catalogue, before.catalogue)
  })
  it('flags a new revision and requires a fresh selection and approval', async (t) => {
    const root = createTempDirectory(t)
    await record(root, exercise(root))
    const changed = versions()[0]
    changed.selection.scope.lastUpdated = '2026-12-04T00:00:00Z'
    await collect(root, input(changed), at)
    const old = await managedBuild(root, [selection], at)
    assert.equal(old.reports[0]?.status, 'new-revision')
    assert.equal(old.catalogue, null)
    const next = await managedBuild(root, [changed.selection], at)
    assert.equal(next.catalogue?.versions[0]?.retailer.basis, 'listed')
  })
})
