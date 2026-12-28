import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { inspectCredit, observe } from './credits.ts'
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
