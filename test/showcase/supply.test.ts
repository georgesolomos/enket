import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { supplyAnswer, type SupplyPrompt } from '../../site/ui/supply.ts'

const shared: SupplyPrompt = { status: 'choose-network', networks: ['East', 'West'] }
const town = { ...shared, networks: ['North'], confirmArea: 'Town supply only' }

describe('Confirming the supply before showing offers', () => {
  it('accepts only a listed choice for a shared postcode', () => {
    assert.equal(supplyAnswer(shared, undefined, false), undefined)
    assert.equal(supplyAnswer(shared, 'North', false), undefined)
    assert.equal(supplyAnswer(shared, 'West', false), 'West')
  })

  it('requires the area even when there is just one distributor', () => {
    assert.equal(supplyAnswer(town, undefined, false), undefined)
    assert.deepEqual(supplyAnswer(town, undefined, true), {
      distributor: 'North',
      confirmArea: 'Town supply only',
    })
  })

  it('keeps the distributor and area as separate decisions when both are required', () => {
    const limited = { ...shared, confirmArea: 'Riverside supply' }
    assert.equal(supplyAnswer(limited, undefined, true), undefined)
    assert.equal(supplyAnswer(limited, 'East', false), undefined)
    assert.deepEqual(supplyAnswer(limited, 'East', true), {
      distributor: 'East',
      confirmArea: 'Riverside supply',
    })
  })
})
