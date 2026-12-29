import assert from 'node:assert/strict'
import { it } from 'node:test'
import { evMax } from '../../test/fixtures/offers/evmax.ts'
import { input } from '../../test/fixtures/catalogue.ts'
import { area } from '../../test/fixtures/tariff.ts'
import { observe } from './credits.ts'
import { evMaxTerms } from './evmax.ts'
it('keeps complementary hours but holds inverted eligibility dates', () => {
  const v = evMax()
  for (const entry of v.electricityContract.solarFeedInTariff) entry.endDate = '2025-01-01'
  const result = evMaxTerms(observe(input(v).capture, area))
  assert.equal(result.retailer.applies, null)
  assert.equal(result.retailer.from, '16:00')
})
