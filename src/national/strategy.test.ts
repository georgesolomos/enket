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
