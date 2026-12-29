import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { fixedDetail } from '../test/fixtures/detail.ts'
import { normalise } from './offer.ts'

describe('Supply evidence and additional metering charges', () => {
  it('keeps an explicit zero supply charge distinct from a missing one', () => {
    const d = fixedDetail()
    const period = d.electricityContract.tariffPeriod[0]!
    period['dailySupplyChargeType'] = 'SINGLE'
    const missing = normalise(d)
    assert.equal(missing.supply[0]?.dailyAUD, null)
    assert.ok(missing.blockers.some((b) => b.affects === 'supply'))

    period['dailySupplyCharge'] = '0.00'
    const free = normalise(d)
    assert.equal(free.supply[0]?.dailyAUD, '0.00')
    assert.ok(!free.blockers.some((b) => b.affects === 'supply'))
  })

  it('holds the total for separate metering charges while preserving the published supply price', () => {
    const d = fixedDetail()
    Object.assign(d.electricityContract.tariffPeriod[0]!, {
      dailySupplyChargeType: 'SINGLE',
      dailySupplyCharge: '1.035',
    })
    d['meteringCharges'] = [{ amount: '0.10' }]
    const result = normalise(d)
    assert.equal(result.supply[0]?.dailyAUD, '1.035')
    assert.deepEqual(
      result.blockers.filter((b) => b.affects === 'total').map((b) => b.path),
      ['/meteringCharges'],
    )
  })
})

it('keeps a declared but empty metering list unresolved pending evidence', () => {
  const d = fixedDetail()
  d['meteringCharges'] = []
  assert.ok(
    normalise(d).blockers.some((b) => b.path === '/meteringCharges' && b.affects === 'total'),
  )
})
