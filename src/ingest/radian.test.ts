import assert from 'node:assert/strict'
import { it } from 'node:test'
import { radian } from '../../test/fixtures/offers/radian.ts'
import { input } from '../../test/fixtures/catalogue.ts'
import { parseDetail } from './source.ts'
import { radianTerms } from './radian.ts'
it('requires a positive supported weekend excess price', () => {
  const v = radian()
  const rates = v.electricityContract.tariffPeriod[0]!.timeOfUseRates.find(
    (b) => b.rates.length === 2,
  )!.rates
  for (const unitPrice of ['0', '-0.1', '0.1234567890123456789']) {
    rates[1]!.unitPrice = unitPrice
    const { capture } = input(v)
    assert.throws(
      () => radianTerms(parseDetail(capture.raw, capture.listing), false),
      /Unreviewed Radian/,
    )
  }
})
