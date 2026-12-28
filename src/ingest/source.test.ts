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

describe('AER response integrity', () => {
  it('accepts a retry at the one-minute limit and keeps the original response bytes', async () => {
    const delays: number[] = []
    const responses = [
      new Response(null, { status: 503, headers: { 'Retry-After': '60' } }),
      new Response(new Uint8Array([0, 255, 10]), { headers: { 'x-v': '3' } }),
    ]
    const reader = httpReader(
      async (_, init) => {
        assert.equal(new Headers(init?.headers).get('x-v'), '3')
        assert.equal(init?.redirect, 'error')
        return responses.shift() ?? assert.fail('Unexpected additional request')
      },
      async (ms) => delays.push(ms),
    )
    assert.deepEqual(await reader({ url: 'example', version: 3 }), Buffer.from([0, 255, 10]))
    assert.deepEqual(delays, [60000])
  })

  it('rejects a successful response for another API version without retrying', async () => {
    const reader = httpReader(
      async () => new Response('{}', { headers: { 'x-v': '1' } }),
      async () => assert.fail('Incompatible API responses cannot be retried'),
    )
    await assert.rejects(reader({ url: 'example', version: 3 }), /Unexpected API version 1/)
  })
})
