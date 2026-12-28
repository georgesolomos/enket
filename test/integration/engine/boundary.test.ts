import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import * as engine from '../../../src/engine.ts'
import { browserBundle } from '../../bundle.ts'

describe('Browser entry points', () => {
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
    await browserBundle('src/engine.ts')
  })

  it('the parity worker bundles without private adapters, fixtures or archive data', async () => {
    await browserBundle('test/worker.mjs')
  })
})
