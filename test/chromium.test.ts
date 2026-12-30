import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { chromiumOptions } from './chromium.ts'

describe('Chromium launch options', () => {
  it('uses Playwright defaults on GitHub-hosted runners', () => {
    assert.deepEqual(chromiumOptions({ RUNNER_ENVIRONMENT: 'github-hosted' }), {})
  })

  it('keeps the sandbox enabled locally, in generic CI, and on self-hosted runners', () => {
    assert.equal(chromiumOptions({}).chromiumSandbox, true)
    assert.equal(chromiumOptions({ CI: 'true' }).chromiumSandbox, true)
    assert.equal(chromiumOptions({ RUNNER_ENVIRONMENT: 'self-hosted' }).chromiumSandbox, true)
  })
})
