import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { before, after } from '../../examples/reset.ts'
import { createTempDirectory } from '../../test/helpers/temp-directory.ts'
import { buildRegionalRelease } from '../national/build.ts'
import { openRegion } from '../national/compare.ts'
import { stageEdition, openEdition, editionChanges } from './edition.ts'
import { atomic, canonical, hash, put, read } from './store.ts'

describe('National edition changes', () => {
  it('reads the archived annotation without writing a coverage claim in new snapshots', async (t) => {
    const root = createTempDirectory(t)
    const id = await stageEdition(root, before)
    const snapshot = JSON.parse(read(root, id).toString())
    assert.equal(Object.hasOwn(snapshot, 'coverage'), false)
    const archived = put(root, Buffer.from(canonical({ ...snapshot, coverage: 'partial' })))
    assert.deepEqual((await openEdition(root, archived)).manifest, snapshot.manifest)
    const invalid = put(root, Buffer.from(canonical({ ...snapshot, coverage: 'complete' })))
    await assert.rejects(openEdition(root, invalid))
  })
  it('can stage and reopen reviewed terms with no maintenance dates', async (t) => {
    const root = createTempDirectory(t)
    const { reviewAfter, ...input } = structuredClone(before)
    assert.ok(reviewAfter)
    const network = input.networks[0]!
    for (const row of network.projection.rows) delete row.expiresAt
    network.termsSha256 = hash(canonical(network.projection))
    const edition = await openEdition(root, await stageEdition(root, input))
    assert.equal(edition.manifest.reviewAfter, undefined)
    assert.deepEqual(edition.networks[0], network.projection)
  })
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
  it('keeps a withdrawn star separate when the same offer returns at a new price', async (t) => {
    const root = createTempDirectory(t)
    const reset = await openEdition(root, await stageEdition(root, after))
    const input = structuredClone(after)
    input.generatedAt = '2027-01-05T00:00:00Z'
    const network = input.networks[0]!
    const prior = before.networks[0]!.projection.rows[2]!
    const { distributor, endpoint, planId, postcode } = prior
    const sha256 = hash('New price for the returning offer')
    const key = hash(canonical([{ distributor, endpoint, planId, postcode }, sha256]))
    network.projection.rows.push({
      ...prior,
      rates: { ...prior.rates!, middayAUDPerKWh: '0.08' },
      effectiveFrom: input.generatedAt,
      observedAt: input.generatedAt,
      reviewedAt: input.generatedAt,
      key,
      sha256,
    })
    network.termsSha256 = hash(canonical(network.projection))
    const next = await openEdition(root, await stageEdition(root, input))
    const changes = editionChanges(reset, next)
    assert.deepEqual(changes.notices, [])
    assert.deepEqual(
      changes.revisions.map((r) => [r.from, r.to?.key]),
      [[null, key]],
    )

    const raw = read(root, next.manifest.files[0]!.sha256).toString()
    const compare = await openRegion(next.manifest, raw)
    const { comparison } = compare({
      home: { postcode, solar: true, battery: true },
      at: input.generatedAt,
      starredKeys: [prior.key],
      current: prior.key,
    })
    assert.equal(comparison.filters.retained[0]?.status, 'withdrawn')
    assert.deepEqual(comparison.reference, {
      status: 'held',
      key: prior.key,
      reasons: ['withdrawn'],
    })
    assert.equal(comparison.versions[prior.key], undefined)
    assert.equal(comparison.versions[key]?.label, prior.name)
  })
  it('keeps a removed revision out of listings only at the affected postcode', async (t) => {
    const root = createTempDirectory(t)
    const input = structuredClone(after)
    const { projection } = input.networks[0]!
    const { distributor } = projection
    const offer = {
      endpoint: 'example',
      planId: 'OTHER',
      name: 'Other offer',
      offerType: 'MARKET' as const,
      lastUpdated: before.generatedAt,
      observedAt: after.generatedAt,
      effectiveFrom: before.generatedAt,
      effectiveTo: null,
      sha256: hash('other'),
      controlledLoad: false,
    }
    const postcode = '6100'
    const scope = {
      distributor,
      postcode,
      endpoint: offer.endpoint,
      planId: offer.planId,
      lastUpdated: offer.lastUpdated,
    }
    const key = hash(canonical([scope, offer.sha256]))
    projection.notices.push({ postcode, key, reason: 'withdrawn' })
    input.locations.push({ postcode: '6101', networks: [distributor] })
    projection.sites.push({ ...projection.sites[0]!, postcode: '6101' })
    const postcodes = ['6101']
    const stage = () => {
      const p = { ...projection, listings: [{ postcodes, offers: [offer] }] }
      const networks = [{ projection: p, termsSha256: hash(canonical(p)) }]
      return stageEdition(root, { ...input, networks })
    }
    await stage()
    postcodes.push(postcode)
    await assert.rejects(stage(), /Removed revision in listings/)
    offer.lastUpdated = after.generatedAt
    offer.sha256 = hash('new terms')
    await stage()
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
        const input = withNeighbour()
        const network = input.networks[1]!
        const items = part === 'snapshot' ? input.attribution : network.projection.rows[0]!.checks
        function stage(dir: string) {
          network.termsSha256 = hash(canonical(network.projection))
          return stageEdition(dir, input)
        }
        async function build(dir: string) {
          const id = await stage(dir)
          const edition = await openEdition(dir, id)
          const file = edition.manifest.files[1]!.sha256
          return { snapshot: read(dir, id), network: read(dir, file) }
        }
        const original = await build(root)
        pad(items, limit - original[part].length)
        assert.ok(Buffer.byteLength(JSON.stringify(input)) > limit)
        const exact = await build(root)
        assert.equal(exact[part].length, limit)
        assert.deepEqual(await build(createTempDirectory(t)), exact)

        items[0] += '!'
        const empty = createTempDirectory(t)
        await assert.rejects(stage(empty), /Static file too large/)
        assert.deepEqual(inventory(empty), new Map())
      },
    )
  }
})

function inventory(workspace: string) {
  const entries = readdirSync(workspace, { recursive: true, withFileTypes: true })
  return new Map(
    entries
      .filter((e) => e.isFile())
      .map((entry) => {
        const path = join(entry.parentPath, entry.name)
        return [path, hash(readFileSync(path))]
      }),
  )
}

function withNeighbour(kind?: 'row' | 'notice') {
  const input = structuredClone(after)
  const { projection } = input.networks[0]!
  const distributor = 'Neighbour'
  const notices: typeof projection.notices = []
  if (kind) {
    const source = kind === 'row' ? projection.rows[0]! : projection.notices[0]!
    notices.push({ key: source.key, postcode: source.postcode, reason: 'withdrawn' })
  }
  const neighbour = { distributor, sites: projection.sites, rows: [], notices }
  input.locations[0]!.networks.push(distributor)
  input.networks.unshift({ projection: neighbour, termsSha256: hash(canonical(neighbour)) })
  return input
}

async function seedComparison(workspace: string) {
  const root = join(workspace, 'national')
  const site = join(root, 'site', 'v1')
  const authority = join(workspace, 'national-authority')
  const snapshot = await stageEdition(root, before)
  await stageEdition(site, before)
  atomic(join(site, 'latest.json'), { schema: 'static-1', sequence: 1, snapshot, previous: null })
  atomic(join(authority, 'reviewed.json'), [snapshot])
  atomic(join(authority, 'decision.json'), { snapshot, testOnly: true })
  put(join(authority, 'evidence'), Buffer.from('Test only'))
}

for (const kind of ['row', 'notice'] as const) {
  describe('A network withdrawing another network’s ' + kind, () => {
    for (const state of ['empty', 'populated']) {
      it(
        'leaves objects, pointer, and review files unchanged with ' + state + ' storage',
        async (t) => {
          const workspace = createTempDirectory(t)
          if (state === 'populated') await seedComparison(workspace)
          const original = inventory(workspace)

          await assert.rejects(
            stageEdition(join(workspace, 'national'), withNeighbour(kind)),
            /Ambiguous regional history/,
          )
          assert.deepEqual(inventory(workspace), original)
        },
      )
    }

    it('rejects independently stored files with matching digests on reopen', async (t) => {
      const root = createTempDirectory(t)
      const input = withNeighbour(kind)
      const { manifest, files } = await buildRegionalRelease(input)
      for (const raw of Object.values(files)) put(root, Buffer.from(raw))
      const content = {
        schema: 'static-1',
        attribution: input.attribution,
        manifest,
      }
      const id = put(root, Buffer.from(canonical(content)))

      await assert.rejects(openEdition(root, id), /Ambiguous regional history/)
    })
  })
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
