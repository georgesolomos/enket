import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createRequest } from '../../test/fixtures/home.ts'
import { example, request } from './day.ts'
import { storedSaleHold, surplusKWh } from './surplus.ts'

describe('Selling a spare solar kWh', () => {
  const two = { sampleAUDPerKWh: '0.02' }
  const terms = { remainingWh: 15000, firstAUDPerKWh: '0.35', tailAUDPerKWh: '0.10' }

  it('the same net surplus sold now or after losses gives two independent conditional credits', () => {
    assert.deepEqual(surplusKWh('0.02', two), {
      directPermission: 'unknown',
      storedPermission: 'unknown',
      directKWh: '1',
      storedExportKWh: '0.9025',
      directCreditAUD: '0.02',
      storedCreditAUD: '0.01805',
      shiftGainAUD: '-0.00195',
    })
    assert.equal(surplusKWh('0.01805', two).shiftGainAUD, '0')
    assert.equal(surplusKWh('0.018049999999', two).shiftGainAUD, '0.000000000001')
    assert.equal(surplusKWh('0.018050000001', two).shiftGainAUD, '-0.000000000001')
    assert.equal(surplusKWh('0', two).shiftGainAUD, '0.01805')
    assert.equal(surplusKWh('0.02', { sampleAUDPerKWh: '0' }).shiftGainAUD, '-0.02')
  })

  it('unknowns hold only the affected route or the part of a tier actually used', () => {
    const missing = surplusKWh(null, two)
    assert.equal(missing.directCreditAUD, null)
    assert.equal(missing.storedCreditAUD, '0.01805')
    assert.equal(missing.shiftGainAUD, null)
    const direct = surplusKWh('0.02', null)
    assert.equal(direct.directCreditAUD, '0.02')
    assert.equal(direct.storedCreditAUD, null)
    assert.equal(direct.shiftGainAUD, null)
    const noTail = { ...terms, tailAUDPerKWh: null }
    assert.equal(surplusKWh('0', { ...noTail, remainingWh: 903 }).shiftGainAUD, '0.315875')
    assert.equal(surplusKWh('0', { ...noTail, remainingWh: 902 }).shiftGainAUD, null)
    const noFirst = { ...terms, firstAUDPerKWh: null }
    assert.equal(surplusKWh('0', { ...noFirst, remainingWh: 1 }).shiftGainAUD, null)
    assert.equal(surplusKWh('0', { ...noFirst, remainingWh: 0 }).shiftGainAUD, '0.09025')
    assert.throws(() => surplusKWh('0', { ...terms, remainingWh: -1 }))
    assert.throws(() => surplusKWh('0', { ...terms, remainingWh: 0.5 }))
    assert.throws(() => surplusKWh('0', { sampleAUDPerKWh: '-0.1' }))
    assert.throws(() => surplusKWh('', two))
  })
})

describe('Storing one spare solar kWh for later export', () => {
  for (const [usableKWh, hold] of [
    [2.94, 'reserve'],
    [2.95, null],
  ] as const) {
    it(`needs 950 Wh above reserve with a ${usableKWh} kWh battery`, () => {
      const q = request.parse(
        createRequest({ home: { solarKW: 10, usableKWh }, storedSales: 'allow' }),
      )
      assert.equal(storedSaleHold(example(q)), hold)
    })
  }

  it('keeps an explicit veto ahead of strategy and physical constraints', () => {
    const q = request.parse(
      createRequest({
        home: { solarKW: 10, usableKWh: 2 },
        strategy: 'set-and-forget',
        storedSales: 'decline',
      }),
    )
    assert.equal(storedSaleHold(example(q)), 'declined')
    assert.equal(storedSaleHold(example({ ...q, storedSales: 'allow' })), 'set-and-forget')
  })
})
