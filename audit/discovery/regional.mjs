// Replay only. Compare trusted pins with the original response and listing.
// Never regenerate review authority from the archive.
import assert from 'node:assert/strict'
import { observe } from '../../src/ingest/credits.ts'
import { hash, canonical } from '../../src/ingest/store.ts'
import { regionalReviews } from '../../src/home/regional-reviews.ts'
import { discoveryCaptures } from './captures.mjs'

import { regionalLocations } from '../../src/home/regions.ts'
import { catalogue } from './catalogue.mjs'
const { offers } = catalogue()
for (const [postcode, expected] of Object.entries(regionalLocations)) {
  const candidates = offers.filter(
    ({ geography: g }) =>
      g.includedPostcodes.includes(postcode) && !g.excludedPostcodes?.includes(postcode),
  )
  assert.deepEqual(new Set(candidates.flatMap((p) => p.geography.distributors)), new Set(expected))
}
const rows = discoveryCaptures(offers)
for (const review of regionalReviews) {
  const { endpoint, planId, distributor, lastUpdated, sha256, window } = review
  const { capture, offer } = rows.find(
    ({ capture: c }) => c.endpoint === endpoint && c.listing.planId === planId,
  )
  assert.equal(capture.sha256, sha256)
  for (const [postcode, key] of Object.entries(review.keys)) {
    const { scope, availability, detail } = observe(capture, { distributor, postcode })
    assert.equal(hash(canonical([scope, sha256])), key)
    assert.equal(scope.lastUpdated, lastUpdated)
    assert.equal(detail.type, review.offerType)
    assert.deepEqual(availability, {
      effectiveFrom: review.effectiveFrom,
      effectiveTo: review.effectiveTo,
    })
    assert.deepEqual(offer.constraints.distributors, [distributor])
    assert.deepEqual(offer.constraints.meterTypes, review.meterTypes)
    const e = detail.electricityContract
    assert.equal(e.timeZone, review.listedClock)
    assert.equal(e.controlledLoad, undefined)
    assert.equal(e.solarFeedInTariff.length, 1)
    const [credit] = e.solarFeedInTariff
    assert.equal(credit.payerType, 'RETAILER')
    assert.equal(credit.startDate ?? null, review.exportDates?.from ?? null)
    assert.equal(credit.endDate ?? null, review.exportDates?.through ?? null)
    const prices = credit.singleTariff ? [credit.singleTariff] : credit.timeVaryingTariffs
    for (const block of prices) assert.equal(block.rates[0].unitPrice, review.listedExportUnitPrice)
    if (review.exportAUDPerKWh !== null) {
      assert.deepEqual(credit.singleTariff.rates, [
        { unitPrice: review.exportAUDPerKWh, measureUnit: 'KWH' },
      ])
    } else if (review.basis === 'disputed') {
      assert.deepEqual(
        credit.timeVaryingTariffs.map((t) => t.rates),
        Array(3).fill([{ unitPrice: '0.000001' }]),
      )
    } else assert.deepEqual(credit.singleTariff.rates, [{ unitPrice: '0.01' }])
  }
  const periods = offer.detail.electricityContract.tariffPeriod
  assert.equal(periods.length, review.seasons.length)
  assert.equal(
    offer.interpretation.freeImport.length,
    review.basis === 'disputed' ? 0 : periods.length,
  )
  for (const season of review.seasons) {
    const period = periods.find((t) => t.startDate === season.from && t.endDate === season.through)
    const tier = period.timeOfUseRates.find((r) => r.rates[0].volume === window.volume)
    assert.equal(tier.period, window.period)
    assert.equal(tier.rates[0].measureUnit ?? null, window.unit)
    assert.equal(tier.rates[0].unitPrice, window.unitPrice)
    assert.equal(tier.timeOfUse.length, 1)
    const [hours] = tier.timeOfUse
    assert.deepEqual([...hours.days].sort(), ['FRI', 'MON', 'SAT', 'SUN', 'THU', 'TUE', 'WED'])
    assert.equal(hours.startTime, season.start ?? window.from)
    assert.equal(hours.endTime, window.sourceEnd)
    assert.ok(
      period.timeOfUseRates.some((r) => r.timeOfUse.some((w) => w.startTime === window.until)),
    )
  }
}
console.log('Verified regional reviews:', regionalReviews.length)
