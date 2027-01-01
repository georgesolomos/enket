import { it } from 'node:test'
import assert from 'node:assert/strict'
import { planConditions, restrictionReason, capitalise } from '../../site/ui/conditions.ts'

it('gives one reason per joining condition without assuming access from a title', () => {
  const offer = {
    name: 'Solar',
    checks: ['approved installer', 'qualifying solar purchase', 'net metering'],
  }
  const facts = { ...offer, signUp: ['qualifying solar purchase' as const] }
  assert.equal(restrictionReason(offer), undefined)
  assert.equal(restrictionReason(facts), 'Qualifying solar purchase via approved installer')
  assert.deepEqual(planConditions(facts, offer.checks).terms, [
    'Qualifying solar purchase via approved installer',
    'Net metering required',
  ])
  assert.equal(
    restrictionReason({ ...offer, signUp: ['new customers only', 'membership'] }),
    'New customers only · Membership required',
  )
  assert.equal(capitalise('solar and a battery'), 'Solar and a battery')
})
it('separates assumptions, removes repeated checks and keeps unfamiliar conditions visible', () => {
  const checks = [
    'meter',
    'network-tariff',
    'eligibility',
    'export-agreement',
    'battery-access',
    'smart-meter',
    'smart meter',
    'net metering',
    'Check the three-phase service',
    'smart-meter',
    'no optional GreenPower',
    'Uses Flow’s listed usage estimate all year.',
  ]
  assert.deepEqual(planConditions({ name: 'Example', checks }, checks), {
    terms: ['Smart meter required', 'Net metering required', 'Check the three-phase service'],
    assumptions: ['Optional GreenPower excluded', 'Uses Flow’s listed usage estimate all year.'],
  })
})

it('prompts for unclassified terms without granting a membership or inventing a restriction', () => {
  const offer = { checks: [], signUp: ['other sign-up conditions' as const] }
  assert.equal(
    restrictionReason({ ...offer, name: 'ZEROHERO VPP Residential' }),
    'Check battery and VPP eligibility',
  )
  assert.equal(
    restrictionReason({ ...offer, name: 'Unknown' }),
    'Check eligibility with the retailer',
  )
  assert.equal(
    restrictionReason({
      name: 'Balance Plan - Connect Now',
      checks: [],
      signUp: ['special sign-up channel'],
    }),
    'Sign up via Connect Now',
  )
  assert.equal(restrictionReason({ name: 'Balance Plan - Connect Now', checks: [] }), undefined)
})
