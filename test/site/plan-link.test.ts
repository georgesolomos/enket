import assert from 'node:assert/strict'
import { it } from 'node:test'
import { energyMadeEasy } from '../../site/ui/plan-link.ts'

it('links to the exact Energy Made Easy offer and supplied postcode only', () => {
  assert.equal(
    energyMadeEasy('1ST123MRE4@EME', '0800'),
    'https://www.energymadeeasy.gov.au/plan?id=1ST123MRE4&postcode=0800',
  )
  for (const id of ['EXAMPLE@VEC', 'manual', '@EME', 'A&x=1@EME', 'A@EME@EME'])
    assert.equal(energyMadeEasy(id, '5000'), undefined)
  assert.equal(energyMadeEasy('EXAMPLE@EME', '5000&solar=10'), undefined)
})
