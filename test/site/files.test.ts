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
    text.replace('home-2', 'home-0'),
    text.replace('"home":', '"permission":true,"home":'),
    text.replace('"query":', '"offers":[],"query":'),
    ' '.repeat(1048577) + text,
  ]) {
    assert.throws(() => restore(input))
  }
})
it('upgrades both v1 bill files and keeps the direct zero separate from an unknown credit', () => {
  const bill = {
    name: 'Old',
    postcode: '0800',
    distributor: 'Local',
    supplyAUD: '1',
    usageAUDPerKWh: '0.30',
    peakAUDPerKWh: '0.50',
  }
  for (const solar of ['0', undefined]) {
    const old = { ...bill, directAUDPerKWh: solar }
    const stored = { ...JSON.parse(text), query: { ...query, manual: old } }
    for (const file of [
      { ...stored, schema: 'enket-home-1' },
      { ...stored, schema: 'enket-result-1', snapshot: 'a'.repeat(64), estimates: [] },
    ]) {
      const restored = restore(JSON.stringify(file))
      const m = restored.query.manual!
      assert.deepEqual(m.periods, {
        buy: [{ from: '16:00', until: '20:00', price: '0.50', days: 'daily' }],
        sell: [],
      })
      assert.equal(m.directAUDPerKWh, solar)
      const next = save(restored.query, restored.choice)
      assert.deepEqual(restore(next), restored)
      assert.throws(() => restore(next.replace('home-2', 'home-1')))
      assert.throws(() => restore(next.replace('"periods":', '"peakAUDPerKWh":"0.2","periods":')))
      assert.throws(() => restore(JSON.stringify({ ...file, schema: 'enket-home-2' })))
    }
  }
})
