import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { example, request } from './day.ts'
import { strategyDay } from './strategy-day.ts'

const home = example(
  request.parse({
    at: '2026-12-29T00:00:00Z',
    home: { postcode: '6000', solar: true, battery: true },
  }),
)
const flat = {
  dailyAUD: '1',
  middayAUDPerKWh: '0.30',
  eveningAUDPerKWh: '0.30',
  nightAUDPerKWh: '0.30',
}
describe('Moving 6 kWh of evening load', () => {
  it('keeps a flat-rate bill unchanged for appliances but buys an extra 585 Wh through storage', () => {
    const day = strategyDay(home, flat)
    assert.equal(day.unchangedAUD, '5.2')
    assert.equal(day.moveAppliances.purchasesAUD, '5.2')
    assert.equal(day.gridRefill?.purchasesAUD, '5.3755')
    assert.equal(day.spareSolar?.purchasesAUD, '3.5755')
    assert.equal(day.spareSolar?.forgoneCreditAUD, null)
  })
  it('retains useful energy without inventing a price or overriding a grid veto', () => {
    const day = strategyDay({ ...home, gridCharging: 'decline' }, null)
    assert.equal(day.gridRefill, null)
    assert.equal(day.spareSolar?.deliveredKWh, '5.415')
    assert.equal(day.spareSolar?.purchasesAUD, null)
    assert.equal(day.moveAppliances.purchasesAUD, null)
  })
  for (const [usableKWh, inverterOperatingKW, fits] of [
    [7.69, 2, false],
    [7.7, 2, true],
    [7.71, 2.01, true],
    [8, 1.99, false],
  ] as const)
    it(
      'checks reserve and power at ' + usableKWh + ' kWh and ' + inverterOperatingKW + ' kW',
      () => {
        const day = strategyDay({ ...home, usableKWh, inverterOperatingKW }, flat)
        assert.equal(!!day.gridRefill, fits)
        assert.equal(!!day.spareSolar, fits)
      },
    )
})
