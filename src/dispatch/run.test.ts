import assert from 'node:assert/strict'
import { it } from 'node:test'
import { scenarios } from '../../examples/dispatch.ts'
import { terminalComparison } from './run.ts'
it('values a half kWh carried forward before rounding the net bill', () => {
  const trace = scenarios[0]!
  const finish = { delta: 1000n, scale: 2n }
  const value = (s: typeof trace) => terminalComparison(s, finish, 1004n, 1000n)
  assert.equal(value(trace).comparisonAUD, '0.88')
  const { terminalValueAUDPerKWh: _, ...unvalued } = trace
  assert.throws(() => value(unvalued), /Missing terminal price/)
  assert.throws(
    () => value({ ...trace, terminalValueAUDPerKWh: '0.1234567890123456789' }),
    /precision/,
  )
})
