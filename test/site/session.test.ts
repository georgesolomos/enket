import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import type { Visit, Reply } from '../../src/national/worker.ts'
import { createSession } from '../../site/session.ts'
import { at } from '../fixtures/national.ts'
import { town } from '../fixtures/australia.ts'

function connection() {
  let receive: (reply: Reply) => void
  let fail: () => void
  const messages: Visit[] = []
  const session = createSession((reply, error) => {
    receive = reply
    fail = error
    return { postMessage: (message) => messages.push(message), terminate: () => {} }
  })
  return {
    messages,
    session,
    reply: (id: string, error: 'input' | 'download') => receive({ id, error }),
    fail: () => fail(),
  }
}
const query = { at, home: { postcode: '6725', solar: true, battery: false } }

describe('Page worker session', () => {
  it('accepts only the latest UUID even when a previous download fails late', async () => {
    const { session, messages, reply } = connection()
    const first = session.load(query, town)
    const next = session.load(query, town, false)
    assert.equal(await first, undefined)
    const [previous, current] = messages
    assert.ok(previous?.id && current?.id)
    assert.match(
      current.id,
      /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/,
    )
    assert.notEqual(previous.id, current.id)
    assert.deepEqual(current.staticVisit, { query, choice: town, refresh: false })
    reply(previous.id, 'download')
    reply(current.id, 'input')
    assert.deepEqual(await next, { problem: 'input' })
    assert.equal(messages.length, 2)
  })
  it('retries a failed refresh once against the exact retained supply', async () => {
    const { session, messages, reply } = connection()
    const attempt = session.load(query, town)
    reply(messages[0]!.id!, 'download')
    await Promise.resolve()
    assert.deepEqual(messages[1]?.staticVisit, { query, choice: town, refresh: false })
    assert.notEqual(messages[0]?.id, messages[1]?.id)
    session.cancel()
    assert.equal(await attempt, undefined)
  })
  it('permits retry after worker failure without exposing the error', async () => {
    const { session, messages, reply, fail } = connection()
    const first = session.load(query)
    fail()
    assert.deepEqual(await first, { problem: 'comparison' })
    const retry = session.load(query)
    reply(messages[1]!.id!, 'input')
    assert.deepEqual(await retry, { problem: 'input' })
  })
})
