import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { publicationCommand } from '../src/ingest/publish.ts'
import { read } from '../src/ingest/store.ts'
import { createStaticCatalogue } from '../src/home/snapshot.ts'
import { ausgrid } from '../src/ingest/regional-reviews.ts'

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
  await page.route('**/*', (route) => {
    const request = route.request()
    const url = request.url()
    if (url === origin + '/')
      return route.fulfill({ contentType: 'text/html', body: '<!doctype html>' })
    if (url === origin + '/worker.js')
      return route.fulfill({ contentType: 'text/javascript', body: source })
    const path = url.slice(origin.length)
    const valid =
      url.startsWith(origin + '/') &&
      request.method() === 'GET' &&
      !request.postData() &&
      !request.headers().referer &&
      !request.headers().cookie
    calls.push(valid ? path : 'unexpected')
    if (!valid || !responses.has(path)) return route.fulfill({ status: 503 })
    return route.fulfill({ contentType: 'application/json', body: responses.get(path) })
  })
  await page.goto(origin + '/')
  return { page, calls, setOffline: (offline) => page.context().setOffline(offline) }
}

export async function staticVisits(page, responses, createSession = createStaticCatalogue) {
  await page.evaluate(() => {
    window.worker = new Worker('/worker.js')
  })
  const local = createSession(async (path) => responses.get(path))
  const visit = async (query, refresh, choice) => {
    const result = await page.evaluate(
      (staticVisit) =>
        new Promise((resolve, reject) => {
          const worker = window.worker
          const timer = setTimeout(() => reject(Error('Static visit timeout')), 10000)
          worker.onmessage = (e) => {
            clearTimeout(timer)
            resolve(e.data)
          }
          worker.onerror = () => reject(Error('Static worker failed'))
          worker.postMessage({ staticVisit })
        }),
      { query, refresh, choice },
    )
    if (refresh && !result.failed) await local.refresh(query.home.postcode, choice)
    if (!result.failed) assert.deepEqual(result, local.compare(query, choice))
    return result
  }
  return visit
}

export async function checkStatic(browser, source) {
  const { first, second, responses } = await objects()
  const setPointer = (sequence, snapshot, previous) =>
    responses.set(latest, JSON.stringify({ schema: 'static-1', sequence, snapshot, previous }))
  setPointer(1, first.id, null)
  const { page, calls } = await staticPage(browser, source, responses)
  const compare = await staticVisits(page, responses)
  const visit = (query, refresh) => compare(query, refresh, 'Ausgrid')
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
  assert.deepEqual(await visit(saved, true), { failed: true })
  assert.deepEqual(calls.splice(0), [latest, '/v1/objects/' + second.id, file])
  await page.context().setOffline(true)
  const edit = await visit({ ...saved, at: '2027-01-05T00:00:00Z', gridCharging: 'decline' }, false)
  assert.equal(edit.sequence, 1)
  assert.equal(edit.result.freshness.stale, true)
  assert.equal(
    edit.result.comparison.versions[key].datedExamples.june.charging.conditional.firstChargeKWh,
    '0',
  )
  assert.deepEqual(calls, [])
  await page.context().setOffline(false)
  responses.set(file, raw)
  const withdrawn = await visit(saved, true)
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
  await page.close()
  console.log(
    'Static worker matched Node for offline edits, failed refresh, withdrawal and rollback.',
  )
}
