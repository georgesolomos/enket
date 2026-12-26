import assert from 'node:assert/strict'
import test from 'node:test'
import * as engine from '../src/engine.ts'
import { browserBundle } from './bundle.ts'

test('the shared engine entry point keeps the supported browser surface explicit', async () => {
  assert.deepEqual(Object.keys(engine).sort(), [
    'compareHome',
    'compareScenario',
    'compareScenarios',
    'exportProfile',
    'exportReport',
    'importProfile',
    'importReport',
    'limits',
    'replayReport',
    'summaryCSV',
  ])
  await browserBundle('src/engine.ts')
})

test('the parity worker bundles without private adapters, fixtures or archive data', async () => {
  await browserBundle('test/worker.mjs')
})
