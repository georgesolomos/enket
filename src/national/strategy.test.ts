import { it } from 'node:test'
import assert from 'node:assert/strict'
import { settings } from '../../test/fixtures/national.ts'
import { evaluateStrategy, dailyOrder } from './strategy.ts'
const rates = {
  dailyAUD: '1',
  middayAUDPerKWh: '0.2',
  eveningAUDPerKWh: '0.4',
  nightAUDPerKWh: '0.2',
}
it('limits the fixed refill independently of shifting appliances', () => {
  const s = settings({ importLimitKW: 2, reserveKWh: 26.3 }, { strategy: 'set-and-forget' })
  const day = evaluateStrategy(s, rates).day
  assert.equal(day.gridRefill?.selected, false)
  assert.equal(day.gridRefill.purchasesAUD, '4.434')
  for (const limit of [{ importLimitKW: 1.99 }, { reserveKWh: 26.31 }, { eveningKWh: 5.41 }]) {
    assert.equal(evaluateStrategy({ ...s, ...limit }, rates).day.gridRefill, null)
  }
  const small = evaluateStrategy({ ...s, eveningKWh: 2 }, rates).day
  assert.equal(small.moveAppliances.kWh, '2')
  assert.equal(small.moveAppliances.purchasesAUD, '2.6')
})

it('orders equal-looking daily amounts before rounding and omits an unpriced alternative', () => {
  const s = settings()
  const a = evaluateStrategy(s, rates)
  const b = evaluateStrategy(s, { ...rates, dailyAUD: '1.000000000000000001' })
  assert.equal(a.day.unchangedAUD, b.day.unchangedAUD)
  assert.deepEqual(
    dailyOrder([
      { key: 'b', exact: b.exact },
      { key: 'a', exact: a.exact },
      { key: 'missing', exact: evaluateStrategy(s, null).exact },
    ]).unchanged,
    ['a', 'b'],
  )
})

const indicative = 'indicative-including-supply-and-gst'
it('prices the feasible routines separately when 1 kW cannot cover the unchanged evening', () => {
  const { day, exact } = evaluateStrategy(settings({ importLimitKW: 1 }), rates)
  // 8 kWh exceeds 6 hours at 1 kW. Shifting 3 leaves 5 in the evening,
  // costing $1 + 5 × 20c + 5 × 40c + 4 × 20c.
  assert.equal(day.unchangedAUD, null)
  assert.equal(day.unchangedPriceBasis, 'held-import-limit')
  assert.equal(day.priceBasis, 'mixed')
  assert.equal(day.moveAppliances.kWh, '3')
  assert.equal(day.moveAppliances.purchasesAUD, '4.8')
  assert.equal(day.moveAppliances.priceBasis, indicative)
  assert.equal(day.gridRefill, null)
  // Six spare kWh displace 5.415 × 40c from the $5.40 unchanged arithmetic.
  assert.equal(day.spareSolar?.purchasesAUD, '3.234')
  assert.equal(day.spareSolar.priceBasis, indicative)
  assert.deepEqual(dailyOrder([{ key: 'timed', exact }]), { unchanged: [], shifted: ['timed'] })
})

it('withholds only the routines whose residual imports still exceed the limit', () => {
  const { day, exact } = evaluateStrategy(settings({ importLimitKW: 1, eveningKWh: 10 }), rates)
  assert.equal(day.moveAppliances.purchasesAUD, null)
  assert.equal(day.moveAppliances.priceBasis, 'held-import-limit')
  assert.equal(day.spareSolar?.purchasesAUD, '4.034')
  assert.equal(day.spareSolar.priceBasis, indicative)
  assert.deepEqual(dailyOrder([{ key: 'timed', exact }]), { unchanged: [], shifted: [] })
})

it('labels each attempted routine with the missing unit or import constraint', () => {
  const missing = evaluateStrategy(settings(), null).day
  const limited = evaluateStrategy(settings({ importLimitKW: 2, eveningKWh: 19 }), rates).day
  for (const [day, hold] of [
    [missing, 'held-missing-unit'],
    [limited, 'held-import-limit'],
  ] as const) {
    assert.equal(day.priceBasis, hold)
    assert.equal(day.unchangedPriceBasis, hold)
    for (const option of [day.moveAppliances, day.gridRefill, day.spareSolar]) {
      assert.ok(option)
      assert.equal(option.priceBasis, hold)
      assert.equal(option.purchasesAUD, null)
    }
  }
})

it('omits the paid or unpriced refill for a home using only free hours', () => {
  const s = settings({ freeCharging: 'only' })
  for (const price of [rates, null]) {
    const day = evaluateStrategy(s, price).day
    assert.equal(day.gridRefill, null)
    assert.ok(day.spareSolar)
    assert.equal(day.moveAppliances.kWh, '6')
  }
})

it('keeps four overnight kWh level across the cheaper seven hours and shoulders', () => {
  const prices = {
    ...rates,
    nightAUDPerKWh: '0.3',
    nightOption: { kind: '23–06' as const, price: '0.18' },
  }
  // $1 supply + $0.40 midday + $3.20 evening + (7 × 0.18 + 5 × 0.30) / 3.
  assert.equal(evaluateStrategy(settings(), prices).day.unchangedAUD, '5.52')
})

it('adds the daily fee separately and prices overnight excess only', () => {
  for (const [firstKWh, cost] of [
    [2, '5.9'],
    [4, '5.5'],
    [6, '5.5'],
  ] as const) {
    const prices = {
      ...rates,
      nightOption: { kind: 'included' as const, firstKWh, dailyFeeAUD: '0.9' },
    }
    assert.equal(evaluateStrategy(settings(), prices).day.unchangedAUD, cost)
  }
})
