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
it('requires an applicable credit only for a home selling solar', () => {
  const r = recurring()
  const cost = (exportLimitKW: number) =>
    recurringCosts(
      r,
      settings({ solarYieldKWhPerKW: 6, exportLimitKW }),
      '2026-12-29',
      Date.parse(at),
    )
  r.creditDates = null
  assert.ok(cost(10).holds.has('export-price'))
  assert.equal(cost(0).summer.result.creditAUD, '0')
  r.creditDates = { from: '2026-12-29', through: '2026-12-29' }
  assert.ok(cost(10).holds.has('retailer-end'))
  assert.equal(cost(0).holds.size, 0)
  r.expiresAt = '2027-01-01T00:00:00Z'
  assert.ok(cost(0).holds.has('review-end'))
})

it('retains every applicable hold and the house action when equipment is absent', () => {
  const r = recurring()
  r.requires = ['solar']
  r.supplyAUD = null
  r.controlledLoad = true
  const costs = recurringCosts(r, settings({ solar: false }), '2026-12-29', Date.parse(at))
  assert.equal(costs.annual, null)
  assert.deepEqual(costs.holds, new Set(['equipment', 'missing-supply', 'controlled-load']))
  for (const season of [costs.summer, costs.winter]) {
    assert.equal(season.net, null)
    assert.deepEqual(season.result.netAUD, {
      status: 'held',
      reasons: ['equipment', 'missing-supply'],
    })
  }
  assert.equal(costs.summer.result.freeHouseKWh, '4')
})
