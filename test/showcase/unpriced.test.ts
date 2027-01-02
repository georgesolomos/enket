import assert from 'node:assert/strict'
import { it } from 'node:test'
import { unpricedReasons } from '../../site/ui/unpriced.ts'

it('explains each missing price once in a complete sentence below the timeline', () => {
  assert.equal(
    unpricedReasons([
      'missing-supply',
      'confirm peak demand units, hours, and billing period',
      'missing-supply',
      'offer-end',
    ]),
    'The main daily supply charge is missing. ' +
      'Confirm peak demand units, hours, and billing period. ' +
      'The offer ends during the comparison year.',
  )
  assert.equal(
    unpricedReasons(['purchase tier reset', 'check the VPP terms.']),
    'Check when the purchase tiers reset. Check the VPP terms.',
  )
})
