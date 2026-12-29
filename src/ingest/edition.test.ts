import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { before, after } from '../../examples/reset.ts'
import { createTempDirectory } from '../../test/helpers/temp-directory.ts'
import { stageEdition, openEdition, editionChanges } from './edition.ts'
import { canonical, hash, put, read } from './store.ts'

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
  it('reports an unchanged rebuild without accepting different terms at the same instant', async (t) => {
    const store = createTempDirectory(t)
    const id = await stageEdition(store, after)
    const active = await openEdition(store, id)
    const same = await openEdition(store, await stageEdition(store, after))
    assert.deepEqual(editionChanges(active, same).revisions, [])
    same.attribution = ['Changed']
    assert.throws(() => editionChanges(active, same), /newer/)
  })
  it('rejects malformed UTF-8 that the worker would refuse even with a matching digest', async (t) => {
    const store = createTempDirectory(t)
    const bytes = read(store, await stageEdition(store, after))
    const index = bytes.indexOf('Invented')
    assert.ok(index > 0)
    bytes[index] = 255
    await assert.rejects(openEdition(store, put(store, bytes)), /encoded data/)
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

describe('Limits on each static object', () => {
  const limit = 4 * 1024 * 1024

  // Each appended label uses three JSON bytes for the comma and quotes.
  function pad(items: string[], extra: number) {
    const label = '電'.repeat(49)
    const bytes = Buffer.byteLength(label) + 3
    while (extra > 150 + 3) {
      items.push(label)
      extra -= bytes
    }
    items.push('x'.repeat(extra - 3))
  }

  for (const part of ['snapshot', 'network'] as const) {
    it(
      'reopens exactly 4 MiB of multibyte ' + part + ' text and rejects one more byte',
      async (t) => {
        const root = createTempDirectory(t)
        const input = structuredClone(after)
        const network = input.networks[0]!
        const items = part === 'snapshot' ? input.attribution : network.projection.rows[0]!.checks
        function stage(dir: string) {
          network.termsSha256 = hash(canonical(network.projection))
          return stageEdition(dir, input)
        }
        async function build(dir: string) {
          const id = await stage(dir)
          const edition = await openEdition(dir, id)
          const file = edition.manifest.files[0]!.sha256
          return { snapshot: read(dir, id), network: read(dir, file) }
        }
        const original = await build(root)
        pad(items, limit - original[part].length)
        assert.ok(Buffer.byteLength(JSON.stringify(input)) > limit)
        const exact = await build(root)
        assert.equal(exact[part].length, limit)
        assert.deepEqual(await build(createTempDirectory(t)), exact)

        items[0] += '!'
        await assert.rejects(stage(root), /Static file too large/)
      },
    )
  }
})

for (const kind of ['row', 'notice'] as const) {
  it(
    'rejects a second network withdrawing the first network’s ' + kind + ' at build time',
    async (t) => {
      const input = structuredClone(after)
      const { projection } = input.networks[0]!
      const distributor = 'Neighbour'
      const source = kind === 'row' ? projection.rows[0]! : projection.notices[0]!
      const notices = [{ key: source.key, postcode: source.postcode, reason: 'withdrawn' as const }]
      const neighbour = { distributor, sites: projection.sites, rows: [], notices }
      input.locations[0]!.networks.push(distributor)
      input.networks.push({ projection: neighbour, termsSha256: hash(canonical(neighbour)) })
      await assert.rejects(
        stageEdition(createTempDirectory(t), input),
        /Ambiguous regional history/,
      )
    },
  )
}

it('rejects malformed network text even with matching file and snapshot digests', async (t) => {
  const root = createTempDirectory(t)
  const id = await stageEdition(root, after)
  const content = JSON.parse(read(root, id).toString())
  const file = content.manifest.files[0]
  const bytes = read(root, file.sha256)
  const i = bytes.indexOf('Timed')
  assert.ok(i > 0)
  bytes[i] = 0xff
  file.sha256 = put(root, bytes)
  await assert.rejects(
    openEdition(root, put(root, Buffer.from(canonical(content)))),
    /encoded data/,
  )
})
