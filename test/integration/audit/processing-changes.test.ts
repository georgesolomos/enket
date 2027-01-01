import { it } from 'node:test'
import assert from 'node:assert/strict'
import { processingChanges } from '../../../audit/market/processing-changes.ts'

const at = '2027-01-01T00:00:00Z'
const header = { capture: 'market-test', at, current: 1, failed: [], missingDetails: 0 }
const row = {
  endpoint: 'test',
  planId: 'a',
  lastUpdated: at,
  sha256: '0'.repeat(64),
  engine: [],
  evidence: ['fees'],
  direct: {},
  purchase: {},
}
const original = { header, rows: [row] }

it('separates a regression on identical bytes from a new source needing a calculation', () => {
  const changed = { ...row, engine: ['demand'], purchase: null, evidence: ['fees', 'meter'] }
  const extra = { ...row, endpoint: 'neighbour', engine: ['discounts'] }
  const result = processingChanges(original, {
    header: { ...header, current: 2 },
    rows: [changed, extra],
  })
  assert.deepEqual(result.alerts, [
    {
      endpoint: 'test',
      planId: 'a',
      lastUpdated: at,
      sameSource: true,
      engine: ['demand'],
      evidence: ['meter'],
      lost: ['purchase'],
    },
    {
      endpoint: 'neighbour',
      planId: 'a',
      lastUpdated: at,
      sameSource: false,
      engine: ['discounts'],
      evidence: ['fees'],
      lost: [],
    },
  ])
  assert.deepEqual(processingChanges(original, original).alerts, [])
  assert.deepEqual(
    processingChanges(original, { header: { ...header, current: 0 }, rows: [] }).alerts,
    [],
  )
})

it('rejects truncated, duplicated, failed, and reversed captures', () => {
  for (const input of [
    { header, rows: [] },
    { header: { ...header, current: 2 }, rows: [row, row] },
    { header: { ...header, failed: ['test'] }, rows: [row] },
    { header: { ...header, at: '2026-01-01T00:00:00Z' }, rows: [row] },
  ]) {
    assert.throws(() => processingChanges(original, input))
  }
})
