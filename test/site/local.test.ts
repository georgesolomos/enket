import assert from 'node:assert/strict'
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { catalogue, latest, recordAssessment } from '../../audit/market/local.ts'
import { stageEdition } from '../../src/ingest/edition.ts'
import { atomic, put } from '../../src/ingest/store.ts'
import { coast, dates, mixed, network } from '../fixtures/national.ts'
import { createTempDirectory } from '../helpers/temp-directory.ts'

async function prepare(root: string, name: string, generatedAt = dates.generatedAt) {
  const folder = '.enket/' + name
  const store = folder + '/store'
  const path = join(root, store)
  const id = await stageEdition(path, {
    ...dates,
    generatedAt,
    attribution: ['Test only'],
    locations: [{ postcode: coast.postcode, networks: [coast.distributor] }],
    networks: [network(mixed())],
  })
  const marker = join(root, folder, 'complete.json')
  atomic(marker, { snapshot: id })
  return { id, store, path, marker }
}

describe('One local website', () => {
  it('uses examples only on an unconfigured checkout', (t) => {
    const root = createTempDirectory(t)
    assert.equal(latest(root), undefined)
    atomic(join(root, '.enket/market-baseline.json'), { store: '../other' })
    assert.throws(() => latest(root))
  })

  it('advances after completion, ignoring older replays without changing the review baseline', async (t) => {
    const root = createTempDirectory(t)
    const { id, store } = await prepare(root, 'first')
    const config = join(root, '.enket/market-baseline.json')
    atomic(config, { id, store, ledger: '.enket/ledger', report: '.enket/report' })
    const original = readFileSync(config)
    assert.equal(latest(root)?.id, id)
    const next = await prepare(root, 'next', '2026-12-30T00:00:00Z')
    rmSync(next.marker)
    await assert.rejects(recordAssessment(next.store, next.id, root), /complete.json/)
    atomic(next.marker, { snapshot: id })
    await assert.rejects(recordAssessment(next.store, next.id, root), /does not match/)
    assert.equal(latest(root)?.id, id)
    atomic(next.marker, { snapshot: next.id })
    await recordAssessment(next.store, next.id, root)
    assert.equal(latest(root)?.id, next.id)
    const older = await prepare(root, 'replay', '2026-12-30T01:00:00+10:00')
    await recordAssessment(older.store, older.id, root)
    assert.equal(latest(root)?.id, next.id)
    assert.deepEqual(readFileSync(config), original)
  })

  it('exposes only verified files and refuses corrupt data even without a baseline', async (t) => {
    const root = createTempDirectory(t)
    const { id, store, path } = await prepare(root, 'first')
    await recordAssessment(store, id, root)
    assert.equal(latest(root)?.id, id)
    put(path, Buffer.from('Unrelated private material'))
    const files = await catalogue(path, id)
    assert.equal(files.size, 3)
    assert.equal(JSON.parse(files.get('/v1/latest.json')!).snapshot, id)
    const { manifest } = JSON.parse(files.get('/v1/objects/' + id)!)
    const key = manifest.files[0].sha256
    assert.ok(files.has('/v1/objects/' + key))
    writeFileSync(join(path, 'objects', key), 'Damaged')
    await assert.rejects(catalogue(path, id), /Corrupt object/)
  })
})
