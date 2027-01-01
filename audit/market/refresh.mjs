// Fresh private outputs only. An exception leaves the input and active
// pointer intact. The caller supplies a previously reconciled baseline.
import {
  openSync,
  closeSync,
  readFileSync,
  mkdirSync,
  writeFileSync,
  appendFileSync,
} from 'node:fs'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import assert from 'node:assert/strict'
import { hash } from '../../src/ingest/store.ts'
import { lostComparisons } from './monitor.ts'
import { z } from 'zod'

const local = z.string().regex(/^\.enket\/[\w/-]+$/)
export function baseline(path) {
  return z
    .strictObject({
      store: local,
      id: z.string().regex(/^[0-9a-f]{64}$/),
      ledger: local,
      report: z.string().regex(/^\.enket\/[\w/-]+(?:\.ndjson)?$/),
      benefits: z
        .string()
        .regex(/^\.enket\/[\w/-]+\.json$/)
        .optional(),
    })
    .parse(JSON.parse(readFileSync(path, 'utf8')))
}
function files(root, id) {
  const index = readFileSync(root + '/objects/' + id)
  assert.equal(hash(index), id)
  return JSON.parse(index).manifest
}
function outcomes(folder, i, manifest, id) {
  const [header, ...rows] = readFileSync(folder + '/' + i, 'utf8')
    .trim()
    .split('\n')
    .map((x) => JSON.parse(x))
  const { distributor } = manifest.files[i]
  assert.deepEqual(header, { id, distributor, at: manifest.generatedAt, count: rows.length })
  assert.ok(rows.every((r) => r.distributor === distributor))
  return rows
}
async function run(script, args, path) {
  const fd = openSync(path, 'wx', 0o600)
  try {
    const { stdout } = await promisify(execFile)(
      process.execPath,
      ['--max-old-space-size=8192', 'audit/market/' + script + '.mjs', ...args],
      { maxBuffer: 128 * 1024 * 1024 },
    )
    writeFileSync(fd, stdout)
  } finally {
    closeSync(fd)
  }
}
export async function refresh(capture, previous, root, at) {
  local.parse(root)
  const { store, id, ledger, benefits } = previous
  const old = files(store, id)
  mkdirSync(root, { mode: 0o700 })
  const next = root + '/store'
  await run(
    'automatic',
    [capture, store, id, next, at, ...(benefits ? [benefits] : [])],
    root + '/build',
  )
  const snapshot = readFileSync(next + '-id', 'utf8')
  const current = files(next, snapshot)
  assert.deepEqual(
    old.files.map((f) => f.distributor),
    current.files.map((f) => f.distributor),
  )
  const folder = root + '/ledger'
  mkdirSync(folder, { mode: 0o700 })
  const jobs = current.files.keys()
  async function worker() {
    for (const i of jobs) await run('outcomes', [next, snapshot, String(i)], folder + '/' + i)
  }
  await Promise.all([worker(), worker(), worker()])
  await run('coverage', [capture, next, snapshot, folder], root + '/coverage')
  const losses = root + '/losses.ndjson'
  writeFileSync(losses, '', { flag: 'wx', mode: 0o600 })
  let count = 0
  for (const i of current.files.keys()) {
    const changes = lostComparisons(
      outcomes(ledger, i, old, id),
      outcomes(folder, i, current, snapshot),
    )
    for (const row of changes) appendFileSync(losses, JSON.stringify(row) + '\n')
    count += changes.length
  }
  writeFileSync(
    root + '/complete.json',
    JSON.stringify({ capture, snapshot, previous: id, lostScopes: count }),
    { flag: 'wx', mode: 0o600 },
  )
  console.log('Private comparison', snapshot, 'lost scopes', count)
}
if (import.meta.main) {
  const [capture, config, root, at] = process.argv.slice(2)
  await refresh(capture, baseline(config), root, at ?? new Date().toISOString())
}
