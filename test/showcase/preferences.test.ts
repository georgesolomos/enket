import { it } from 'node:test'
import assert from 'node:assert/strict'
import { batteryChoices, defaults } from '../../site/ui/preferences.ts'

const both = { postcode: '5000', solar: true, battery: true }
it('limits top-ups without volunteering for compulsory charging or sales', () => {
  for (const [grid, charging, free] of [
    ['worthwhile', 'ask', 'ask'],
    ['free', 'ask', 'only'],
    ['never', 'decline', 'ask'],
  ] as const) {
    assert.deepEqual(batteryChoices(both, { ...defaults, grid }), {
      home: { ...both, freeCharging: free },
      gridCharging: charging,
      storedSales: 'ask',
      vpp: 'ask',
      retailerControl: 'ask',
    })
  }
})
it('keeps programme and control decisions distinct and skips inapplicable answers', () => {
  const choices = { grid: 'never', sell: false, vpp: 'allow', retailerControl: 'decline' } as const
  const query = batteryChoices(both, choices)
  assert.equal(query.storedSales, 'decline')
  assert.equal(query.vpp, 'allow')
  assert.equal(query.retailerControl, 'decline')
  assert.equal(batteryChoices({ ...both, solar: false }, choices).storedSales, 'ask')
  for (const solar of [true, false]) {
    const home = { ...both, battery: false, solar }
    assert.deepEqual(batteryChoices(home, choices), batteryChoices(home, defaults))
  }
})
