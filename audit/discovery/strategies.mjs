// Replay the pinned projections. Never derive new review authority here.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { canonical, hash } from '../../src/ingest/store.ts'
import { nationalSample } from '../../src/ingest/national-sample.ts'
import { checkLocations, currentDetail } from './current.mjs'
import { buildRegionalRelease } from '../../src/ingest/regional-release.ts'

const docs = {
  'a1-2026-07': ['synergy.pdf'],
  'midday-2026-07': ['synergy.pdf', 'midday.html'],
  'a2-2026-07': ['wa.html'],
  'standard-2026-07': ['order.pdf', 'nt.html'],
  'tou-2026-07': ['order.pdf', 'nt.html'],
}
const manual = new Set(['0800', '6000', '6725'])
checkLocations(nationalSample.locations.filter((r) => !manual.has(r.postcode)))
const times = new Map(
  readFileSync('.enket/p11c/details.log', 'utf8')
    .trim()
    .split('\n')
    .map((s) => s.split(' ')),
)
for (const review of nationalSample.reviews)
  for (const key of Object.values(review.keys))
    assert.equal(nationalSample.observations[key].observedAt, times.get(review.planId))
for (const { rows } of nationalSample.strategies) {
  for (const row of rows) {
    if (row.source === 'manual') {
      assert.ok(manual.has(row.postcode))
      const fingerprints = docs[row.planId].map((f) => hash(readFileSync('.enket/p11c/' + f)))
      assert.equal(hash(canonical(fingerprints)), row.sha256)
      continue
    }
    assert.equal(nationalSample.observations[row.key].observedAt, times.get(row.planId))
    const d = currentDetail(row, row.postcode)
    assert.equal(d.type, row.offerType)
    assert.equal(d.effectiveFrom, row.effectiveFrom)
    assert.equal(d.effectiveTo ?? null, row.effectiveTo)
    assert.equal(d.displayName, row.name)
    assert.deepEqual(d.geography.distributors, [row.distributor])
    const c = d.electricityContract
    assert.equal(c.pricingModel, 'SINGLE_RATE')
    assert.equal(c.timeZone ?? null, row.listedClock)
    assert.deepEqual(c.meterTypes ?? [], row.meterTypes)
    assert.equal(c.controlledLoad, undefined)
    assert.equal(c.tariffPeriod.length, 1)
    const [period] = c.tariffPeriod
    assert.equal(period.rateBlockUType, 'singleRate')
    assert.deepEqual(period.singleRate.rates, [{ unitPrice: row.listedPrice }])
    assert.equal(c.solarFeedInTariff.length, 1)
    const [sale] = c.solarFeedInTariff
    assert.equal(sale.payerType, 'RETAILER')
    assert.deepEqual(sale.singleTariff.rates, [
      { unitPrice: row.listedExportPrice, ...(row.exportUnit === 'KWH' && { measureUnit: 'KWH' }) },
    ])
  }
}
const { manifest } = await buildRegionalRelease(nationalSample)
assert.equal(manifest.files.length, 15)
console.log('Verified nine single-rate projections and five manual source bindings.')
