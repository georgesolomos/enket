import { it } from 'node:test'
import assert from 'node:assert/strict'
import {
  comparisonChoices,
  defaultPayment,
  defaults,
  preset,
  type Preferences,
} from '../../site/ui/preferences.ts'

const both = { postcode: '5000', solar: true, battery: true }
it('fills the action settings without granting control', () => {
  for (const [routine, grid, share] of [
    ['set-and-forget', 'free', 0],
    ['balanced', 'worthwhile', 50],
    ['maximise-earnings', 'worthwhile', 100],
  ] as const) {
    const choice = preset(routine)
    assert.deepEqual(choice, { routine, grid, share })
    const q = comparisonChoices(both, choice, defaultPayment)
    assert.equal(q.strategy, routine)
    assert.equal(q.saleSharePercent, share)
    assert.equal(q.storedSales, share === 0 ? 'decline' : 'ask')
    assert.equal(q.vpp, 'ask')
    assert.equal(q.retailerControl, 'ask')
  }
})
it('applies custom top-ups and sale shares without volunteering for compulsory actions', () => {
  for (const [grid, charging, free] of [
    ['worthwhile', 'ask', 'ask'],
    ['free', 'ask', 'only'],
    ['never', 'decline', 'ask'],
  ] as const) {
    assert.deepEqual(
      comparisonChoices(both, { ...defaults, routine: 'custom', grid, share: 37 }, defaultPayment),
      {
        home: { ...both, freeCharging: free },
        strategy: 'balanced',
        gridCharging: charging,
        storedSales: 'ask',
        saleSharePercent: 37,
        payment: { payOnTime: true, directDebit: true },
        vpp: 'ask',
        retailerControl: 'ask',
      },
    )
  }
})
it('keeps a zero share and skips inapplicable answers', () => {
  const choices: Preferences = { routine: 'custom', grid: 'never', share: 0 }
  assert.equal(comparisonChoices(both, choices, defaultPayment).storedSales, 'decline')
  const battery = comparisonChoices({ ...both, solar: false }, choices, defaultPayment)
  assert.equal(battery.storedSales, 'ask')
  assert.equal(battery.saleSharePercent, undefined)
  for (const solar of [true, false]) {
    const home = { ...both, battery: false, solar }
    assert.deepEqual(
      comparisonChoices(home, choices, defaultPayment),
      comparisonChoices(home, defaults, defaultPayment),
    )
  }
})

it('keeps payment choices for every household, without making a control decision', () => {
  for (const solar of [true, false])
    for (const battery of [true, false]) {
      const home = { ...both, solar, battery }
      const q = comparisonChoices(home, defaults, {
        payOnTime: false,
        directDebit: true,
      })
      assert.deepEqual(q.payment, { payOnTime: false, directDebit: true })
      assert.equal(q.vpp, 'ask')
      assert.equal(q.retailerControl, q.vpp)
    }
})
