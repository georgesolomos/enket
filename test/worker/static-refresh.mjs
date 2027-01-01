import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { publicationCommand } from '../../src/ingest/publish.ts'
import { read } from '../../src/ingest/store.ts'
import { createStaticCatalogue } from '../../src/home/snapshot.ts'
import { createStaticCatalogue as createNationalCatalogue } from '../../src/national/snapshot.ts'
import { ausgrid } from '../../src/ingest/regional-reviews.ts'

async function objects() {
  const workspace = mkdtempSync(join(tmpdir(), 'enket-static-'))
  const responses = new Map()
  try {
    const build = async (name) => {
      const id = await publicationCommand(workspace, ['build', name])
      const { files } = await publicationCommand(workspace, ['validate', id])
      const file = files[0].sha256
      for (const sha of [id, file])
        responses.set('/v1/objects/' + sha, read(join(workspace, 'publication'), sha).toString())
      return { id, file }
    }
    return { first: await build('ausgrid'), second: await build('limited'), responses }
  } finally {
    rmSync(workspace, { recursive: true, force: true })
  }
}

export const latest = '/v1/latest.json'

// Use the exact staged bytes on an intercepted secure origin. No site or operator decision.
export async function staticPage(browser, source, responses, options) {
  const page = await browser.newPage(options)
  const origin = 'https://enket.invalid'
  const calls = []
  let stalled
  function stallPointer() {
    const waiting = Promise.withResolvers()
    stalled = waiting
    const timer = setTimeout(() => waiting.reject(Error('Missing pointer request')), 10000)
    return waiting.promise.finally(() => clearTimeout(timer))
  }
  const initial = new Map([
    [origin + '/', { contentType: 'text/html', body: '<!doctype html>' }],
    [origin + '/worker.js', { contentType: 'text/javascript', body: source }],
  ])
  await page.route('**/*', async (route) => {
    const request = route.request()
    const url = request.url()
    const asset = initial.get(url)
    if (asset && request.method() === 'GET') {
      initial.delete(url)
      return route.fulfill(asset)
    }
    const headers = await request.allHeaders()
    const path = url.slice(origin.length)
    const valid =
      url.startsWith(origin + '/') &&
      request.method() === 'GET' &&
      !request.postData() &&
      !headers.referer &&
      !headers.cookie &&
      !headers.authorization &&
      !Object.values(headers).some((value) => value.includes('private-marker')) &&
      (path === latest || /^\/v1\/objects\/[a-f0-9]{64}$/.test(path))
    calls.push(valid ? path : 'unexpected')
    if (valid && path === latest && stalled) {
      stalled.resolve(route)
      stalled = undefined
      return
    }
    if (!valid || !responses.has(path)) return route.fulfill({ status: 503 })
    return route.fulfill({ contentType: 'application/json', body: responses.get(path) })
  })
  await page.goto(origin + '/')
  return { page, calls, stallPointer, setOffline: (offline) => page.context().setOffline(offline) }
}

export const nationalWorker = { type: 'module', createSession: createNationalCatalogue }
const classicWorker = { type: 'classic', createSession: createStaticCatalogue }

export async function startWorker(page, type) {
  await page.evaluate((type) => {
    window.worker = new Worker('/worker.js', { type })
    // A load error can arrive before the first visit. Never forward arbitrary error text.
    worker.onerror = (event) => {
      event.preventDefault()
      window.workerError = Error('Static worker failed at line ' + event.lineno)
      window.rejectVisit?.(workerError)
    }
  }, type)
}

export async function closeStaticPage(page) {
  try {
    await page.evaluate(() => window.worker?.terminate())
  } finally {
    await page.close()
  }
}

export function postToWorker(page, message) {
  return page.evaluate(async (message) => {
    if (window.workerError) throw window.workerError
    const { promise, resolve, reject } = Promise.withResolvers()
    // Allow the catalogue's own 15 second deadline to fire first.
    const timer = setTimeout(() => reject(Error('Static visit timeout')), 20000)
    try {
      window.rejectVisit = reject
      worker.onmessage = (event) => resolve(event.data)
      worker.onmessageerror = () => reject(Error('Invalid worker reply'))
      worker.postMessage(message)
      return await promise
    } finally {
      clearTimeout(timer)
      worker.onmessage = worker.onmessageerror = window.rejectVisit = null
    }
  }, message)
}

// Check the failed operation explicitly. A failed comparison can follow a successful install.
async function nodeVisit(local, { query, refresh, choice }, failure) {
  if (failure?.refresh) {
    assert.equal(refresh, true)
    await assert.rejects(
      local.refresh(query.home.postcode, choice),
      failure.refresh,
      'Node refresh',
    )
    return { failed: true }
  }
  if (refresh) await local.refresh(query.home.postcode, choice)
  if (failure?.compare) {
    assert.throws(() => local.compare(query, choice), failure.compare, 'Node comparison')
    return { failed: true }
  }
  return local.compare(query, choice)
}

export async function staticVisits(
  { page, calls },
  responses,
  { type, createSession } = classicWorker,
) {
  await startWorker(page, type)
  const reads = []
  const local = createSession(async (path) => {
    reads.push(path)
    if (!responses.has(path)) throw Error('Static download failed')
    const body = responses.get(path)
    if (typeof body === 'string') return body
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(body)
  })
  return async (query, refresh, choice, failure) => {
    const staticVisit = { query, refresh, choice }
    const start = calls.length
    const [browser, node] = await Promise.allSettled([
      postToWorker(page, { staticVisit }),
      nodeVisit(local, staticVisit, failure),
    ])
    if (node.status === 'rejected') throw node.reason
    if (browser.status === 'rejected') throw browser.reason
    assert.deepEqual(reads.splice(0), calls.slice(start), 'Node and Chromium request paths')
    assert.deepEqual(browser.value, node.value)
    return browser.value
  }
}

export async function checkStatic(browser, source) {
  const { first, second, responses } = await objects()
  const setPointer = (sequence, snapshot, previous) =>
    responses.set(latest, JSON.stringify({ schema: 'static-1', sequence, snapshot, previous }))
  setPointer(1, first.id, null)
  const { page, calls } = await staticPage(browser, source, responses)
  try {
    await checkUpdates(page, calls, responses, first, second, setPointer)
  } finally {
    await closeStaticPage(page)
  }
}

async function checkUpdates(page, calls, responses, first, second, setPointer) {
  const compare = await staticVisits({ page, calls }, responses)
  const visit = (query, refresh, failure) => compare(query, refresh, 'Ausgrid', failure)
  const at = '2026-12-29T04:00:00Z'
  const home = { postcode: '2250', solar: false, battery: true }
  const key = ausgrid[0].keys['2250']
  const saved = { at, home, current: key, starredKeys: [key] }
  const before = await visit({ at, home }, true)
  assert.ok(before.result.comparison.versions[key])
  assert.deepEqual(calls.splice(0), [
    latest,
    '/v1/objects/' + first.id,
    '/v1/objects/' + first.file,
  ])
  await page.context().setOffline(true)
  for (const solar of [true, false])
    for (const battery of [true, false])
      assert.ok((await visit({ at, home: { ...home, solar, battery } }, false)).result)
  assert.deepEqual(calls, [])
  await page.context().setOffline(false)
  setPointer(2, second.id, first.id)
  const file = '/v1/objects/' + second.file
  const raw = responses.get(file)
  responses.delete(file)
  assert.deepEqual(await visit(saved, true, { refresh: /Static download failed/ }), {
    failed: true,
  })
  assert.deepEqual(calls.splice(0), [latest, '/v1/objects/' + second.id, file])
  await page.context().setOffline(true)
  const edit = await visit({ ...saved, at: '2027-01-05T00:00:00Z', gridCharging: 'decline' }, false)
  assert.equal(edit.sequence, 1)
  assert.equal(edit.result.freshness.stale, false)
  assert.equal(
    edit.result.comparison.versions[key].datedExamples.june.charging.conditional.firstChargeKWh,
    '0',
  )
  assert.deepEqual(calls, [])
  await page.context().setOffline(false)
  responses.set(file, raw)
  // The classic fixture validates at comparison. A bad time must still install edition two.
  await visit({ ...saved, at: 'invalid' }, true, { compare: { name: 'ZodError' } })
  assert.deepEqual(calls.splice(0), [latest, '/v1/objects/' + second.id, file])
  await page.context().setOffline(true)
  const installed = await visit(saved, false)
  assert.equal(installed.snapshot, second.id)
  assert.deepEqual(calls, [])
  await page.context().setOffline(false)
  const withdrawn = await visit(saved, true)
  assert.deepEqual(installed, withdrawn)
  assert.deepEqual(withdrawn.result.comparison.reference, {
    key,
    status: 'held',
    reasons: ['missing-revision'],
  })
  setPointer(3, first.id, second.id)
  const restored = await visit(saved, true)
  assert.equal(restored.sequence, 3)
  assert.ok(restored.result.comparison.versions[key])
  assert.deepEqual(calls, [
    latest,
    '/v1/objects/' + second.id,
    file,
    latest,
    '/v1/objects/' + first.id,
    '/v1/objects/' + first.file,
  ])
  console.log(
    'Static worker matched Node for offline edits, failed refresh, withdrawal and rollback.',
  )
}
