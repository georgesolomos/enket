import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { contract } from '../../fixtures/audit.ts'

describe('Reduced retailer evidence', () => {
  it('flat, demand and estimated wholesale prices share the same pricing model', () => {
    for (const name of ['flat', 'demand', 'wholesale']) {
      assert.equal(contract(name).pricingModel, 'SINGLE_RATE')
    }
    const [demand] = contract('demand').tariffPeriod
    assert.ok(demand && 'demandCharges' in demand)
    assert.equal(demand.demandCharges.length, 2)
    const [wholesale] = contract('wholesale').tariffPeriod
    assert.ok(wholesale && 'singleRate' in wholesale)
    assert.equal(wholesale.singleRate.rates[0]?.unitPrice, '0.2161')
  })

  it('free windows have a daily volume cap and a paid tail', () => {
    for (const [name, cap, tail] of [
      ['free-window', 24, '0.1787'],
      ['vpp', 50, '0.28'],
    ] as const) {
      const [period] = contract(name).tariffPeriod
      assert.ok(period && 'timeOfUseRates' in period)
      const free = period.timeOfUseRates.find((b) => b.rates[0]?.unitPrice === '0.00')
      assert.ok(free)
      assert.equal(free.period, 'P1D')
      const [first, excess] = free.rates
      assert.ok(first && 'volume' in first)
      assert.equal(first.volume, cap)
      assert.equal(excess?.unitPrice, tail)
      assert.equal(free.timeOfUse[0]?.startTime, '12:00')
      assert.equal(free.timeOfUse[0]?.endTime, '14:59')
    }
  })

  it('VPP structured feed-in entries omit the evening incentive', () => {
    const vpp = contract('vpp')
    assert.equal(vpp.incentiveCount, 5)
    const prices = vpp.solarFeedInTariff.map((t) => {
      assert.ok('timeVaryingTariffs' in t)
      return t.timeVaryingTariffs[0]?.rates[0]?.unitPrice
    })
    assert.deepEqual(prices, ['0.02', '0.00'])
  })

  it('Solar Savers splits a tier across two entries with annual periods', () => {
    const tiers = contract('tiered-export').solarFeedInTariff.map((t) => {
      assert.ok('singleTariff' in t)
      return t.singleTariff
    })
    assert.deepEqual(
      tiers.map((t) => t.period),
      ['P1Y', 'P1Y'],
    )
    const first = tiers[0]?.rates[0]
    assert.ok(first && 'volume' in first)
    assert.equal(first.volume, 8)
  })
})
