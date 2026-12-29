import { it } from 'node:test'
import assert from 'node:assert/strict'
import { restore, save } from '../../site/files.ts'
import { request } from '../../src/national/request.ts'
import { at } from '../fixtures/national.ts'

const query = request.parse({
  at,
  home: { postcode: '0800', solar: true, battery: true, exportLimitKW: 0 },
})
const text = save(query, 'Local')
it('preserves a leading zero and an explicit zero without granting access', () => {
  assert.deepEqual(restore(text), { query, choice: 'Local' })
})
it('rejects old units, unknown settings and offers inside a household file', () => {
  for (const input of [
    text.replace('kWh', 'Wh'),
    text.replace('home-1', 'home-0'),
    text.replace('"home":', '"permission":true,"home":'),
    text.replace('"query":', '"offers":[],"query":'),
    ' '.repeat(1048577) + text,
  ]) {
    assert.throws(() => restore(input))
  }
})
