import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createHome } from '../../test/fixtures/home.ts'
import { kWh } from './day.ts'
import { reference } from './reference.ts'

const current = 'a'.repeat(64)
const q = { home: createHome(), current }
const catalogue = { postcode: '5000', versions: [{ key: current }] }
// One AUD in exact household cost units, before presentation rounding.
const dollar = kWh * 10n ** 19n

function priced(key: string, annual: bigint, value: string) {
  return { annual, result: { facts: { key }, annualAUD: { status: 'indicative' as const, value } } }
}

function held(key: string) {
  const annualAUD = { status: 'held' as const, reasons: ['missing-supply', 'retailer-end'] }
  return { annual: null, result: { facts: { key }, annualAUD } }
}

describe('Annual savings against the exact current version', () => {
  it('treats zero as a price, keeps both signs and ties and omits held costs and the pin', () => {
    const rows = [
      priced('credit', -dollar, '-1'),
      held('unknown'),
      priced(current, 0n, '0'),
      priced('same', 0n, '0'),
      priced('dearer', 2n * dollar, '2'),
    ]
    assert.deepEqual(reference(q, catalogue, rows), {
      key: current,
      status: 'indicative',
      annualAUD: '0',
      savingsAUD: { credit: '1', same: '0', dearer: '-2' },
    })
  })

  it('subtracts exact costs even when both annual amounts display as one dollar', () => {
    const fraction = (4n * dollar) / 10n ** 13n
    const r = reference(q, catalogue, [
      priced(current, dollar - fraction, '1'),
      priced('other', dollar + fraction, '1'),
    ])
    assert.equal(r?.status, 'indicative')
    assert.deepEqual(r.savingsAUD, { other: '-0.000000000001' })
  })

  it('keeps all reasons for a held pin even when a separate circuit also prevents comparison', () => {
    const r = reference({ ...q, circuit: 'yes' }, catalogue, [
      held(current),
      priced('other', 0n, '0'),
    ])
    assert.deepEqual(r, {
      key: current,
      status: 'held',
      reasons: ['missing-supply', 'retailer-end'],
    })
  })
})
