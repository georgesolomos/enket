import { it } from 'node:test'
import assert from 'node:assert/strict'
import { settings } from '../../test/fixtures/national.ts'
import { strategyDay } from './strategy.ts'
const rates = {
  dailyAUD: '1',
  middayAUDPerKWh: '0.2',
  eveningAUDPerKWh: '0.4',
  nightAUDPerKWh: '0.2',
}
it('limits the fixed refill independently of shifting appliances', () => {
  const s = settings({ importLimitKW: 2, reserveKWh: 26.3 }, { strategy: 'set-and-forget' })
  const day = strategyDay(s, rates)
  assert.equal(day.gridRefill?.selected, false)
  assert.equal(day.gridRefill.purchasesAUD, '4.434')
  for (const limit of [{ importLimitKW: 1.99 }, { reserveKWh: 26.31 }, { eveningKWh: 5.41 }]) {
    assert.equal(strategyDay({ ...s, ...limit }, rates).gridRefill, null)
  }
  const small = strategyDay({ ...s, eveningKWh: 2 }, rates)
  assert.equal(small.moveAppliances.kWh, '2')
  assert.equal(small.moveAppliances.purchasesAUD, '2.6')
})
