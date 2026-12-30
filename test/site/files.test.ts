import { it } from 'node:test'
import assert from 'node:assert/strict'
import { restore, save } from '../../site/files.ts'
import { request } from '../../src/national/request.ts'
import { createStaticCatalogue } from '../../src/national/snapshot.ts'
import { australianEdition } from '../fixtures/australia.ts'
import { offer } from '../helpers/australian-journeys.ts'
import { at } from '../fixtures/national.ts'

const query = request.parse({
  at,
  home: { postcode: '0800', solar: true, battery: true, exportLimitKW: 0 },
})
const text = save(query, 'Local')
it('preserves a leading zero and an explicit zero without granting access', () => {
  assert.deepEqual(restore(text), { query, choice: 'Local' })
})
it('recalculates the exact saved reference offline and ignores edited report prices', async () => {
  const files = await australianEdition()
  const catalogue = createStaticCatalogue(async (path) => {
    const body = files.get(path)
    assert.ok(body, 'Unexpected catalogue request')
    return body
  })
  await catalogue.refresh('5000')
  files.clear()
  const first = { at, home: { postcode: '5000', solar: true, battery: false } }
  const initial = catalogue.compare(first).result?.comparison
  assert.ok(initial)
  const current = offer(initial, 'BASE').facts.key
  const alternative = offer(initial, 'EXPORT').facts.key
  const selected = request.parse({ ...first, current })
  const report = JSON.parse(save(selected, undefined, catalogue.compare(selected)))
  assert.equal(report.schema, 'enket-result-2')
  const row = report.estimates.find((item: { key: string }) => item.key === alternative)
  assert.ok(row)
  row.annualAUD = '999999'
  for (const file of [save(selected, undefined), JSON.stringify(report)]) {
    const saved = restore(file)
    assert.deepEqual(saved.query, selected)
    const reference = catalogue.compare(saved.query, saved.choice).result?.comparison.reference
    assert.equal(reference?.status, 'indicative')
    assert.equal(reference.savingsAUD[alternative], '586.0905824')
  }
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

it('drops retired search terms from restored files while retaining exact reference and order', () => {
  const saved = { ...query, sort: 'winter' as const, current: 'a'.repeat(64), descending: true }
  const old = { ...JSON.parse(text), query: { ...saved, search: 'retired plan' } }
  assert.deepEqual(restore(JSON.stringify(old)).query, saved)
  assert.deepEqual(restore(save({ ...saved, search: 'old' }, undefined)).query, saved)
})
