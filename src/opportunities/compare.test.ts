import assert from 'node:assert/strict'
import { it } from 'node:test'
import { day } from '../../examples/billing.ts'
import { plan, assumptions, household, winter, demand } from '../../examples/opportunities.ts'
import { assessDay } from './day.ts'
import { compareShortfall } from './compare.ts'
it('distinguishes no free minutes from an incomplete schedule without assuming an allowance', () => {
  const offer = structuredClone(plan)
  const bands = offer.interpretation.imports.bands
  bands[1]!.rates[0]!.unitPrice = '0.4'
  const assess = () =>
    assessDay(
      offer,
      household,
      day,
      { ...assumptions, charge: { ...assumptions.charge, dailyWh: null } },
      { ...winter, charge: { ...winter.charge, houseImportW: null } },
    )
  const later = { ...demand, alternativeWindowAUDPerKWh: '0.30' }
  const result = compareShortfall(assess(), later)
  assert.equal(result.status, 'compared')
  assert.equal(result.directSavingAUD, '0')
  assert.equal(result.advantageAtBoundAUD, '-0.4')
  bands[1]!.rates[0]!.unitPrice = '0'
  bands.pop()
  const held = assess()
  assert.deepEqual(held.alternatives?.charge.windows, [])
  assert.equal(held.alternatives?.export.minutes, 240)
  assert.equal(compareShortfall(held, later).status, 'needs-confirmation')
})
