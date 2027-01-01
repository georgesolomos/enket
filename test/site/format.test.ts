import { it } from 'node:test'
import assert from 'node:assert/strict'
import { routinePrice, shiftDirection, words, list } from '../../site/format.ts'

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

it('keeps holds, equipment, and free-text checks readable', () => {
  for (const [code, meaning] of [
    ['withdrawn', 'Plan withdrawn'],
    ['replaced', 'Plan version replaced'],
    ['no-reviewed-plans', 'No reviewed plans for this supply'],
    ['energy-component-only', 'Energy component only'],
    ['missing-unit', 'Price unit missing'],
    ['no-movable-load', 'No electricity use can move within the import limit'],
    ['closed-to-new-customers', 'Closed to new customers'],
    ['closed', 'Closed to new customers'],
    ['enrolment-disputed', 'Enrolment disputed'],
    ['disputed', 'Enrolment disputed'],
    ['missing-clock', 'Supply time zone unknown'],
    ['unsupported-hours', 'Hours outside the supported example'],
    ['network-tariff', 'network tariff'],
    ['50 kW inverter or export limit', 'inverter capacity up to 50 kW or exports limited to 50 kW'],
    ['check-terms', 'check terms'],
    ['Confirm two-way meter', 'Confirm two-way meter'],
  ] as const)
    assert.equal(words([code, code]), meaning)
  assert.equal(list(['charge', 'sell', 'check']), 'charge, sell, and check')
})
