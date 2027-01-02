import { amount, energy } from '../../site/format.ts'
import { it } from 'node:test'
import assert from 'node:assert/strict'
import { describeCost } from '../../site/ui/costs.ts'

it('keeps sub-cent charges and credits distinct from zero before rounding to AUD', () => {
  const show = (value: string) => describeCost({ status: 'indicative', value })
  assert.deepEqual(show('0'), { kind: 'cost', text: '$0.00', subCent: false })
  assert.deepEqual(show('-0.0001'), { kind: 'credit', text: 'Under 1¢', subCent: true })
  assert.deepEqual(show('0.0099'), { kind: 'cost', text: 'Under 1¢', subCent: true })
  assert.deepEqual(show('0.01'), { kind: 'cost', text: '$0.01', subCent: false })
  assert.deepEqual(show('-0.01'), { kind: 'credit', text: '−$0.01', subCent: false })
  assert.deepEqual(show('1217.354'), { kind: 'cost', text: '$1,217.35', subCent: false })
})

it('withholds an absent amount and retains the worker’s distinct reasons', () => {
  const missing = { kind: 'missing', reason: null }
  assert.deepEqual(describeCost(null), missing)
  assert.deepEqual(describeCost({ status: 'held', reasons: [] }), missing)
  for (const value of ['', '  ', 'Unknown', 'Infinity']) {
    assert.deepEqual(describeCost({ status: 'indicative', value }), missing)
  }
  assert.deepEqual(
    describeCost({ status: 'held', reasons: ['missing-supply', 'export-price', 'missing-supply'] }),
    {
      kind: 'missing',
      reason: 'Main daily supply charge missing · Confirm export credit and dates',
    },
  )
})

it('distinguishes unknown, zero, a small credit and a small charge', () => {
  assert.deepEqual(
    [null, '0', '-0.0001', '0.0001'].map((x) => amount(x)),
    ['Unknown', '$0.00', '−< $0.01', '< $0.01'],
  )
  assert.deepEqual([null, '0', '0.0002'].map(energy), ['Unknown', '0 kWh', '< 0.01 kWh'])
})
