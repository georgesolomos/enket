import assert from 'node:assert/strict'
import { it } from 'node:test'
import { input, candidates } from '../../examples/comparison.ts'
import { compareScenario } from './compare.ts'
import { incompatibleInputs } from './scenarios.ts'
it('rejects an overprecise terminal price even after another difference', () => {
  const c = compareScenario(input, candidates)
  assert.throws(
    () =>
      incompatibleInputs([
        c,
        { ...c, terminalValueAUDPerKWh: null },
        { ...c, terminalValueAUDPerKWh: '0.0000000000000000001' },
      ]),
    /terminal price/,
  )
})
