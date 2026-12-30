import { it } from 'node:test'
import assert from 'node:assert/strict'
import {
  comparisonChoices,
  defaultPlan,
  defaults,
  preset,
  type Preferences,
} from '../../site/ui/preferences.ts'
import { access } from '../../src/national/access.ts'
import { assumptions, request } from '../../src/national/request.ts'
import { at, recurring } from '../fixtures/national.ts'

const both = { postcode: '5000', solar: true, battery: true }
it('fills the action settings without changing a refusal of remote control', () => {
  for (const [routine, grid, share] of [
    ['set-and-forget', 'free', 0],
    ['balanced', 'worthwhile', 50],
    ['maximise-earnings', 'worthwhile', 100],
  ] as const) {
    const choice = preset(routine)
    assert.deepEqual(choice, { routine, grid, share })
    const q = comparisonChoices(both, choice, { ...defaultPlan, control: 'exclude' })
    assert.equal(q.strategy, routine)
    assert.equal(q.saleSharePercent, share)
    assert.equal(q.storedSales, share === 0 ? 'decline' : 'ask')
    assert.equal(q.vpp, 'decline')
    assert.equal(q.retailerControl, 'decline')
  }
})
it('applies custom top-ups and sale shares without volunteering for compulsory actions', () => {
  for (const [grid, charging, free] of [
    ['worthwhile', 'ask', 'ask'],
    ['free', 'ask', 'only'],
    ['never', 'decline', 'ask'],
  ] as const) {
    assert.deepEqual(
      comparisonChoices(both, { ...defaults, routine: 'custom', grid, share: 37 }, defaultPlan),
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
it('uses one answer for both compulsory terms, without filtering out ordinary or optional plans', () => {
  const r = recurring()
  for (const answer of ['include', 'exclude'] as const) {
    const q = request.parse({
      at,
      ...comparisonChoices(both, defaults, { ...defaultPlan, control: answer }),
    })
    const settings = assumptions(q, undefined)
    assert.deepEqual(access(r, settings, 'unsure').blocks, [])
    assert.deepEqual(access({ ...r, vpp: 'optional' }, settings, 'unsure').blocks, [])
    for (const term of ['vpp', 'retailerControl'] as const) {
      for (const requirement of ['required', 'assumed-required'] as const) {
        const result = access({ ...r, [term]: requirement }, settings, 'unsure')
        assert.deepEqual(result.ownerQuestions, answer === 'include' ? [term] : [])
        assert.deepEqual(result.blocks, answer === 'exclude' ? [term] : [])
        assert.equal(result.retailerControlPermission, 'unknown')
      }
    }
  }
})
it('keeps a zero share and skips inapplicable answers', () => {
  const choices: Preferences = { routine: 'custom', grid: 'never', share: 0 }
  assert.equal(comparisonChoices(both, choices, defaultPlan).storedSales, 'decline')
  const battery = comparisonChoices({ ...both, solar: false }, choices, defaultPlan)
  assert.equal(battery.storedSales, 'ask')
  assert.equal(battery.saleSharePercent, undefined)
  for (const solar of [true, false]) {
    const home = { ...both, battery: false, solar }
    assert.deepEqual(
      comparisonChoices(home, choices, defaultPlan),
      comparisonChoices(home, defaults, defaultPlan),
    )
  }
})

it('keeps payment choices for every household, omitting control without a battery', () => {
  for (const solar of [true, false])
    for (const battery of [true, false]) {
      const home = { ...both, solar, battery }
      const q = comparisonChoices(home, defaults, {
        control: 'exclude',
        payment: { payOnTime: false, directDebit: true },
      })
      assert.deepEqual(q.payment, { payOnTime: false, directDebit: true })
      assert.equal(q.vpp, battery ? 'decline' : 'ask')
      assert.equal(q.retailerControl, q.vpp)
    }
})
