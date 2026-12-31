import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { electricityPlans } from '../../src/ingest/snapshot.ts'
import { detailRequest, decodeResponse } from '../../src/ingest/source.ts'
import { hash } from '../../src/ingest/store.ts'
import { territory, exactDetail } from './inventory.ts'

export function archive(id) {
  if (!/^market-[\w-]+$/.test(id)) throw Error('Supply a market- identifier')
  const root = '.enket/' + id + '/'
  const events = readFileSync(root + 'events.ndjson', 'utf8')
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line))
  const finish = events.at(-1)
  assert.ok(Number.isInteger(finish.finished), 'Incomplete run')
  const files = new Map()
  for (const event of events.filter((e) => e.file)) {
    assert.equal(event.file, hash(event.spec.url))
    assert.ok(!files.has(event.file))
    files.set(event.file, event)
  }
  function read(spec) {
    const entry = files.get(hash(spec.url))
    if (!entry) throw Error('Missing response')
    assert.deepEqual(entry.spec, spec)
    const raw = readFileSync(root + entry.file)
    assert.equal(hash(raw), entry.sha)
    return { raw, entry }
  }
  return { events, at: finish.time, read }
}

export async function inventory(id) {
  const { events, at, read } = archive(id)
  const endpoints = readFileSync('audit/discovery/endpoints.txt', 'utf8').trim().split('\n')
  const failed = events.filter((e) => e.failed)
  const completed = events.filter((e) => e.complete)
  assert.deepEqual(
    [...completed.map((e) => e.complete), ...failed.map((e) => e.failed)].sort(),
    endpoints.sort(),
  )
  const rows = []
  for (const { complete: endpoint, count } of completed) {
    const rawPlans = new Map()
    const size = events.some((e) => e.restart === endpoint) ? 950 : 1000
    const plans = await electricityPlans(
      endpoint,
      async (spec) => {
        const { raw } = read(spec)
        for (const p of decodeResponse(raw).data.plans) rawPlans.set(p.planId, p)
        return raw
      },
      size,
    )
    assert.equal(plans.length, count)
    for (const { planId } of plans) {
      const plan = rawPlans.get(planId)
      const row = { endpoint, plan, ...territory(plan, at) }
      rows.push(row)
      try {
        const { raw, entry } = read(detailRequest(endpoint, planId))
        exactDetail(plan, raw)
        row.sha = entry.sha
      } catch (error) {
        row.error = error.message
      }
    }
  }
  assert.equal(rows.length, events.at(-1).finished)
  return { at, rows, failed, read }
}

if (import.meta.main) {
  const { at, rows, failed } = await inventory(process.argv[2])
  const current = rows.filter((r) => r.status === 'current')
  const routes = new Map()
  for (const { networks, codes } of current)
    for (const n of networks)
      for (const code of codes) {
        const k = n + '/' + code
        routes.set(k, (routes.get(k) ?? 0) + 1)
      }
  const counts = (group) =>
    Object.fromEntries(Object.entries(Object.groupBy(rows, group)).map(([k, v]) => [k, v.length]))
  console.log({
    at,
    failed: failed.length,
    details: counts((r) => r.error ?? 'matched'),
    dates: counts((r) => r.status),
    postcodes: new Set(current.flatMap((r) => r.codes)).size,
    routes: routes.size,
    scopes: [...routes.values()].reduce((a, b) => a + b, 0),
  })
}
