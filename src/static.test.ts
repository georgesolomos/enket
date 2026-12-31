import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { before, after } from '../examples/reset.ts'
import { createStaticCatalogue } from './national/snapshot.ts'
import { buildRegionalRelease } from './national/build.ts'
import { edition } from '../test/helpers/edition.ts'

const latest = '/v1/latest.json'
const first = edition(await buildRegionalRelease(before))
const second = edition(await buildRegionalRelease(after), JSON.parse(first.get(latest)!).snapshot)
const home = { postcode: '6100', solar: false, battery: true }
const query = { at: after.generatedAt, home }

describe('Refresh lifetime', () => {
  it('interrupts a stalled reader, ignores its late response and commits only the latest move', async () => {
    const deferred = Promise.withResolvers<string>()
    let hold = false
    const requests: string[] = []
    const catalogue = createStaticCatalogue(async (path) => {
      requests.push(path)
      if (hold) return deferred.promise
      return second.get(path)!
    })
    hold = true
    const stale = catalogue.refresh('9999')
    hold = false
    const moved = catalogue.refresh('6100')
    await assert.rejects(stale, /Superseded/)
    await moved
    deferred.resolve(first.get(latest)!)
    await Promise.resolve()
    assert.equal(requests.length, 4)
    assert.equal(catalogue.compare(query).sequence, 2)
  })
  it('bounds a stalled body across the entire refresh and preserves offline edits', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] })
    const waiting = Promise.withResolvers<void>()
    let stalled = false
    let cancelled = false
    t.mock.method(globalThis, 'fetch', async (path: string, init: RequestInit) => {
      if (!stalled) return new Response(first.get(path))
      const body = new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode('{'))
          init.signal?.addEventListener('abort', () => {
            cancelled = true
            controller.error(Error('Abort'))
          })
          waiting.resolve()
        },
      })
      return new Response(body)
    })
    const catalogue = createStaticCatalogue()
    await catalogue.refresh('6100')
    stalled = true
    const pending = catalogue.refresh('6100')
    await waiting.promise
    t.mock.timers.tick(14999)
    assert.equal(cancelled, false)
    t.mock.timers.tick(1)
    await assert.rejects(pending, /timeout/)
    assert.equal(cancelled, true)
    const stale = catalogue.compare({ ...query, gridCharging: 'decline', at: before.reviewAfter })
    assert.equal(stale.sequence, 1)
    assert.equal(stale.freshness.ageMs, 604800000)
    assert.equal(stale.freshness.stale, false)
    assert.equal(
      stale.result?.comparison.versions[before.networks[0]!.projection.rows[0]!.key]?.day
        ?.gridRefill,
      null,
    )
  })
  it('rejects oversized headers and counts streamed UTF-8 bytes even without a length', async (t) => {
    const replies = [
      new Response('{}', { headers: { 'Content-Length': '4097' } }),
      new Response('é'.repeat(2048) + 'a'),
      new Response(first.get(latest)!.padEnd(4096)),
      new Response('x'.repeat(4 * 1024 * 1024 + 1)),
      new Response(new Uint8Array([255])),
    ]
    t.mock.method(globalThis, 'fetch', async () => replies.shift()!)
    const session = createStaticCatalogue()
    for (let i = 0; i < 3; i++) await assert.rejects(session.refresh('6100'), /too large/)
    await assert.rejects(session.refresh('6100'), /encoded data/)
    assert.equal(replies.length, 0)
  })
  it('withholds a future build but keeps applicable schedules on a fast clock', async () => {
    const catalogue = createStaticCatalogue(async (p) => second.get(p)!)
    await catalogue.refresh('6100')
    const early = catalogue.compare({ ...query, at: '2027-01-03T23:59:59.999Z' })
    assert.equal(early.freshness.clockBehind, true)
    assert.equal(early.freshness.stale, true)
    assert.equal(early.freshness.ageMs, null)
    assert.equal(early.result, null)
    const current = catalogue.compare(query)
    assert.equal(current.freshness.ageMs, 0)
    assert.equal(current.freshness.stale, false)
    assert.ok(current.result)
    const late = catalogue.compare({ ...query, at: '2032-01-01T00:00:00Z' })
    assert.equal(late.freshness.stale, false)
    assert.deepEqual(
      late.result?.comparison.comparison.dailyOrder,
      current.result.comparison.comparison.dailyOrder,
    )
  })
})

describe('National inputs without a result', () => {
  for (const [name, input] of [
    ['an unavailable route', { ...query, home: { ...home, postcode: '9999' } }],
    ['a clock behind generation', { ...query, at: '2026-12-28T23:59:59Z' }],
  ] as const) {
    it('rejects invalid edits despite ' + name, async () => {
      const catalogue = createStaticCatalogue(async (p) => first.get(p)!)
      await catalogue.refresh(home.postcode)
      assert.equal(catalogue.compare(input).result, null)
      assert.throws(
        () => catalogue.compare({ ...input, home: { ...input.home, reserveKWh: 33 } }),
        { name: 'ZodError' },
      )
      assert.ok(catalogue.compare(query).result)
    })
  }
})

describe('Rejected static downloads', () => {
  for (const [name, response, error] of [
    [
      'partial HTTP response',
      () => new Response(first.get(latest), { status: 206 }),
      /Static download failed/,
    ],
    ['malformed JSON', () => new Response('{'), SyntaxError],
    ['truncated UTF-8', () => new Response(new Uint8Array([0xc3])), TypeError],
    [
      'unexpected pointer key',
      () => new Response(first.get(latest)!.replace('{', '{"__proto__":{},')),
      { name: 'ZodError', message: /__proto__/ },
    ],
  ] as const) {
    it('keeps the previous comparison after ' + name, async (t) => {
      let fail = false
      t.mock.method(globalThis, 'fetch', async (path: string) =>
        fail ? response() : new Response(first.get(path)),
      )
      const catalogue = createStaticCatalogue()
      await catalogue.refresh(home.postcode)
      const loaded = catalogue.compare(query)
      fail = true
      await assert.rejects(catalogue.refresh(home.postcode), error)
      assert.deepEqual(catalogue.compare(query), loaded)
    })
  }
})
