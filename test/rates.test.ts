import test from 'node:test'
import assert from 'node:assert/strict'
import { rateAt } from '../src/rates.ts'
import type { Rate } from '../src/model.ts'

const free: Rate = {
  window: { from: '12-01', through: '02-29', days: [1], startMinute: 660, endMinute: 840 },
  unitPrice: '0',
}
const at = { monthDay: '01-12', day: 1, minute: 660 } as const

test('free is distinct from missing, including at adjacent boundaries', () => {
  const paid = { window: { ...free.window, startMinute: 840, endMinute: 1440 }, unitPrice: '0.32' }
  assert.deepEqual(rateAt([free], at), { status: 'priced', rate: free })
  assert.deepEqual(rateAt([free, paid], { ...at, minute: 840 }), { status: 'priced', rate: paid })
  assert.deepEqual(rateAt([free], { ...at, minute: 659 }), { status: 'missing' })
})
test('annual wrap, weekday and season limits', () => {
  for (const monthDay of ['12-01', '02-29']) {
    assert.equal(rateAt([free], { ...at, monthDay }).status, 'priced')
  }
  assert.equal(rateAt([free], { ...at, monthDay: '06-01' }).status, 'missing')
  assert.equal(rateAt([free], { ...at, day: 2 }).status, 'missing')
})
test('overlapping rates require resolution', () => {
  assert.equal(rateAt([free, { ...free, unitPrice: '0.44' }], at).status, 'ambiguous')
})
