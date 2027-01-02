import assert from 'node:assert/strict'
import { it } from 'node:test'
import { offerTab } from '../../site/ui/offer-tabs.ts'

it('keeps a separate joining condition ahead of a missing price until it clears', () => {
  const annualAUD = { status: 'held', reasons: ['purchase wholesale'] } as const
  const held = { ...annualAUD, reasons: [...annualAUD.reasons] }
  const priced = { status: 'indicative', value: '0' } as const
  for (const block of ['restricted sign-up', 'battery', 'closed', 'disputed', 'vpp']) {
    for (const price of [held, priced])
      assert.equal(offerTab({ blocks: [block], annualAUD: price }), 'Restricted')
  }
  for (const blocks of [[], ['example-only'], ['import-limit'], ['review-inactive']])
    assert.equal(offerTab({ blocks, annualAUD: held }), 'Unpriced')
  assert.equal(offerTab({ blocks: [], annualAUD: priced }), 'Matches')
})
