import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, it } from 'node:test'
import { catalogue, latest, recordAssessment } from '../../audit/market/local.ts'
import { stageEdition } from '../../src/ingest/edition.ts'
import { atomic, put } from '../../src/ingest/store.ts'
import { coast, dates, mixed, network } from '../fixtures/national.ts'
import { createTempDirectory } from '../helpers/temp-directory.ts'

async function prepare(root: string, name: string, generatedAt = dates.generatedAt) {
  const folder = '.enket/catalogues/' + name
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
    await assert.rejects(recordAssessment('.enket/scratch/next/store', next.id, root), /retained/)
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
    await assert.rejects(recordAssessment(store, id, root), /Corrupt object/)
  })
})

describe('Protect the running household comparison', () => {
  it('keeps the last preview after a corrupt replacement and scratch cleanup', async (t) => {
    const root = createTempDirectory(t)
    const old = await prepare(root, 'old')
    await recordAssessment(old.store, old.id, root)
    const bad = await prepare(root, 'bad', '2026-12-30T00:00:00Z')
    const { manifest } = JSON.parse(readFileSync(join(bad.path, 'objects', bad.id), 'utf8'))
    writeFileSync(join(bad.path, 'objects', manifest.files[0].sha256), 'damaged')
    await assert.rejects(recordAssessment(bad.store, bad.id, root), /Corrupt object/)
    const trial = await prepare(root, '../scratch/trial', '2026-12-31T00:00:00Z')
    await assert.rejects(recordAssessment(trial.store, trial.id, root), /retained/)
    rmSync(join(root, '.enket/scratch'), { recursive: true })
    assert.equal(latest(root)?.id, old.id)
    assert.ok((await catalogue(old.path, old.id)).has('/v1/latest.json'))
  })
})

it('switches only a successful collection and retains the comparison starting point', async (t) => {
  const root = createTempDirectory(t)
  const old = await prepare(root, 'original')
  const config = join(root, '.enket/market-baseline.json')
  atomic(config, { id: old.id, store: old.store, ledger: '.enket/ledger', report: '.enket/report' })
  const previous = readFileSync(config)
  const folder = 'market-test'
  const next = await prepare(root, folder, '2026-12-30T00:00:00Z')
  const dir = dirname(next.marker)
  const marker = { capture: folder, previous: old.id, snapshot: next.id, lostScopes: 0 }
  const report = {
    capture: folder,
    at: dates.generatedAt,
    current: 0,
    failed: [],
    missingDetails: 0,
  }
  const run = () =>
    execFileSync(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        `import {switchCollected} from '${new URL('../../audit/market/operator.ts', import.meta.url)}'; await switchCollected('market-test')`,
      ],
      { cwd: root, stdio: 'pipe' },
    )
  atomic(next.marker, { ...marker, lostScopes: 1 })
  writeFileSync(join(dir, 'build'), 'Changed dependencies []\n')
  assert.throws(run, /lost estimates/)
  atomic(next.marker, marker)
  writeFileSync(join(dir, 'build'), 'Changed dependencies ' + JSON.stringify(['a'.repeat(64)]))
  assert.throws(run, /changed source/)
  writeFileSync(join(dir, 'build'), 'Changed dependencies []\n')
  const writeReport = (missingDetails: number) =>
    writeFileSync(join(dir, 'processing.ndjson'), JSON.stringify({ ...report, missingDetails }))
  writeReport(1)
  assert.throws(run, /Incomplete capture/)
  assert.equal(latest(root)?.id, old.id)
  writeReport(0)
  run()
  assert.equal(latest(root)?.id, next.id)
  assert.deepEqual(readFileSync(config), previous)
})
