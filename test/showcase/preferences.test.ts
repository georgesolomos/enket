import { it } from 'node:test'
import assert from 'node:assert/strict'
import { batteryChoices, defaults, preset, type Preferences } from '../../site/ui/preferences.ts'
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
    const choice = preset(routine, 'decline')
    assert.deepEqual(choice, { routine, grid, share, control: 'decline' })
    const q = batteryChoices(both, choice)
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
    assert.deepEqual(batteryChoices(both, { ...defaults, routine: 'custom', grid, share: 37 }), {
      home: { ...both, freeCharging: free },
      strategy: 'balanced',
      gridCharging: charging,
      storedSales: 'ask',
      saleSharePercent: 37,
      vpp: 'ask',
      retailerControl: 'ask',
    })
  }
})
it('uses one answer for both compulsory terms, without filtering out ordinary or optional plans', () => {
  const r = recurring()
  for (const answer of ['ask', 'allow', 'decline'] as const) {
    const q = request.parse({ at, ...batteryChoices(both, preset('balanced', answer)) })
    const settings = assumptions(q, undefined)
    assert.deepEqual(access(r, settings, 'unsure').blocks, [])
    assert.deepEqual(access({ ...r, vpp: 'optional' }, settings, 'unsure').blocks, [])
    for (const term of ['vpp', 'retailerControl'] as const) {
      const result = access({ ...r, [term]: 'required' }, settings, 'unsure')
      assert.deepEqual(result.ownerQuestions, answer === 'ask' ? [term] : [])
      assert.deepEqual(result.blocks, answer === 'decline' ? [term] : [])
      assert.equal(result.retailerControlPermission, 'unknown')
    }
  }
})
it('keeps a zero share and skips inapplicable answers', () => {
  const choices: Preferences = { routine: 'custom', grid: 'never', share: 0, control: 'decline' }
  assert.equal(batteryChoices(both, choices).storedSales, 'decline')
  const battery = batteryChoices({ ...both, solar: false }, choices)
  assert.equal(battery.storedSales, 'ask')
  assert.equal(battery.saleSharePercent, undefined)
  for (const solar of [true, false]) {
    const home = { ...both, battery: false, solar }
    assert.deepEqual(batteryChoices(home, choices), batteryChoices(home, defaults))
  }
})
