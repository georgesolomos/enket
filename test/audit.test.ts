import test from 'node:test'
import assert from 'node:assert/strict'
import sample from '../audit/sample.json' with { type: 'json' }

const contract = (example: string) => sample.find(s => s.example === example)!.electricityContract

test('flat, demand and estimated wholesale prices share the same pricing model', () => {
  for (const name of ['flat', 'demand', 'wholesale']) {
    assert.equal(contract(name).pricingModel, 'SINGLE_RATE')
  }
  assert.equal(contract('demand').tariffPeriod[0].demandCharges.length, 2)
  assert.equal(contract('wholesale').tariffPeriod[0].singleRate.rates[0].unitPrice, '0.2161')
})

test('free windows have a daily volume cap and a paid tail', () => {
  for (const [name, cap, tail] of [['free-window', 24, '0.1787'], ['vpp', 50, '0.28']] as const) {
    const bands = contract(name).tariffPeriod[0].timeOfUseRates
    const free = bands.find(b => b.rates[0].unitPrice === '0.00')!
    assert.equal(free.period, 'P1D')
    assert.equal(free.rates[0].volume, cap)
    assert.equal(free.rates[1].unitPrice, tail)
    assert.equal(free.timeOfUse[0].startTime, '12:00')
    assert.equal(free.timeOfUse[0].endTime, '14:59')
  }
})

test('VPP structured feed-in entries omit the evening incentive', () => {
  const vpp = contract('vpp')
  assert.equal(vpp.incentiveCount, 5)
  assert.deepEqual(vpp.solarFeedInTariff.map(t => t.timeVaryingTariffs[0].rates[0].unitPrice),
    ['0.02', '0.00'])
})

test('Solar Savers splits a tier across two entries with annual periods', () => {
  const tiers = contract('tiered-export').solarFeedInTariff
  assert.deepEqual(tiers.map(t => t.singleTariff.period), ['P1Y', 'P1Y'])
  assert.equal(tiers[0].singleTariff.rates[0].volume, 8)
})
