import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { describeAction, selectSuggestions, highlight } from './actions.ts'

const idle = {
  storedSolarKWh: '0',
  directSolarKWh: '0',
  freeHouseKWh: '0',
  freeChargeKWh: '0',
  paidChargeKWh: '0',
}

describe('What would the household actually do?', () => {
  for (const plan of ['origin', 'agl-rewards'] as const) {
    it(plan + ' needs a paid refill without solar, even if the plan has cheap hours', () => {
      const decide = (paidChargeKWh: string | null) =>
        describeAction(
          plan,
          { summer: idle, winter: { ...idle, paidChargeKWh } },
          { solar: false, anytime: false },
        )
      assert.equal(decide('0').omission, 'no-paid-refill')
      assert.equal(decide(null).omission, 'refill-unknown')
      assert.equal(decide('0.001').action, 'overnight-refill')
    })
  }
  it('distinguishes a daytime refill, avoiding peak purchases and an evening sale', () => {
    const decide = (summer: typeof idle, winter = idle) =>
      describeAction('agl-rewards', { summer, winter }, { solar: true, anytime: false })
    assert.equal(decide(idle).action, 'shift-to-daytime')
    const refill = { ...idle, paidChargeKWh: '12', middayChargeKWh: '11.2' }
    assert.equal(decide(idle, refill).action, 'daytime-refill')
    assert.equal(decide({ ...idle, storedSolarKWh: '1' }, refill).action, 'sell-stored-solar')
  })
  it('keeps free house use even without charging and separates unknown sales from zero', () => {
    const decide = (
      plan: 'happy-hour' | 'flow-4free',
      storedSolarKWh: string | null,
      freeHouseKWh = '0',
    ) =>
      describeAction(
        plan,
        { summer: { ...idle, storedSolarKWh }, winter: { ...idle, freeHouseKWh } },
        { solar: true, anytime: false },
      )
    assert.equal(decide('flow-4free', '0', '0.8').action, 'use-free-hours')
    assert.equal(decide('flow-4free', '0').omission, 'no-free-use-or-sale')
    assert.equal(decide('flow-4free', null).omission, 'free-use-or-sale-unknown')
    assert.equal(decide('happy-hour', '0').omission, 'no-stored-sale')
    assert.equal(decide('happy-hour', null).omission, 'sale-unknown')
    assert.equal(decide('happy-hour', '0.01').omission, null)
  })
  it('only drops a duplicate anytime routine when no direct exports distinguish it', () => {
    const decide = (directSolarKWh: string, anytime: boolean) =>
      describeAction(
        'agl-standing',
        { summer: { ...idle, directSolarKWh }, winter: idle },
        { solar: true, anytime },
      )
    assert.equal(decide('0', true).omission, 'duplicate-anytime')
    assert.equal(decide('0', false).omission, null)
    assert.equal(decide('1', true).action, 'compare-direct-exports')
  })
  it('does not promise a free refill on missing flows or a reward at zero', () => {
    const home = { solar: true, anytime: false }
    const missing = { ...idle, freeChargeKWh: null, freeHouseKWh: null }
    assert.equal(
      describeAction('free4', { summer: missing, winter: idle }, home).action,
      'check-window',
    )
    const summer = { ...idle, lowImportRewardAUD: '0', storedSolarKWh: '2' }
    assert.equal(
      describeAction('zerohero', { summer, winter: idle }, home).action,
      'sell-stored-solar',
    )
    assert.equal(
      describeAction(
        'zerohero',
        { summer: { ...summer, lowImportRewardAUD: '0.85' }, winter: idle },
        home,
      ).action,
      'avoid-evening-imports',
    )
  })
})

describe('Suggestion limits in catalogue order', () => {
  it('counts only useful suggestions and keeps explicit choices beyond both caps', () => {
    const row = (key: string, retailer: string, retained = false) => ({
      key,
      retailer,
      retained,
      omission: null,
    })
    const rows = [
      { ...row('idle', 'A'), omission: 'no-paid-refill' as const },
      row('a', 'A'),
      row('b', 'A'),
      row('c', 'A', true),
      ...Array.from({ length: 10 }, (_, i) => row(String(i), 'brand' + i)),
      row('last', 'Z', true),
    ]
    const result = selectSuggestions(rows, 'suggested')
    assert.deepEqual(result.suggestedKeys, [
      'a',
      'b',
      '0',
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
      '8',
      '9',
    ])
    assert.equal(result.candidates[3]?.omission, 'retailer-limit')
    assert.equal(result.candidates.at(-1)?.omission, 'suggestion-limit')
    assert.deepEqual(result.visibleKeys, [...result.suggestedKeys, 'c', 'last'])
    for (const view of ['all', 'shortlist'] as const)
      assert.deepEqual(
        selectSuggestions(rows, view).visibleKeys,
        rows.map((row) => row.key),
      )
  })
})

describe('Seasonal evidence for a displayed plan', () => {
  it('leads with sales in summer and free refills in winter on mixed days', () => {
    const day = { ...idle, storedSolarKWh: '1', freeChargeKWh: '2', freeHouseKWh: '1' }
    assert.equal(highlight(day, 'summer'), 'storedSolarKWh')
    assert.equal(highlight(day, 'winter'), 'freeChargeKWh')
  })
  it('skips held and zero flows without losing an independently known quantity', () => {
    assert.equal(highlight({ ...idle, storedSolarKWh: null }, 'summer'), null)
    assert.equal(
      highlight({ ...idle, storedSolarKWh: null, freeHouseKWh: '1' }, 'summer'),
      'freeHouseKWh',
    )
    assert.equal(
      highlight({ ...idle, paidChargeKWh: '12', middayChargeKWh: '11.2' }, 'winter'),
      'middayChargeKWh',
    )
    assert.equal(highlight({ ...idle, directSolarKWh: '5' }, 'summer'), 'directSolarKWh')
  })
})
