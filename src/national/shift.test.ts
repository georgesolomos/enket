import { shiftPeriod } from './timeline.ts'
import { it } from 'node:test'
import assert from 'node:assert/strict'
import { identity, coast, settings } from '../../test/fixtures/national.ts'
import { shiftDay } from './shift.ts'
import type { Shift } from './terms.ts'

const r: Shift = {
  ...identity(coast, 'COMPONENT'),
  kind: 'shift',
  date: '2027-01-12',
  unit: 'KWH',
  clock: 'AEST',
  noon: '0.12',
  evening: '0.30',
  demandCharge: true,
}
it('moves only what fits in one hour and keeps demand outside energy costs', () => {
  const result = shiftDay(r, settings({ importLimitKW: 2 }))
  assert.equal(result.comparison?.noon.from, '13:00')
  assert.equal(result.comparison?.evening.from, '19:00')
  assert.equal(result.comparison?.noonAUD, '0.24')
  assert.equal(result.comparison?.eveningAUD, '0.6')
  assert.ok(result.holds.includes('demand-charge'))
  assert.equal(shiftDay(r, settings({ importLimitKW: 0 })).comparison, null)
})
it('keeps timing without inferring free energy from a zero with missing units', () => {
  const result = shiftDay({ ...r, unit: 'missing', noon: '0.00' }, settings())
  assert.equal(result.comparison?.noonAUD, null)
  assert.equal(result.comparison?.signal, 'lower-at-noon')
  assert.equal(shiftDay({ ...r, effectiveTo: '2027-01-12T00:00:00Z' }, settings()).comparison, null)
})

it('puts just the converted hours on the timeline with a demand warning', () => {
  const period = shiftPeriod(r, shiftDay(r, settings()))
  assert.deepEqual(
    period.bands.map((b) => [b.from, b.until, b.priceAUDPerKWh]),
    [
      ['13:00', '14:00', '0.12'],
      ['19:00', '20:00', '0.30'],
    ],
  )
  assert.ok(period.gaps.includes('demand-charge'))
})
