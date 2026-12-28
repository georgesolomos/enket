import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { exercise } from '../../test/fixtures/decision.ts'
import { createTempDirectory } from '../../test/helpers/temp-directory.ts'
import { history, record, replay } from './history.ts'
import { exclusive } from './store.ts'

describe('Private decisions', () => {
  it('keeps a rejected proposal, correction, replacement and revocation separately replayable', async (t) => {
    const root = createTempDirectory(t)
    const first = exercise(root)
    const { actor, at, reason, scope, proposal, sha256, listingSha256, citations } = first
    await record(root, {
      actor,
      at,
      reason,
      scope,
      proposal,
      sha256,
      listingSha256,
      citations,
      id: 'no',
      action: 'reject',
    })
    assert.deepEqual(replay(root, at).credits, [])
    const saved = await record(root, first)
    const replacement = {
      ...first,
      id: 'new',
      at: '2026-12-02T00:00:00Z',
      supersedes: first.id,
      value: { ...first.value, audPerKWh: '0.00' },
    }
    await record(root, replacement)
    const end = '2026-12-03T00:00:00Z'
    await record(root, {
      actor,
      at: end,
      reason: 'Withdraw exercise',
      action: 'revoke',
      id: 'withdraw',
      decision: 'new',
    })
    assert.deepEqual(history(root).events[1], first)
    assert.equal(replay(root, end, saved).credits[0]?.value.audPerKWh, '0.01')
    assert.equal(replay(root, at).credits[0]?.id, first.id)
    assert.equal(replay(root, replacement.at).credits[0]?.value.audPerKWh, '0.00')
    assert.deepEqual(replay(root, end).credits, [])
    assert.deepEqual(replay(root, first.expires, saved).credits, [])
  })
  it('does not move the pointer on a conflicting or concurrent write', async (t) => {
    const root = createTempDirectory(t)
    const first = exercise(root)
    const revision = await record(root, first)
    const next = { ...first, id: 'second' }
    await assert.rejects(record(root, next), /Overlap/)
    await exclusive(root, async () => {
      await assert.rejects(record(root, { ...next, supersedes: first.id }), /EEXIST/)
    })
    assert.deepEqual(history(root), { revision, events: [first] })
  })
  it('refuses mismatched citations, altered evidence and malicious extra authority', async (t) => {
    const root = createTempDirectory(t)
    const d = exercise(root)
    const [ref] = d.citations
    await assert.rejects(
      record(root, { ...d, citations: [{ ...ref, quote: 'not in document' }] }),
      /citation/,
    )
    await assert.rejects(
      record(root, { ...d, scope: { ...d.scope, planId: 'OTHER@EME' } }),
      /revision/,
    )
    for (const edit of [
      { unit: 'MJ' },
      { slot: 'GOVERNMENT' },
      { actor: ' ' },
      { battery: true },
      { value: { ...d.value, gst: 'included' } },
      { citations: [] },
    ]) {
      await assert.rejects(record(root, { ...d, ...edit }), { name: 'ZodError' })
    }
    assert.equal(history(root).revision, null)
    await record(root, d)
    writeFileSync(join(root, 'objects', ref.sha256), 'changed')
    assert.throws(() => history(root), /Corrupt object/)
  })
})
