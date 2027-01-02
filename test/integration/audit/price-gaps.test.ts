import assert from 'node:assert/strict'
import { it } from 'node:test'
import { priceGaps, priceReview } from '../../../audit/market/price-gaps.ts'

it('counts coincident holds once per supply and prioritises the first comparison by circuit', () => {
  const row = { revision: 'v1', distributor: 'Local', codes: ['5000', '5001'], circuit: false }
  const prices = priceGaps(['purchase wholesale', 'missing-unit'])
  const closed = priceGaps(['closed', 'equipment', 'missing-unit'])
  assert.deepEqual(closed, { restricted: true, gaps: ['missing-unit'] })
  const result = priceReview(
    [
      { ...row, ...prices },
      { ...row, ...closed, revision: 'v2' },
      { ...row, ...prices, circuit: true },
    ],
    new Set([JSON.stringify(['Local', '5000', false])]),
  )
  assert.deepEqual(
    result.map(({ queue, revisions, supplies, restricted, first }) => [
      queue,
      revisions,
      supplies,
      restricted,
      first,
    ]),
    [
      ['deferred wholesale', 1, 4, 0, 3],
      ['missing evidence', 2, 4, 2, 3],
    ],
  )
})
