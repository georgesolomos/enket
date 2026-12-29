import assert from 'node:assert/strict'
import { it } from 'node:test'
import { household } from '../../examples/opportunities.ts'
import { scenarios } from '../../examples/dispatch.ts'
import { profile } from '../profile.ts'
import { createPlant } from './flows.ts'
it('requires known inverter and import limits', () => {
  for (const key of ['totalInverterW', 'importLimitW']) {
    const home = profile.parse({ ...household, site: { ...household.site, [key]: null } })
    assert.throws(() => createPlant(home, scenarios[0]!), /site limit/)
  }
})
it('rejects conflicting controls before moving energy', () => {
  const plant = createPlant(profile.parse(household), scenarios[0]!)
  const mode = { target: 5000, keep: 2000, cheapWh: 1000, sellWh: 1000, priorityWh: 1000 }
  assert.throws(() => plant.step(0, 0, mode), /Conflicting/)
  assert.throws(() => plant.step(-1, 0, { ...mode, keep: null }), /Invalid plant flow/)
  assert.throws(
    () => plant.step(0, 0, { ...mode, keep: null, cheapWh: -1 }),
    /Invalid interval allowance/,
  )
  assert.equal(plant.finish().delta, 0n)
})
