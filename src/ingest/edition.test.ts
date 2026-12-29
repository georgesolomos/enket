import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { before, after } from '../../examples/reset.ts'
import { createTempDirectory } from '../../test/helpers/temp-directory.ts'
import { stageEdition, openEdition, editionChanges } from './edition.ts'
import { canonical, hash } from './store.ts'

describe('National edition changes', () => {
  it('rebuilds identical objects independently and isolates observations, prices and exact notices', async (t) => {
    const dir = createTempDirectory(t)
    const other = createTempDirectory(t)
    for (const input of [before, after]) {
      const id = await stageEdition(dir, input)
      assert.equal(await stageEdition(other, input), id)
      assert.deepEqual(await openEdition(dir, id), await openEdition(other, id))
    }
    const original = await openEdition(dir, await stageEdition(dir, before))
    const reset = await openEdition(dir, await stageEdition(dir, after))
    const diff = editionChanges(original, reset)
    assert.deepEqual(diff.locations, [])
    assert.deepEqual(
      diff.notices.map((n) => n.to?.reason),
      ['replaced', 'withdrawn'],
    )
    assert.deepEqual(
      diff.revisions.map((r) => [r.from?.name, r.to?.name]),
      [
        ['Flat', 'Flat'],
        ['Timed', undefined],
        ['Retiring', undefined],
        [undefined, 'Timed'],
      ],
    )
    assert.equal(diff.revisions[0]?.to?.observedAt, after.generatedAt)
    assert.throws(() => editionChanges(reset, original), /newer/)
  })
  it('holds an unreviewed price even when the new source keeps its name', async (t) => {
    const input = structuredClone(after)
    input.networks[0]!.projection.rows[1]!.rates!.middayAUDPerKWh = '0.01'
    await assert.rejects(stageEdition(createTempDirectory(t), input), /Unreviewed projection/)
  })
  it('rejects a missing revision and subsequently dropped or relabelled notices even with new commitments', async (t) => {
    const dir = createTempDirectory(t)
    const open = async (input: typeof after) => openEdition(dir, await stageEdition(dir, input))
    const initial = await open(before),
      reset = await open(after)
    const retry = structuredClone(after)
    retry.generatedAt = '2027-01-04T01:00:00Z'
    const network = retry.networks[0]!
    const rebuild = () => {
      network.termsSha256 = hash(canonical(network.projection))
      return open(retry)
    }
    const removed = network.projection.notices.pop()!
    const partial = await rebuild()
    assert.throws(() => editionChanges(initial, partial), /Missing exact/)
    assert.throws(() => editionChanges(reset, partial), /Lost removal/)
    network.projection.notices.push({ ...removed, reason: 'replaced' })
    const wrong = await rebuild()
    assert.throws(() => editionChanges(reset, wrong), /Lost removal/)
    network.projection.notices[1] = removed
    assert.deepEqual(editionChanges(reset, await rebuild()).notices, [])
    network.projection.rows[0]!.observedAt = before.generatedAt
    const stale = await rebuild()
    assert.throws(() => editionChanges(reset, stale), /Regressed/)
  })
})
