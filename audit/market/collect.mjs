import { switchCollected } from './operator.ts'
import { baseline, refresh } from './refresh.ts'
import { existsSync, appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { electricityPlans } from '../../src/ingest/snapshot.ts'
import { detailRequest, httpReader } from '../../src/ingest/source.ts'
import { hash } from '../../src/ingest/store.ts'
import { processingReport } from './process.mjs'

const endpoints = readFileSync('audit/discovery/endpoints.txt', 'utf8').trim().split('\n')
const root = '.enket/' + process.argv[2]
if (!/^market-[\w-]+$/.test(process.argv[2])) throw Error('Supply a fresh market- identifier')
mkdirSync(root, { mode: 0o700 })
const log = (event) =>
  appendFileSync(root + '/events.ndjson', JSON.stringify({ ...event, time: new Date() }) + '\n')
const get = httpReader()
async function capture(spec) {
  const attempts = []
  let bytes
  try {
    bytes = await get(spec, (a) => attempts.push(a))
  } catch (e) {
    log({ spec, attempts, error: e.message })
    throw e
  }
  const file = hash(Buffer.from(spec.url))
  writeFileSync(root + '/' + file, bytes, { flag: 'wx' })
  log({ spec, attempts, file, sha: hash(bytes) })
  return bytes
}
async function list(endpoint) {
  try {
    return await electricityPlans(endpoint, capture, 1000)
  } catch (e) {
    if (!e.message.startsWith('Duplicate plan')) throw e
    log({ restart: endpoint, reason: e.message })
    return electricityPlans(endpoint, capture, 950)
  }
}
async function pool(items, work) {
  const queue = items.values()
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      for (const item of queue) await work(item)
    }),
  )
}
const queue = []
await pool(endpoints, async (endpoint) => {
  try {
    const plans = await list(endpoint)
    log({ complete: endpoint, count: plans.length })
    for (const p of plans) queue.push(detailRequest(endpoint, p.planId))
  } catch (e) {
    log({ failed: endpoint, reason: e.message })
  }
})
log({ requested: queue.length })
let failed = 0
await pool(queue, async (spec) => {
  try {
    await capture(spec)
  } catch {
    failed++
  }
})
log({ finished: queue.length, failedDetails: failed })

// Keep the finished capture intact even if interpretation needs an update.
// A previous private report is optional. Never infer a withdrawal here.
const config = '.enket/market-baseline.json'
const prior = existsSync(config) ? baseline(config) : null
const { summary, text } = await processingReport(process.argv[2], process.argv[3] ?? prior?.report)
writeFileSync(root + '/processing.ndjson', text, { flag: 'wx', mode: 0o600 })
console.log('Private processing report', root + '/processing.ndjson')
console.log('Component gaps', summary.componentGaps)
if (summary.changes) console.log('New or changed gaps', summary.changes.alerts.length)
if (summary.failed.length || summary.missingDetails)
  console.log('Incomplete capture, check sources before comparison')
else if (prior) {
  mkdirSync('.enket/catalogues', { recursive: true, mode: 0o700 })
  const folder = process.argv[2]
  await refresh(folder, prior, '.enket/catalogues/' + folder, new Date().toISOString())
  await switchCollected(folder)
} else
  console.log(
    'Coverage change unknown. Supply a reconciled private baseline for the household replay.',
  )
