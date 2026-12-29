import assert from 'node:assert/strict'
import { it } from 'node:test'
import { householdRates, rateDraft } from '../../site/ui/household.ts'
import { coast, recurring, strategy } from '../fixtures/national.ts'
import type { Recurring } from '../../src/national/terms.ts'

const supply = { ...coast, solar: true }
const blank = {
  name: 'My plan',
  supplyAUD: '',
  usageAUDPerKWh: '',
  peakAUDPerKWh: '',
  directAUDPerKWh: '',
}
const bill = { ...coast, name: 'My bill', supplyAUD: '0', usageAUDPerKWh: '0.30000001' }
const ordinary = {
  unit: 'KWH',
  midday: '0.30',
  peak: '0.40',
  night: '0.30',
  shoulder: '0.30',
  window: null,
} as const
function plan(changes: Partial<Recurring> = {}) {
  const facts: Recurring = {
    ...recurring(),
    imports: { ...ordinary },
    purchaseGST: 'included',
    supplyAUD: '1.2345',
    creditDates: 'revision',
    directAUDPerKWh: '0.05',
    ...changes,
  }
  return { facts, status: 'conditional' as const, label: 'Simple' }
}

it('keeps unknown exports and inherited evening rates separate from explicit zeroes', () => {
  const draft = {
    ...blank,
    name: ' My bill ',
    supplyAUD: '0',
    usageAUDPerKWh: ' 0.30000001 ',
    peakAUDPerKWh: ' ',
    directAUDPerKWh: ' ',
  }
  assert.deepEqual(householdRates(draft, supply).data, {
    ...bill,
    peakAUDPerKWh: undefined,
    directAUDPerKWh: undefined,
  })
  assert.deepEqual(
    householdRates({ ...draft, peakAUDPerKWh: '0.45', directAUDPerKWh: '0' }, supply).data,
    { ...bill, peakAUDPerKWh: '0.45', directAUDPerKWh: '0' },
  )
})

it('rejects unsupported prices and blank names before replacing the reference', () => {
  const draft = rateDraft(supply, bill)
  for (const edit of [
    { name: ' ' },
    { name: 'a'.repeat(151) },
    { supplyAUD: '' },
    { supplyAUD: '10000' },
    { supplyAUD: '-1' },
    { usageAUDPerKWh: '0.00' },
    { usageAUDPerKWh: '0.123456789' },
    { usageAUDPerKWh: '1e-2' },
    { peakAUDPerKWh: '0' },
    { directAUDPerKWh: '-0.01' },
  ])
    assert.equal(householdRates({ ...draft, ...edit }, supply).success, false)
})

it('copies simple GST-inclusive prices without rounding or extending a dated credit', () => {
  const expected = {
    name: 'Simple',
    supplyAUD: '1.2345',
    usageAUDPerKWh: '0.30',
    peakAUDPerKWh: '0.40',
    directAUDPerKWh: '0.05',
  }
  assert.deepEqual(rateDraft(supply, plan()), expected)
  assert.deepEqual(
    rateDraft(
      supply,
      plan({ supplyAUD: null, creditDates: { from: '2026-01-01', through: '2026-12-31' } }),
    ),
    { ...expected, supplyAUD: '', directAUDPerKWh: '' },
  )
  assert.equal(rateDraft(supply, plan({ directAUDPerKWh: '0' })).directAUDPerKWh, '0')
  assert.equal(rateDraft(supply, plan({ supplyAUD: '1.234567891' })).supplyAUD, '')
})

it('never flattens a special window, different night or shoulder price, or incentive', () => {
  for (const changes of [
    { imports: recurring().imports },
    { imports: null, importHold: 'subscription' as const },
    { imports: { ...ordinary, night: '0.20' } },
    { imports: { ...ordinary, shoulder: '0.29' } },
    { imports: { ...ordinary, peak: '0.401234567' } },
    { purchaseGST: 'add-10-percent' as const },
    { controlledLoad: true },
    { payment: { onTime: 3, debit: 0 } },
    { reward: { noEveningImportsAUD: '1', examplePercent: 20 } },
    {
      sale: {
        from: '18:00' as const,
        until: '21:00' as const,
        firstKWh: 5,
        first: '0.26',
        tail: '0.04',
      },
    },
  ])
    assert.deepEqual(rateDraft(supply, plan(changes)), blank)
  assert.deepEqual(rateDraft(supply, { ...plan(), status: 'review-inactive' }), blank)
  assert.deepEqual(rateDraft(supply, { ...plan(), facts: strategy() }), blank)
})

it('leaves a moved or missing reference blank and preserves only a household’s own hidden credit', () => {
  const existing = { ...bill, directAUDPerKWh: '0.07' }
  assert.deepEqual(rateDraft(supply), blank)
  for (const moved of [
    { ...supply, postcode: '5000' },
    { ...supply, distributor: 'Other' },
  ]) {
    assert.deepEqual(rateDraft(moved, existing), blank)
    assert.deepEqual(rateDraft(moved, plan()), blank)
  }
  const noSolar = { ...supply, solar: false }
  assert.equal(rateDraft(noSolar, plan()).directAUDPerKWh, '')
  assert.equal(householdRates(rateDraft(noSolar, existing), noSolar).data?.directAUDPerKWh, '0.07')
})
