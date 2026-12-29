import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { resolveCredits, inspectCredit, observe } from './credits.ts'
import { createCorrection, versions } from '../../test/fixtures/pilot.ts'
import { input } from '../../test/fixtures/catalogue.ts'
import { area } from '../../test/fixtures/tariff.ts'

describe('A corrected market export credit', () => {
  for (const [price, status] of [
    ['0.010000000000000001', 'conflict'],
    ['0.01', 'retained'],
    ['0', 'conflict'],
  ] as const) {
    it('treats refreshed AUD ' + price + ' per kWh as ' + status, () => {
      const v = versions()[0]
      v.electricityContract.solarFeedInTariff[0]!.singleTariff.rates[0]!.unitPrice = price
      const review = inspectCredit(observe(input(v).capture, area), [createCorrection()])
      assert.equal(review.status, status)
      assert.equal(review.retailer.basis, 'corrected')
    })
  }
  it('flags an altered end separately from eligibility wording', () => {
    const v = versions()[0]
    const slot = v.electricityContract.solarFeedInTariff[0]!
    const check = () => inspectCredit(observe(input(v).capture, area), [createCorrection()]).status
    slot.endDate = '2027-01-01'
    assert.equal(check(), 'conflict')
    Object.assign(slot, { description: 'New customers only' })
    assert.equal(check(), 'held')
  })
})

for (const [index, payer] of ['retailer', 'government'].entries()) {
  it('separates missing, invalid and zero ' + payer + ' prices while preserving evidence', () => {
    const v = versions()[0]
    const slot = v.electricityContract.solarFeedInTariff[index]!
    const rate = slot.singleTariff.rates[0]!
    const check = () => {
      const o = observe(input(v).capture, area)
      const result = resolveCredits(o, [])
      assert.deepEqual(o.credits[index]?.raw, slot)
      return index === 0 ? result.retailer : result.government[0]!
    }
    const held = {
      basis: 'unresolved',
      reason: 'unsupported-' + payer,
      ...(index ? { scheme: 'PREMIUM' } : {}),
    }
    for (const unitPrice of ['-0.05', 0.05, null, 'free', '0.1234567890123456789']) {
      Object.assign(rate, { unitPrice })
      assert.deepEqual(check(), held)
    }
    Reflect.deleteProperty(rate, 'unitPrice')
    const missing = check()
    assert.ok('audPerKWh' in missing)
    assert.equal(missing.audPerKWh, null)
    rate.unitPrice = '0'
    const zero = check()
    assert.ok('audPerKWh' in zero)
    assert.equal(zero.audPerKWh, '0')
    slot.endDate = '2022-01-01'
    assert.deepEqual(check(), held)
    slot.endDate = 'invalid'
    assert.deepEqual(check(), held)
    Reflect.deleteProperty(slot, 'endDate')
    assert.deepEqual(check(), held)
  })
}
it('rejects duplicate targets inside one active decision', () => {
  const o = observe(input(versions()[0]).capture, area)
  const d = createCorrection()
  assert.throws(
    () => inspectCredit(o, [{ ...d, targets: [...d.targets, d.targets[0]!] }]),
    /Overlapping/,
  )
})

it('holds a near-zero extraction issue while keeping the other payer and a correction independent', () => {
  const v = versions()[0]
  v.electricityContract.solarFeedInTariff[0]!.singleTariff.rates[0]!.unitPrice = '0.00000001'
  const o = observe(input(v).capture, area)
  const result = resolveCredits(o, [])
  assert.equal(result.retailer.basis, 'unresolved')
  assert.deepEqual(result.government, [
    {
      scheme: 'PREMIUM',
      audPerKWh: '0.44',
      applies: { from: '2023-07-01', through: '2024-06-30' },
    },
  ])
  assert.equal(resolveCredits(o, [createCorrection()]).retailer.basis, 'corrected')
})
