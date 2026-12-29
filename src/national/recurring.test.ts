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

it('preserves usage and exports but withholds the discount and net without supply', () => {
  const r = recurring()
  r.supplyAUD = null
  r.payment = { onTime: 5, debit: 5 }
  const costs = recurringCosts(
    r,
    settings({ solar: false, battery: false }),
    '2026-12-29',
    Date.parse(at),
  )
  assert.deepEqual(costs.holds, new Set(['missing-supply']))
  const day = costs.summer.result
  assert.equal(day.purchasesAUD, '4.4')
  assert.equal(day.paymentDiscountAUD, null)
  assert.equal(day.creditAUD, '0')
  assert.equal(costs.annual, null)
})

it('discounts both supply and usage only when the payment conditions are met', () => {
  const r = recurring()
  r.payment = { onTime: 5, debit: 10 }
  // $1 supply and $4 usage plus 10% GST. Debit requires on-time payment.
  for (const [payOnTime, directDebit, discount, net] of [
    [true, true, '0.825', '4.675'],
    [true, false, '0.275', '5.225'],
    [false, true, '0', '5.5'],
    [false, false, '0', '5.5'],
  ] as const) {
    const s = settings({ solar: false, battery: false }, { payment: { payOnTime, directDebit } })
    const day = recurringCosts(r, s, '2026-12-29', Date.parse(at)).summer.result
    assert.equal(day.paymentDiscountAUD, discount)
    assert.deepEqual(day.netAUD, { status: 'indicative', value: net })
  }
})

it('requires the full year of general supply but keeps both example days', () => {
  const r = recurring()
  const s = settings({ solar: false, battery: false })
  const costs = () => recurringCosts(r, s, '2026-12-29', Date.parse(at))
  r.effectiveTo = '2027-12-29T04:00:00Z'
  assert.equal(aud(costs().annual!), '2007.5')
  r.effectiveTo = '2027-12-29T03:59:59.999Z'
  assert.deepEqual(costs().holds, new Set(['offer-end']))
  r.controlledLoad = true
  const held = costs()
  assert.deepEqual(held.holds, new Set(['controlled-load', 'offer-end']))
  assert.equal(held.annual, null)
  for (const season of [held.summer, held.winter]) {
    assert.deepEqual(season.result.netAUD, { status: 'indicative', value: '5.5' })
  }
})
