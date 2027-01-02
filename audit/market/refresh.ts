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
import { execFile, execFileSync } from 'node:child_process'
import { promisify } from 'node:util'
import assert from 'node:assert/strict'
import { z } from 'zod'
import { manifest as schema } from '../../src/national/regions.ts'
import { digest, instant, postcode } from '../../src/national/terms.ts'
import { hash, atomic } from '../../src/ingest/store.ts'
import { changedLeaders, lostComparisons } from './monitor.ts'
import { baseline, local } from './local.ts'
export { baseline }

type Index = z.infer<typeof schema>
type Base = ReturnType<typeof baseline>
const outcome = z.object({
  status: z.enum(['annual', 'partial', 'excluded', 'gap']),
  reasons: z.array(z.string()).optional(),
  value: z.string().optional(),
})
const entry = z.object({
  endpoint: z.string(),
  planId: z.string(),
  lastUpdated: instant.nullable(),
  sha256: digest,
  distributor: z.string(),
  codes: z.array(postcode).min(1),
  homes: z.array(outcome).length(4),
})
function files(root: string, id: string) {
  const index = readFileSync(root + '/objects/' + id)
  assert.equal(hash(index), id)
  return schema.parse(JSON.parse(index.toString()).manifest)
}
export function outcomes(folder: string, i: number, manifest: Index, id: string) {
  const [header, ...rows] = readFileSync(folder + '/' + i, 'utf8')
    .trim()
    .split('\n')
    .map((x) => JSON.parse(x))
  const { distributor } = manifest.files[i]!
  assert.deepEqual(header, { id, distributor, at: manifest.generatedAt, count: rows.length })
  const records = z.array(entry).parse(rows)
  assert.ok(records.every((r) => r.distributor === distributor))
  return records
}
async function run(script: string, args: string[], path: string) {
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
function evidence(capture: string, previous: Base, old: Index) {
  const inputs = [
    'audit/discovery/endpoints.txt',
    '.enket/' + capture + '/events.ndjson',
    previous.report,
    ...old.files.map((_, i) => previous.ledger + '/' + i),
  ]
  if (previous.ownerPlans) inputs.push(previous.ownerPlans)
  if (previous.benefits) inputs.push(previous.benefits)
  const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' }).trim()
  return {
    revision: git('rev-parse', 'HEAD'),
    changes: git('status', '--porcelain', '--', 'src', 'audit', 'package-lock.json'),
    node: process.version,
    previous,
    inputs: inputs.map((path) => ({ path, sha256: hash(readFileSync(path)) })),
  }
}

export async function refresh(capture: string, previous: Base, root: string, at: string) {
  z.string()
    .regex(/^market-[\w-]+$/)
    .parse(capture)
  instant.parse(at)
  local.parse(root)
  const { store, id, ledger, benefits, ownerPlans } = previous
  const old = files(store, id)
  mkdirSync(root, { mode: 0o700 })
  const before = evidence(capture, previous, old)
  await run('process', [capture, previous.report], root + '/processing.ndjson')
  const next = root + '/store'
  await run(
    'automatic',
    [capture, store, id, next, at, benefits ?? '', ownerPlans ?? ''],
    root + '/build',
  )
  const snapshot = digest.parse(readFileSync(next + '-id', 'utf8'))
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
  const leaders = []
  let count = 0
  for (const [i, file] of current.files.entries()) {
    const earlier = outcomes(ledger, i, old, id)
    const later = outcomes(folder, i, current, snapshot)
    leaders.push({ distributor: file.distributor, changes: changedLeaders(earlier, later) })
    const changes = lostComparisons(earlier, later)
    for (const row of changes) appendFileSync(losses, JSON.stringify(row) + '\n')
    count += changes.length
  }
  atomic(root + '/leaders.json', leaders)
  assert.deepEqual(evidence(capture, previous, old), before, 'Inputs changed during assessment')
  const results = [
    'processing.ndjson',
    'build',
    'coverage',
    'leaders.json',
    'losses.ndjson',
    ...current.files.map((_, i) => 'ledger/' + i),
  ]
  atomic(root + '/evidence.json', {
    ...before,
    snapshot,
    generatedAt: current.generatedAt,
    rules: current.rulesId,
    builtAt: new Date().toISOString(),
    outputs: results.map((path) => ({ path, sha256: hash(readFileSync(root + '/' + path)) })),
  })
  writeFileSync(
    root + '/complete.json',
    JSON.stringify({ capture, snapshot, previous: id, lostScopes: count }),
    { flag: 'wx', mode: 0o600 },
  )
  console.log('Private comparison', snapshot, 'lost scopes', count)
}
if (import.meta.main) {
  const [capture, config, root, at] = process.argv.slice(2)
  assert.ok(capture && config && root)
  await refresh(capture, baseline(config), root, at ?? new Date().toISOString())
}
