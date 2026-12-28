// Replay only. Compare trusted pins with the original response and listing.
// Never regenerate review authority from the archive.
import assert from 'node:assert/strict'
import { observe } from '../../src/ingest/credits.ts'
import { hash, canonical } from '../../src/ingest/store.ts'
import { ausgrid } from '../../src/home/regional-reviews.ts'
import { discoveryCaptures } from './captures.mjs'

const rows = discoveryCaptures()
for (const review of ausgrid) {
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
    assert.deepEqual(credit.singleTariff.rates, [
      { unitPrice: review.exportAUDPerKWh, measureUnit: 'KWH' },
    ])
  }
  const tiers = offer.interpretation.freeImport
  assert.equal(tiers.length, review.seasons.length)
  for (const season of review.seasons) {
    const tier = tiers.find((t) => t.startDate === season.from && t.endDate === season.through)
    assert.equal(tier.period, window.period)
    assert.equal(tier.status, 'listed')
    assert.equal(tier.measureUnit, window.unit)
    assert.equal(tier.volume, window.volume)
    assert.equal(tier.unitPrice, window.unitPrice)
    assert.equal(tier.windows.length, 1)
    const [hours] = tier.windows
    assert.deepEqual([...hours.days].sort(), ['FRI', 'MON', 'SAT', 'SUN', 'THU', 'TUE', 'WED'])
    assert.equal(hours.startTime, window.from)
    assert.equal(hours.endTime, window.sourceEnd)
  }
}
console.log('Verified regional reviews:', ausgrid.length)
