import assert from 'node:assert/strict'
import { it } from 'node:test'
import { energyMadeEasy, planIdLabel, retailerPage } from '../../site/ui/plan-link.ts'

it('links to the exact Energy Made Easy offer and supplied postcode only', () => {
  assert.equal(
    energyMadeEasy('1ST123MRE4@EME', '0800'),
    'https://www.energymadeeasy.gov.au/plan?id=1ST123MRE4&postcode=0800',
  )
  for (const id of ['EXAMPLE@VEC', 'manual', '@EME', 'A&x=1@EME', 'A@EME@EME'])
    assert.equal(energyMadeEasy(id, '5000'), undefined)
  assert.equal(energyMadeEasy('EXAMPLE@EME', '5000&solar=10'), undefined)
})

it('keeps owner keys internal and links only the reviewed Battery Rewards offer', () => {
  const id = 'owner-agl-battery-rewards'
  assert.equal(planIdLabel(id), 'Unavailable')
  assert.equal(planIdLabel('ABC@EME'), 'ABC@EME')
  assert.equal(
    retailerPage(id),
    'https://www.agl.com.au/residential/energy/compare-plans/battery-rewards-plan',
  )
  assert.equal(retailerPage('owner-other'), undefined)
  assert.equal(energyMadeEasy(id, '5024'), undefined)
})
