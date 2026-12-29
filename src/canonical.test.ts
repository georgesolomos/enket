import assert from 'node:assert/strict'
import { it } from 'node:test'
import { canonical } from './canonical.ts'

it('keeps scoped identity stable across object order while preserving list order', () => {
  const scope = { postcode: '2250', distributor: 'Ausgrid' }
  const expected = '[{"distributor":"Ausgrid","postcode":"2250"},"source"]'
  assert.equal(canonical([scope, 'source']), expected)
  assert.equal(canonical([{ distributor: 'Ausgrid', postcode: '2250' }, 'source']), expected)
  assert.notEqual(canonical(['source', scope]), expected)
})
