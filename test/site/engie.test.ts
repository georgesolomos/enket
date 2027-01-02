import { it } from 'node:test'
import assert from 'node:assert/strict'
import { engieVersions } from '../../site/ui/engie.ts'
import { recurring } from '../fixtures/national.ts'
import type { Row } from '../../site/model.ts'

it('requires all three reviewed Ausgrid versions and equal underlying tariffs even on a tie', () => {
  const rows = [
    ['ENG1229676MRE1@EME', '2026-12-22T14:05:26.165Z'],
    ['ENG1229265MRE2@EME', '2026-12-22T14:06:01.013Z'],
    ['ENG1229177MRE2@EME', '2026-12-22T14:05:49.920Z'],
  ] as const
  const offers = rows.map(([planId, lastUpdated], i) => ({
    facts: {
      ...recurring(),
      endpoint: 'engie',
      offerType: 'MARKET',
      distributor: 'Ausgrid',
      planId,
      lastUpdated,
      automatic: {
        holds: [],
        circuits: [],
        guaranteed: null,
        changes: null,
        metering: null,
        membership: null,
        ...(i && { greenDaily: '0.1428' }),
      },
    },
    blocks: [],
    annualAUD: { status: 'indicative', value: '10' },
  })) satisfies Pick<Row, 'facts' | 'blocks' | 'annualAUD'>[]
  assert.deepEqual(engieVersions(offers), offers)
  assert.equal(engieVersions(offers.slice(1)), undefined)
  const other = offers[2]!.facts
  assert.ok(other.kind === 'recurring')
  for (const change of [
    { controlledLoad: true },
    { supplyAUD: '0.10' },
    { payment: { onTime: 1, debit: 0 } },
    { requires: ['battery'] },
    { directAUDPerKWh: '0.91' },
    { lastUpdated: null },
  ]) {
    const altered = structuredClone(offers)
    Object.assign(altered[2]!.facts, change)
    assert.equal(engieVersions(altered), undefined)
  }
})
