import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { pairLabel, shortlistCost, shortlistLeaders } from '../../site/ui/shortlist.ts'

const tie = { tie: true, differenceAUD: '0', cheaperKey: null }
const summer = { tie: false, differenceAUD: '-40', cheaperKey: 'a' }
const winter = { tie: false, differenceAUD: '40.0001', cheaperKey: 'b' }
const pair = {
  status: 'indicative' as const,
  keys: ['a', 'b'] as const,
  tie: false,
  cheaperKey: 'b',
  differenceAUD: '0.0001',
  close: true,
  summer,
  winter,
  seasonalTradeOff: true,
}
const held = { status: 'held', reason: 'incomparable' } as const

describe('Head to head', () => {
  it('keeps the direction of a close result and labels whole seasonal differences', () => {
    assert.equal(pairLabel(pair, 'annual', 'b'), 'Under 1¢ less over the year · Close estimate')
    assert.equal(pairLabel(pair, 'annual', 'a'), '')
    assert.equal(pairLabel(pair, 'summer', 'a'), '$40.00 less over summer')
    assert.equal(pairLabel(pair, 'winter', 'b'), '$40.00 less over winter')
  })
  it('names exact ties only for the versions compared and withholds missing amounts', () => {
    const equal = { ...pair, ...tie }
    assert.equal(pairLabel(equal, 'annual', 'a'), 'Same cost')
    assert.equal(pairLabel(equal, 'annual', 'b'), 'Same cost')
    assert.equal(pairLabel(equal, 'annual', 'c'), '')
    assert.equal(pairLabel(held, 'summer', 'a'), '')
  })
})

describe('Lowest estimates in the selection', () => {
  const picks = {
    annualPick: 'b',
    summerPick: 'a',
    winterPick: 'b',
    summerTie: true,
    winterTie: false,
    comparableKeys: ['b', 'a', 'c'],
    leadingPair: pair,
  }
  it('includes every exact joint summer leader without promoting a rounded tie', () => {
    const leaders = shortlistLeaders(picks, ([a, b]) => ({
      ...pair,
      keys: [a, b],
      summer: b === 'c' ? tie : { ...summer, differenceAUD: '0' },
    }))
    assert.deepEqual(leaders, { annual: ['b'], summer: ['a', 'c'], winter: ['b'] })
  })
  it('withholds leaders if only one plan can be priced', () => {
    const one = {
      ...picks,
      leadingPair: held,
      comparableKeys: ['a'],
      annualPick: 'a',
      winterPick: 'a',
      summerTie: false,
    }
    assert.deepEqual(
      shortlistLeaders(one, () => assert.fail()),
      { annual: [], summer: [], winter: [] },
    )
  })
})

describe('Cost labels', () => {
  it('separates a yearly credit from a daily charge and preserves sub-cent direction', () => {
    const credit = { status: 'indicative' as const, value: '-312.87754' }
    assert.equal(shortlistCost(credit, 'annual').text, '$312.88 credit')
    assert.equal(
      shortlistCost({ ...credit, value: '-0.002' }, 'summer').text,
      'Under 1¢ credit per day',
    )
    assert.equal(shortlistCost({ ...credit, value: '0' }, 'winter').text, '$0.00 per day')
  })
  it('keeps the reason for a held cost', () => {
    const cost = shortlistCost({ status: 'held', reasons: ['unknown-excess'] }, 'annual')
    assert.deepEqual(cost, { text: 'Unavailable', reason: 'Excess price unknown' })
  })
})
