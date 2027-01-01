import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import * as engine from '../../../src/engine.ts'
import { strategies } from '../../../src/ingest/national-reviews.ts'
import { regionalReviews } from '../../../src/ingest/regional-reviews.ts'
import { synthetic } from '../../fixtures/regions.ts'
import { browserBundle } from '../../helpers/bundle.ts'

async function checkBundle(entry: Parameters<typeof browserBundle>[0]) {
  const { text } = await browserBundle(entry)
  for (const review of [...regionalReviews, synthetic]) {
    assert.ok(!text.includes(review.planId))
    assert.ok(!text.includes(review.sha256))
  }
  for (const { rows } of strategies) {
    for (const row of rows) {
      assert.ok(!text.includes(row.planId))
      assert.ok(!text.includes(row.sha256))
    }
  }
  if (
    entry === 'src/home/regions.ts' ||
    entry === 'test/worker/region-worker.mjs' ||
    entry === 'test/benchmarks/static-timing-worker.mjs'
  ) {
    assert.doesNotMatch(text, /[A-Z0-9]{6,}@EME/)
    for (const literal of [
      '0.48004',
      '0.4627273',
      '0.17875636',
      '3.8961',
      '2026-12-16T00:00:00.000Z',
    ])
      assert.ok(!text.includes(literal))
  }
  // The shared postcode must arrive by message, including its unserved neighbour.
  assert.ok(!text.includes('"2250"'))
  assert.ok(!text.includes('"Endeavour"'))
}

describe('Browser entry points', () => {
  it('builds the national builder and worker without historical or research inputs', async () => {
    for (const entry of ['src/national/build.ts', 'src/national/worker.ts'] as const) {
      await checkBundle(entry)
      const { text } = await browserBundle(entry)
      assert.doesNotMatch(
        text,
        /@EME|@VEC|zerohero|solarmax|free4|regional-5|home-39|\.enket\/|audit\/raw|sendBeacon|localStorage|sessionStorage|indexedDB/i,
      )
    }
  })
  it('the regional entry excludes pilot tables, quote prices and scenario eligibility', async () => {
    await checkBundle('src/home/regions.ts')
    await checkBundle('test/worker/region-worker.mjs')
    await checkBundle('test/benchmarks/static-timing-worker.mjs')
  })
  it('the shared engine entry point keeps the supported browser surface explicit', async () => {
    assert.deepEqual(Object.keys(engine).sort(), [
      'compareHome',
      'compareScenario',
      'compareScenarios',
      'exportProfile',
      'exportReport',
      'importProfile',
      'importReport',
      'limits',
      'openRegion',
      'replayReport',
      'resolveRegion',
      'summaryCSV',
    ])
    await checkBundle('src/engine.ts')
  })

  it('the parity worker bundles without private adapters, fixtures or archive data', async () => {
    await checkBundle('test/worker/engine-worker.mjs')
  })
})
