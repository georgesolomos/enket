import { it } from 'node:test'
import assert from 'node:assert/strict'
import { recurring, settings, at } from '../../test/fixtures/national.ts'
import { recurringCosts } from './recurring.ts'
import { exportCurve } from './crossover.ts'
it('requires 1.1 kWh of stored sales at 10 cents to offset 11 cents daily and loses that crossing at 0.3 kW', () => {
  const date = at.slice(0, 10)
  const base = { ...recurring(), directAUDPerKWh: '0' }
  const premium = { ...recurring(undefined, 'SELL'), directAUDPerKWh: '0', supplyAUD: '1.10' }
  premium.sale = { from: '18:00', until: '21:00', firstKWh: 2, first: '0.10', tail: '0.05' }
  function curve(exportLimitKW: number) {
    const s = settings({ solarYieldKWhPerKW: 6, exportLimitKW })
    const plan = (facts: ReturnType<typeof recurring>) => ({
      facts,
      costs: recurringCosts(facts, s, date, Date.parse(at)),
    })
    return exportCurve([plan(base), plan(premium)], 'summer', s, date)
  }
  const wide = curve(1),
    narrow = curve(0.3)
  assert.equal(wide.status, 'indicative')
  assert.equal(narrow.status, 'indicative')
  assert.deepEqual(wide.crossingsKWh, ['1.1'])
  assert.deepEqual(narrow.crossingsKWh, [])
  assert.deepEqual(curve(0), { status: 'held', reason: 'insufficient-surplus' })
})
