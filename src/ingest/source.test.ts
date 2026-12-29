import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { decodeResponse, checkBlocks, httpReader } from './source.ts'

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

describe('per-request budget', () => {
  it('shares three attempts across transport, body and server failures', async () => {
    const delays: number[] = []
    let tries = 0
    const read = httpReader(
      async () => {
        tries++
        if (tries === 1) throw new DOMException('Timeout', 'TimeoutError')
        if (tries === 2)
          return new Response(
            new ReadableStream({
              start(c) {
                c.error(new TypeError('interrupted'))
              },
            }),
          )
        return new Response(null, { status: 503 })
      },
      async (ms) => delays.push(ms),
    )
    await assert.rejects(read({ url: 'example', version: 1 }), /HTTP 503/)
    assert.deepEqual(delays, [1000, 2000])
    assert.equal(tries, 3)
  })
  it('defers when a second wait would exceed one minute in total', async () => {
    const delays: number[] = []
    const read = httpReader(
      async () => new Response(null, { status: 429, headers: { 'Retry-After': '31' } }),
      async (ms) => delays.push(ms),
    )
    await assert.rejects(read({ url: 'example', version: 1 }), /Retry deferred/)
    assert.deepEqual(delays, [31000])
  })
  it('never accepts partial content as a complete listing', async () => {
    const read = httpReader(
      async () => new Response('{}', { status: 206 }),
      async () => assert.fail(),
    )
    await assert.rejects(read({ url: 'example', version: 1 }), /HTTP 206/)
  })
})

describe('replacement detail integrity', () => {
  const listing = {
    brand: 'grid',
    planId: 'one',
    lastUpdated: '2026-12-01T00:00:00Z',
    displayName: 'Home',
    customerType: 'RESIDENTIAL',
    fuelType: 'ELECTRICITY',
  }
  const capture = (block: unknown) =>
    Buffer.from(
      JSON.stringify({
        data: {
          ...listing,
          electricityContract: {
            tariffPeriod: [{ rateBlockUType: 'singleRate', singleRate: block }],
          },
        },
      }),
    )
  it('distinguishes an unpriced rate from an absent import block', () => {
    checkBlocks(capture({ rates: [{ measureUnit: 'KWH' }] }), listing)
    assert.throws(() => checkBlocks(capture(undefined), listing), /import block/)
    assert.throws(() => checkBlocks(capture({ rates: [null] }), listing), /import block/)
  })
  it('rejects damaged UTF-8 inside otherwise valid JSON', () => {
    const raw = capture({ rates: [{ unitPrice: '0.25' }] })
    raw[raw.indexOf('0.25')] = 255
    assert.throws(() => checkBlocks(raw, listing), /utf-8/i)
  })
})

it('requires a JSON object before accessing response fields', () => {
  for (const text of ['null', '1', '[]', '"hello"'])
    assert.throws(() => decodeResponse(Buffer.from(text)), /response object/)
})
it('counts decoded stream bytes even when the header understates the body', async () => {
  const size = 4 * 1024 * 1024
  let cancelled = false
  const send = async () =>
    new Response(
      new ReadableStream({
        start(c) {
          c.enqueue(new Uint8Array(size))
          c.enqueue(new Uint8Array(1))
          c.enqueue(new Uint8Array(1))
        },
        pull(c) {
          c.close()
        },
        cancel() {
          cancelled = true
        },
      }),
      { headers: { 'content-length': '1' } },
    )
  const req = { url: 'example', version: 1 as const }
  assert.equal((await httpReader(async () => new Response(new Uint8Array(size)))(req)).length, size)
  await assert.rejects(httpReader(send)(req), /response too large/)
  assert.equal(cancelled, true)
})
it('rejects ambiguous retry instructions before waiting', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-01T00:00:00Z') })
  for (const header of ['-5', 'bogus 1', '', '1.5', 'Wed, 01 Dec 2026 00:00:04 GMT']) {
    const reader = httpReader(
      async () => new Response(null, { status: 503, headers: { 'Retry-After': header } }),
      async () => assert.fail('unexpected retry'),
    )
    await assert.rejects(reader({ url: 'example', version: 1 }), /Retry deferred/)
  }
  const delays: number[] = []
  let count = 0
  const reader = httpReader(
    async () =>
      count++
        ? new Response('{}')
        : new Response(null, {
            status: 429,
            headers: { 'Retry-After': 'Tue, 01 Dec 2026 00:00:04 GMT' },
          }),
    async (ms) => delays.push(ms),
  )
  await reader({ url: 'example', version: 1 })
  assert.deepEqual(delays, [4000])
})
