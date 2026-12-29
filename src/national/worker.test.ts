import assert from 'node:assert/strict'
import { it } from 'node:test'
import { before, after } from '../../examples/reset.ts'
import { home, query, malformed } from '../../test/fixtures/worker.ts'
import { edition } from '../../test/helpers/edition.ts'
import { buildRegionalRelease } from './build.ts'
import { createStaticCatalogue } from './snapshot.ts'

const latest = '/v1/latest.json'
const first = edition(await buildRegionalRelease(before))
const second = edition(await buildRegionalRelease(after), JSON.parse(first.get(latest)!).snapshot)

it('keeps a single private worker session across failed, cancelled and successful visits', async (t) => {
  const replies: unknown[] = []
  const worker: {
    postMessage: (reply: unknown) => void
    onmessage: (event: { data: unknown }) => Promise<void>
  } = {
    postMessage: (reply: unknown) => replies.push(reply),
    onmessage: async () => assert.fail('Worker did not register'),
  }
  Object.assign(globalThis, { self: worker })
  t.after(() => {
    Reflect.deleteProperty(globalThis, 'self')
  })
  await import('./worker.ts')
  const send = (data: unknown) => worker.onmessage({ data })
  const visit = (refresh: boolean, input = query) =>
    send({ staticVisit: { refresh, query: input } })
  const calls: string[] = []
  let files = first
  let stalled: PromiseWithResolvers<Response> | undefined
  let signal: AbortSignal | null | undefined
  t.mock.method(globalThis, 'fetch', async (path: string, init: RequestInit) => {
    calls.push(path)
    assert.equal(init.method ?? 'GET', 'GET')
    assert.equal(init.credentials, 'omit')
    assert.equal(init.mode, 'same-origin')
    assert.equal(init.redirect, 'error')
    assert.equal(init.referrerPolicy, 'no-referrer')
    assert.equal(init.body, undefined)
    assert.equal(init.headers, undefined)
    if (stalled) {
      signal = init.signal
      return stalled.promise
    }
    if (!files.has(path)) throw Error('private-marker')
    return new Response(files.get(path))
  })
  const local = createStaticCatalogue(async (path) => files.get(path)!)
  const id = '64968455-2cbd-43ef-86f7-88912d4338ff'
  const tagged = { id, staticVisit: { refresh: false, query } }
  await send(tagged)
  await send({ ...tagged, staticVisit: { refresh: true, query: null } })
  await send({ ...tagged, id: 'private-marker' })
  assert.deepEqual(replies.splice(0), [
    { id, error: 'comparison' },
    { id, error: 'input' },
    { failed: true },
  ])
  await visit(false)
  assert.deepEqual(replies.splice(0), [{ failed: true }])
  assert.deepEqual(calls, [])
  await visit(true)
  await local.refresh(home.postcode)
  assert.deepEqual(replies.splice(0), [local.compare(query)])
  assert.deepEqual(calls.splice(0), [...first.keys()])

  await send(tagged)
  assert.deepEqual(replies.splice(0), [{ id, response: local.compare(query) }])

  for (const [name, message] of malformed) {
    await t.test('rejects ' + name + ' without a request or diagnostic', async () => {
      await send(message)
      assert.deepEqual(
        { requests: calls.splice(0), replies: replies.splice(0) },
        {
          requests: [],
          replies: [{ failed: true }],
        },
      )
    })
  }
  files = new Map()
  await visit(true)
  assert.deepEqual(replies.splice(0), [{ failed: true }])
  assert.deepEqual(calls.splice(0), [latest])

  await send({ ...tagged, staticVisit: { refresh: true, query } })
  assert.deepEqual(replies.splice(0), [{ id, error: 'download' }])
  assert.deepEqual(calls.splice(0), [latest])
  files = second
  const edit = { ...query, home: { ...home, eveningKWh: 5 } }
  for (const refresh of [false, true]) {
    const old = Promise.withResolvers<Response>()
    stalled = old
    const pending = visit(true, { ...query, home: { ...home, postcode: '9999' } })
    assert.equal(signal?.aborted, false)
    stalled = undefined
    await visit(refresh, edit)
    assert.equal(signal?.aborted, true)
    old.resolve(new Response(second.get(latest)))
    await pending
    await visit(false)

    if (refresh) await local.refresh(home.postcode)
    assert.deepEqual(calls.splice(0), refresh ? [latest, ...second.keys()] : [latest])
    assert.deepEqual(replies.splice(0), [local.compare(edit), local.compare(query)])
  }
})
