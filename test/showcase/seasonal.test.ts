import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { costScale, seasonalChoice } from '../../site/ui/seasonal.ts'

describe('Daily costs on one scale', () => {
  it('places credits to the left and purchases to the right of the same zero', () => {
    const scale = costScale([-3, 1, 0, -1])
    assert.equal(scale.zero, 75)
    assert.deepEqual(scale.bar(-1), { left: 50, width: 25 })
    assert.deepEqual(scale.bar(1), { left: 75, width: 25 })
    assert.deepEqual(scale.bar(0), { left: 75, width: 0 })
  })
  it('keeps zero in view for all costs, all credits, and no charge', () => {
    assert.equal(costScale([1, 2]).zero, 0)
    assert.equal(costScale([-1, -2]).zero, 100)
    assert.deepEqual(costScale([0, 0]).bar(0), { left: 0, width: 0 })
  })
})

const tie = { tie: true, cheaperKey: null, differenceAUD: '0' }
const leadingPair = {
  status: 'indicative' as const,
  keys: ['a', 'b'] as const,
  tie: false,
  cheaperKey: 'a',
  differenceAUD: '-15',
  close: true,
  summer: { tie: false, cheaperKey: 'a', differenceAUD: '-25' },
  winter: { tie: false, cheaperKey: 'b', differenceAUD: '10' },
  seasonalTradeOff: true,
}
const picks = { leadingPair, annualPick: 'a', summerPick: 'a', winterPick: 'b' }
const name = (key: string) => key.toUpperCase()
const unexpected = (): never => assert.fail('The annual pair already covers these plans')

describe('One plan all year or a seasonal change', () => {
  it('keeps an exact seasonal difference distinct from the close yearly gap', () => {
    const choice = seasonalChoice(picks, name, unexpected)
    assert.match(choice!.year, /A costs \$15.00 less than B.*Close/)
    assert.match(choice!.seasons, /B costs \$10.00 less than A.*Apr–Sep/)
    assert.match(choice!.seasons, /switching twice/)
  })
  it('checks a third plan against the year-round pick even if the displayed gap rounds to zero', () => {
    const choice = seasonalChoice({ ...picks, summerPick: 'c' }, name, (keys) => {
      assert.deepEqual(keys, ['a', 'c'])
      return {
        ...leadingPair,
        keys,
        summer: { tie: false, cheaperKey: 'c', differenceAUD: '0' },
        winter: { tie: false, cheaperKey: 'a', differenceAUD: '-15' },
      }
    })
    assert.match(choice!.seasons, /C costs under 1¢ less than A.*Oct–Mar/)
    assert.match(choice!.seasons, /B costs \$10.00 less than A.*Apr–Sep/)
  })
  it('recognises equal costs even when another version is first in a season', () => {
    const choice = seasonalChoice(
      {
        ...picks,
        leadingPair: { ...leadingPair, ...tie, summer: tie, winter: tie, seasonalTradeOff: false },
      },
      name,
      unexpected,
    )
    assert.match(choice!.year, /tie/)
    assert.match(choice!.seasons, /wouldn’t lower/)
    assert.doesNotMatch(choice!.seasons, /\$/)
  })
  it('does not infer a seasonal saving or a tie from a held comparison', () => {
    const held = { status: 'held', reason: 'incomparable' } as const
    assert.equal(seasonalChoice({ ...picks, leadingPair: held }, name, unexpected), undefined)
    assert.equal(
      seasonalChoice({ ...picks, winterPick: 'c' }, name, () => held),
      undefined,
    )
  })
})
