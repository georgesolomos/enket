import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import {
  rmSync,
  statSync,
  readFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  utimesSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { createTempDirectory } from '../../test/helpers/temp-directory.ts'
import { atomic, decodeText, exclusive, put, read, recoverWriter, retention } from './store.ts'

describe('interrupted local writers', () => {
  it('refuses a live or unidentified writer', async (t) => {
    const root = createTempDirectory(t)
    await exclusive(root, async () => {
      assert.throws(() => recoverWriter(root), /still running/)
      await assert.rejects(retention(root, { clean: true }), /EEXIST/)
    })
    mkdirSync(join(root, 'writer.lock'))
    assert.throws(() => recoverWriter(root), /Unknown writer lock/)
  })
  it('allows another writer after a killed process without publishing its staged pointer', async (t) => {
    const root = createTempDirectory(t)
    const path = join(root, 'latest.json')
    atomic(path, { snapshot: 'previous' })
    const child = spawnSync(process.execPath, [
      '--input-type=module',
      '-e',
      `
      import {exclusive,put} from '${new URL('./store.ts', import.meta.url).href}'
      import {writeFileSync} from 'node:fs'
      await exclusive(process.argv[1],async()=>{
        put(process.argv[1],Buffer.from('unpublished'))
        writeFileSync(process.argv[1]+'/latest.json.'+crypto.randomUUID(),'{')
        process.exit(45)
      })
    `,
      root,
    ])
    assert.equal(child.status, 45, child.stderr.toString())
    await assert.rejects(
      exclusive(root, async () => {}),
      /EEXIST/,
    )
    assert.deepEqual(recoverWriter(root), { recovered: child.pid })
    assert.equal((await retention(root)).objects, 1)
    assert.deepEqual(JSON.parse(readFileSync(path, 'utf8')), { snapshot: 'previous' })
    await exclusive(root, async () => atomic(path, { snapshot: 'next' }))
    assert.deepEqual(JSON.parse(readFileSync(path, 'utf8')), { snapshot: 'next' })
  })
  it('cleans staging on a failed rename', (t) => {
    const root = createTempDirectory(t)
    const path = join(root, 'latest.json')
    mkdirSync(path)
    assert.throws(() => atomic(path, {}))
    assert.deepEqual(readdirSync(root), ['latest.json'])
  })
})

it('retains all evidence and only cleans week-old staging on request', async (t) => {
  const root = createTempDirectory(t)
  const evidence = Buffer.from('receipt')
  const id = put(root, evidence)
  const object = join(root, 'objects', id)
  const old = [object + '.' + randomUUID(), join(root, 'latest.json.' + randomUUID())]
  const unrelated = join(root, 'notes.' + randomUUID())
  const recent = join(root, 'decisions.json.' + randomUUID())
  const then = Date.parse('2026-12-01T00:00:00Z')
  for (const name of [...old, unrelated, recent]) writeFileSync(name, 'partial')
  for (const name of [...old, object, unrelated]) utimesSync(name, then / 1000, then / 1000)
  utimesSync(recent, then / 1000 + 1, then / 1000 + 1)
  t.mock.timers.enable({ apis: ['Date'], now: then + 7 * 86400000 - 1 })
  assert.equal((await retention(root)).abandoned, 0)
  t.mock.timers.setTime(then + 7 * 86400000)
  const report = await retention(root)
  assert.deepEqual(report, { objects: 1, bytes: 7, abandoned: 2, removed: 0 })
  assert.deepEqual(await retention(root, { clean: true }), { ...report, removed: 2 })
  assert.deepEqual(read(root, id), evidence)
  assert.ok(existsSync(unrelated) && existsSync(recent))
  assert.equal((await retention(root)).abandoned, 0)
})

it('bounds requested bytes before hashing, including when reusing an existing object', (t) => {
  const root = createTempDirectory(t)
  const raw = Buffer.from('é')
  const id = put(root, raw)
  assert.deepEqual(read(root, id, 2), raw)
  assert.throws(() => read(root, id, 1), /Static file too large/)
  writeFileSync(join(root, 'objects', id), 'bad')
  assert.throws(() => read(root, id, 2), /Static file too large/)
  assert.throws(() => put(root, raw, 2), /Static file too large/)
  assert.throws(() => read(root, id), /Corrupt object/)
})

it('preserves valid replacement characters and rejects malformed UTF-8 without swallowing a BOM', () => {
  assert.equal(decodeText(Buffer.from('\uFFFD')), '\uFFFD')
  assert.throws(() => decodeText(Buffer.from([0xc3])), /encoded data/)
  assert.equal(decodeText(Buffer.from('\uFEFF{}')), '\uFEFF{}')
})

it('keeps a lost lock from masking the writer failure', async (t) => {
  const root = createTempDirectory(t)
  const lock = join(root, 'writer.lock')
  await assert.rejects(
    exclusive(root, async () => {
      assert.equal(statSync(lock).mode & 0o777, 0o700)
      rmSync(lock, { recursive: true })
      throw Error('capture interrupted')
    }),
    /capture interrupted/,
  )
})
it('inventories private and site staging without expanding cleanup', async (t) => {
  const root = createTempDirectory(t)
  const digest = 'a'.repeat(64)
  const names = [
    'diagnostic.json',
    'site/v1/latest.json',
    ...['receipts', 'reports', 'site/v1'].map((dir) => dir + '/objects/' + digest),
  ]
  for (const target of names) {
    const path = join(root, target + '.' + randomUUID())
    mkdirSync(join(path, '..'), { recursive: true })
    writeFileSync(path, 'staged')
    utimesSync(path, 1, 1)
  }
  assert.equal((await retention(root, { clean: true })).removed, 0)
  assert.equal((await retention(root)).abandoned, 5)
})
