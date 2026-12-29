import { it } from 'node:test'
import assert from 'node:assert/strict'
import { recurring, settings, at } from '../../test/fixtures/national.ts'
import { recurringCosts } from './recurring.ts'
import { aud } from './day.ts'
it('the same daily supply premium loses at zero export and wins with surplus', () => {
  const base = recurring()
  const premium = { ...base, supplyAUD: '1.10', directAUDPerKWh: '0.10' }
  function savings(exportLimitKW: number) {
    const s = settings({ exportLimitKW, solarYieldKWhPerKW: 6, battery: false })
    const cost = (r: typeof base) => recurringCosts(r, s, at.slice(0, 10), Date.parse(at)).annual!
    return aud(cost(base) - cost(premium))
  }
  assert.equal(savings(0), '-40.15')
  // 8 summer hours × 182 days, 6 winter hours × 183 days at 1 kW.
  assert.equal(savings(1), '113.09')
})
it('holds solar-dependent figures without site evidence', () => {
  const costs = recurringCosts(recurring(), settings(), at.slice(0, 10), Date.parse(at))
  assert.equal(costs.annual, null)
  assert.deepEqual(costs.summer.result.netAUD, { status: 'held', reasons: ['missing-solar-yield'] })
})
