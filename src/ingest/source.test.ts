import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { httpReader } from './source.ts'

describe('AER request retries', () => {
  it('honours Retry-After in seconds and stops after three attempts', async () => {
    let tries = 0
    const delays: number[] = []
    const reader = httpReader(
      async () => {
        tries++
        return new Response(null, { status: 429, headers: { 'Retry-After': '4' } })
      },
      async (ms) => delays.push(ms),
    )

    await assert.rejects(reader({ url: 'example', version: 1 }), /429/)

    assert.equal(tries, 3)
    assert.deepEqual(delays, [4000, 4000])
  })

  it('defers a retry beyond the one-minute budget when given an HTTP date', async (t) => {
    t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-01T00:00:00Z') })
    const reader = httpReader(
      async () =>
        new Response(null, {
          status: 429,
          headers: { 'Retry-After': 'Tue, 01 Dec 2026 00:01:01 GMT' },
        }),
      async () => assert.fail('A deferred retry must not wait'),
    )

    await assert.rejects(reader({ url: 'example', version: 1 }), /Retry deferred/)
  })
})
