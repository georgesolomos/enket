import { it } from 'node:test'
import assert from 'node:assert/strict'
import { routinePrice, shiftDirection } from '../../site/format.ts'

it('keeps an independently priced day and explains why other routines are held', () => {
  assert.equal(routinePrice('indicative-including-supply-and-gst', '4.8', 1), '$4.80')
  assert.equal(routinePrice('held-import-limit', null, 1), 'Exceeds the 1 kW import limit')
  assert.equal(routinePrice('held-import-limit', null, 0), 'Exceeds the 0 kW import limit')
  assert.equal(routinePrice('held-missing-unit', null, 1), 'Price unit missing')
})
it('compares unverified units conditionally without quoting a saving', () => {
  assert.equal(
    shiftDirection('lower-at-noon'),
    'If both rates are per kWh, the midday rate is lower.',
  )
  assert.equal(
    shiftDirection('higher-at-noon'),
    'If both rates are per kWh, the evening rate is lower.',
  )
  assert.equal(shiftDirection('same-price'), 'If both rates are per kWh, the rates are equal.')
  assert.equal(shiftDirection('unconfirmed'), 'Check both rates with the retailer.')
})
