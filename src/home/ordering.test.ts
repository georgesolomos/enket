import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { orderComparison } from './ordering.ts'
import { kWh } from './day.ts'

const dollar = kWh * 10n ** 19n
const first = {
  key: 'z',
  name: 'Alpha',
  retailer: 'Z',
  annual: 0n,
  summer: -dollar,
  winter: dollar,
}
const second = {
  key: 'a',
  name: 'Beta',
  retailer: 'A',
  annual: 0n,
  summer: dollar,
  winter: -dollar,
}
const partial = {
  key: 'held',
  name: 'Delta',
  retailer: 'A',
  annual: null,
  summer: -3n * dollar,
  winter: null,
}
const pin = { key: 'pin', annual: 0n, summer: -dollar, winter: dollar }

describe('Exact picks before display sorting', () => {
  for (const [sort, order] of [
    ['retailer', ['a', 'held', 'z']],
    ['name', ['z', 'a', 'held']],
    ['annual', ['a', 'z', 'held']],
    ['summer', ['held', 'z', 'a']],
    ['winter', ['a', 'z', 'held']],
  ] as const) {
    it(sort + ' keeps the reference first, ties intact and partial days out of picks', () => {
      const result = orderComparison([first, second, partial], pin, sort)
      assert.deepEqual(result.displayKeys, ['pin', ...order])
      assert.deepEqual(result.comparableKeys, ['pin', 'z', 'a'])
      assert.deepEqual(
        result.barKeys,
        result.displayKeys.filter((key) => key !== 'held'),
      )
      assert.deepEqual(result.picks, {
        annual: ['pin', 'z', 'a'],
        summer: ['pin', 'z'],
        winter: ['a'],
        annualGapAUD: '0',
        seasonalAdvantageAUD: '2',
      })
    })
  }
  it('resolves one exact unit before rounding and retains a held pin even with no matches', () => {
    const held = { ...pin, annual: null }
    const result = orderComparison(
      [{ ...first, annual: -1n, summer: -dollar - 1n }, second],
      held,
      'annual',
    )
    assert.deepEqual(result.picks?.annual, ['z'])
    assert.deepEqual(result.displayKeys, ['pin', 'z', 'a'])
    assert.deepEqual(result.comparableKeys, ['z', 'a'])
    assert.deepEqual(orderComparison([], held, 'annual').displayKeys, ['pin'])
    assert.equal(orderComparison([first], null, 'annual').picks, null)
  })
})
