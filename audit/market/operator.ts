import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { z } from 'zod'
import { openEdition } from '../../src/ingest/edition.ts'
import { atomic, exclusive, hash, read } from '../../src/ingest/store.ts'
import { recheck } from '../../src/ingest/update.ts'
import { manifest, format, sharedAreas } from '../../src/national/regions.ts'
import { digest, instant, postcode } from '../../src/national/terms.ts'
import { pointer, objectLimit } from '../../src/static.ts'
import { outcomes } from './refresh.ts'
import { lostComparisons } from './monitor.ts'
import { assessment, baseline, latest, recordAssessment } from './local.ts'

const name = z.string().regex(/^[\w-]+$/)
const count = z.int().nonnegative()
const completion = z.object({
  capture: name,
  snapshot: digest,
  previous: digest,
  lostScopes: count,
})
const summary = z.object({
  capture: name,
  at: instant,
  failed: z.array(z.unknown()),
  missingDetails: count,
  current: count,
})
const config = '.enket/market-baseline.json'
const folders = '.enket/catalogues'
const json = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'))

function retained(folder: string) {
  const path = join(folders, name.parse(folder))
  const report = completion.parse(json(join(path, 'complete.json')))
  const target = assessment('.', { store: path + '/store', id: report.snapshot })
  return { folder, path, ...report, ...target }
}

function collection(candidate: ReturnType<typeof retained>) {
  const attempts = readdirSync('.enket')
    .filter((x) => /^market-[\w-]+$/.test(x))
    .flatMap((capture) => {
      const folder = join('.enket', capture)
      const file = join(folder, 'events.ndjson')
      if (!existsSync(file)) return []
      const last = readFileSync(file, 'utf8').trimEnd().split('\n').at(-1)
      const event = z
        .object({ time: instant, failedDetails: count.optional() })
        .parse(JSON.parse(last || '{}'))
      return [{ capture, at: event.time, failedDetails: event.failedDetails, folder }]
    })
  const last = attempts.sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0]
  if (!last) return null
  const path =
    (last.capture === candidate.capture ? candidate.path : last.folder) + '/processing.ndjson'
  if (!existsSync(path))
    return { ...last, review: 'Missing report. Check events and run process.mjs.' }
  const report = header(path, last.capture)
  if (report.at !== last.at) throw Error('Check collection and processing dates')
  return { ...last, ...report }
}

function header(path: string, capture: string) {
  const lines = readFileSync(path, 'utf8').trimEnd().split('\n')
  const report = summary.parse(JSON.parse(lines[0]!))
  if (lines.length !== report.current + 1) throw Error('Incomplete processing report')
  if (report.capture !== capture) throw Error('Wrong capture in processing report')
  return report
}

export async function served(origin = 'http://127.0.0.1:4177') {
  async function read(path: string) {
    const response = await fetch(origin + '/v1/' + path, {
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    })
    if (!response.ok) throw Error('Preview returned ' + response.status)
    return Buffer.from(await response.arrayBuffer())
  }
  const { snapshot: id } = pointer.parse(JSON.parse((await read('latest.json')).toString()))
  const bytes = await read('objects/' + id)
  if (hash(bytes) !== id) throw Error('Preview snapshot mismatch')
  return { id, generatedAt: manifest.parse(JSON.parse(bytes.toString()).manifest).generatedAt }
}

function dependencies(path: string) {
  const line = readFileSync(path + '/build', 'utf8')
    .split('\n')
    .find((row) => row.startsWith('Changed dependencies '))
  if (!line) throw Error('Check missing review dependencies')
  return z.array(digest).parse(JSON.parse(line.slice('Changed dependencies '.length)))
}

export function holds(lostScopes: number, changed: string[]) {
  const reasons = []
  if (lostScopes) reasons.push('Check lost estimates in losses.ndjson.')
  if (changed.length) reasons.push('Recheck changed source details listed in build.')
  return reasons
}

// Retain earlier calculation formats as history without loading them into the browser.
function compatible(folder: string) {
  const path = join(folders, folder)
  const marker = join(path, 'complete.json')
  if (!existsSync(marker)) return false
  const { snapshot } = completion.parse(json(marker))
  const raw = read(join(path, 'store'), snapshot, objectLimit)
  const { rulesId, schema } = z
    .object({ rulesId: z.string(), schema: z.string() })
    .parse(JSON.parse(raw.toString()).manifest)
  return rulesId === format.rulesId && schema === format.schema
}

async function status() {
  const base = assessment('.', baseline(config))
  const intended = latest()
  const [candidate] = readdirSync(folders)
    .filter(compatible)
    .map(retained)
    .sort((a, b) => Date.parse(b.generatedAt) - Date.parse(a.generatedAt))
  if (!candidate) throw Error('No retained assessments')
  const checks = recheck(await openEdition(candidate.store, candidate.id))
  const running = await served().catch((error: unknown) => ({ id: null, error: String(error) }))
  const capture = collection(candidate)
  const actions = holds(candidate.lostScopes, dependencies(candidate.path))
  if (existsSync(candidate.path + '/preview-losses.json'))
    actions.push('Investigate lost choices in preview-losses.json.')
  if (
    !capture ||
    capture.failedDetails !== 0 ||
    !('failed' in capture) ||
    capture.failed.length ||
    capture.missingDetails
  )
    actions.push('Hold updates. Reconcile the collection and retry in a new directory.')
  else if (capture.capture !== candidate.capture)
    actions.push('Check the new capture and assess it against the baseline.')
  if (checks.failed) actions.push('Inspect failed rows before continuing.')
  if (candidate.previous !== base.id && candidate.id !== base.id)
    actions.push(
      'The candidate used a different baseline. Reconcile both histories before advancing.',
    )
  if (candidate.id !== intended?.id)
    actions.push('Review the newer assessment before selecting it with preview.')
  if (running.id !== intended?.id) actions.push('Restart npm start and check the served ID again.')
  if (base.id !== intended?.id)
    actions.push(
      'The comparison still uses the earlier baseline. Advance only after independent replay.',
    )
  return { capture, base, candidate, checks, intended, running, actions }
}

// Only the collector calls this path. Offline assessments never switch the website.
export async function switchCollected(folder: string) {
  const next = retained(folder)
  const last = latest()
  if (folder !== next.capture || !last || next.previous !== baseline(config).id)
    throw Error('Check collection and baseline')
  const reasons = holds(next.lostScopes, dependencies(next.path))
  if (reasons.length) throw Error(reasons.join(' '))
  if (last.id !== next.previous) await comparePreview(last, next)
  return select('preview', folder, next.id, { base: next.previous, preview: last.id })
}

async function comparePreview(
  last: NonNullable<ReturnType<typeof latest>>,
  next: ReturnType<typeof retained>,
) {
  const old = await openEdition(last.store, last.id)
  const current = await openEdition(next.store, next.id)
  if (old.manifest.files.length !== current.manifest.files.length)
    throw Error('Check network inventory')
  const losses = []
  for (const [i, file] of old.manifest.files.entries()) {
    if (file.distributor !== current.manifest.files[i]?.distributor)
      throw Error('Check network order')
    const before = outcomes(dirname(last.store) + '/ledger', i, old.manifest, last.id)
    const after = outcomes(next.path + '/ledger', i, current.manifest, next.id)
    losses.push(...lostComparisons(before, after))
  }
  if (losses.length) {
    atomic(next.path + '/preview-losses.json', { previous: last.id, losses })
    throw Error('Check estimates lost from the running comparison in preview-losses.json')
  }
}

export async function select(
  command: 'preview' | 'advance',
  folder: string,
  id: string,
  expected?: { base: string; preview: string },
) {
  const next = retained(folder)
  if (next.id !== digest.parse(id)) throw Error('Review the exact snapshot')
  const report = next.path + '/processing.ndjson'
  const capture = header(report, next.capture)
  if (capture.failed.length || capture.missingDetails) throw Error('Incomplete capture')
  if (command === 'preview') {
    await recordAssessment(next.store, id, '.', expected)
    if (latest()?.id !== id) throw Error('A newer or equal date already exists')
    return latest()
  }
  const edition = await openEdition(next.store, id)
  if (recheck(edition).failed) throw Error('Failed collection')
  const ledger = next.path + '/ledger'
  for (const i of edition.manifest.files.keys()) {
    outcomes(ledger, i, edition.manifest, id)
  }
  if ((await served()).id !== id) throw Error('Check the running preview before advancing')
  return exclusive('.enket/market-site', async () => {
    const old = baseline(config)
    if (old.id !== next.previous || latest()?.id !== id)
      throw Error('Replay against the current baseline and verify preview first')
    atomic(next.path + '/baseline-before-' + old.id + '.json', old)
    atomic(config, { ...old, id, store: next.store, ledger, report })
    return baseline(config)
  })
}

function printChanges(path: string) {
  const file = join(path, 'leaders.json')
  if (!existsSync(file)) {
    console.log('Lowest annual estimates · changes not recorded in this older assessment')
    return
  }
  const networks = z
    .array(z.object({ changes: z.array(z.object({ choice: z.boolean() })) }))
    .parse(json(file))
  const changes = networks.flatMap((n) => n.changes)
  const choices = changes.filter((c) => c.choice).length
  console.log(
    'Lowest annual estimates · changed choices',
    choices,
    '· price alone',
    changes.length - choices,
  )
}

function printStatus({
  base,
  candidate,
  capture,
  intended,
  running,
  checks,
  actions,
}: Awaited<ReturnType<typeof status>>) {
  console.log('Latest collection', capture?.capture ?? 'unknown', capture?.at ?? '')
  if (capture && 'review' in capture) console.log(capture.review)
  if (capture && 'failed' in capture)
    console.log(
      'Current offers',
      capture.current,
      '· Failed sources',
      capture.failed.length,
      '· Missing records',
      capture.missingDetails,
    )
  printChanges(candidate.path)
  console.log('Earliest listed end', checks.firstOfferEnd ?? 'none listed')
  console.log(
    'Lost offer and supply combinations',
    candidate.lostScopes,
    'against',
    candidate.previous,
  )
  console.log('Comparison starts from', base.generatedAt, base.id)
  console.log('Latest assessment', candidate.folder, candidate.generatedAt, candidate.id)
  console.log('Website should show', intended?.generatedAt, intended?.id)
  if (running.id !== null) console.log('Website actually shows', running.generatedAt, running.id)
  else console.log('Website unavailable', running.error)
  for (const action of actions) console.log('•', action)
  if (!actions.length)
    console.log('Website and comparison agree. Check household results after any change.')
}

export async function trace(folder: string, network: string, code: string, planId: string) {
  const next = retained(folder)
  const edition = await openEdition(next.store, next.id)
  const i = edition.networks.findIndex((p) => p.distributor === network)
  const projection = edition.networks[i]
  if (!projection) throw Error('Check the network name')
  const areas = sharedAreas(projection)
  const rows = projection.rows.filter(
    (r) => r.planId === planId && (r.postcode === code || areas.get(r.key)?.includes(code)),
  )
  const ledger = outcomes(next.path + '/ledger', i, edition.manifest, next.id)
  const matches = ledger.filter((r) => r.planId === planId && r.codes.includes(code))
  if (!matches.length) throw Error('No matching ledger entry. Check the listing and supply.')
  return matches.map(({ codes: _, homes, ...revision }) => {
    const row = rows.find(
      (r) =>
        r.endpoint === revision.endpoint &&
        r.sha256 === revision.sha256 &&
        r.lastUpdated === revision.lastUpdated,
    )
    if (!row) throw Error('Ledger and supply disagree')
    return {
      snapshot: next.id,
      code,
      ...revision,
      name: row.name,
      controlledLoad: row.controlledLoad,
      reviewedAt: row.reviewedAt,
      checks: row.checks,
      results: { both: homes[0], battery: homes[1], solar: homes[2], neither: homes[3] },
    }
  })
}

if (import.meta.main) {
  const [command, folder, id, code, plan] = process.argv.slice(2)
  if (command === 'status') printStatus(await status())
  else if (command === 'trace' && folder && id && plan)
    console.log(JSON.stringify(await trace(folder, id, postcode.parse(code), plan), null, 2))
  else if ((command === 'preview' || command === 'advance') && folder && id)
    console.log(await select(command, folder, id))
  else
    throw Error(
      'Use status, trace <folder> <network> <postcode> <plan>, preview <folder> <snapshot>, or advance <folder> <snapshot>',
    )
}
