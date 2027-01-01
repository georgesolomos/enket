import { it } from 'node:test'
import assert from 'node:assert/strict'
import { needsSuggestions, suggestions } from '../../site/ui/suggestions.ts'

const offer = (endpoint: string, ...effort: string[]) => ({
  facts: { endpoint },
  winter: { effort },
})

it('keeps a small list together, then limits large selections to twelve and two per retailer', () => {
  assert.equal(needsSuggestions(12), false)
  assert.equal(needsSuggestions(13), true)
  const comparableKeys = Array.from({ length: 20 }, (_, i) => String(i))
  const versions = Object.fromEntries(comparableKeys.map((k) => [k, offer(k)]))
  versions['1'] = versions['2'] = versions['0']!
  const selected = suggestions({ comparableKeys, summerPick: '18', winterPick: '19' }, versions)
  assert.deepEqual([...selected], ['0', '18', '19', '1', '3', '4', '5', '6', '7', '8', '9', '10'])
})

it('reserves room for actions the home can use and ignores cheaper-looking blocked rows', () => {
  const comparableKeys = Array.from({ length: 15 }, (_, i) => String(i))
  const versions = Object.fromEntries(comparableKeys.map((k) => [k, offer(k)]))
  versions['14'] = offer('14', 'stored-sale')
  versions['13'] = offer('13', 'free-refill')
  versions['blocked'] = offer('other', 'paid-refill')
  const picks = { comparableKeys, summerPick: '0', winterPick: '0' }
  assert.deepEqual(
    [...suggestions(picks, versions)],
    ['0', '13', '14', '1', '2', '3', '4', '5', '6', '7', '8', '9'],
  )
  versions['14'] = offer('14')
  assert.equal(suggestions(picks, versions).has('14'), false)
  assert.equal(
    suggestions({ ...picks, comparableKeys: [], summerPick: null, winterPick: null }, versions)
      .size,
    0,
  )
})
