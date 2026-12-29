import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { before, after } from '../examples/reset.ts'
import { stageEdition, openEdition } from '../src/ingest/edition.ts'
import { read } from '../src/ingest/store.ts'
import { createStaticCatalogue } from '../src/national/snapshot.ts'
import { latest, staticPage, staticVisits } from './static-refresh.mjs'

async function staged(files) {
  const root = mkdtempSync(join(tmpdir(), 'enket-reset-'))
  try {
    async function add(input) {
      const snapshot = await stageEdition(root, input)
      const { manifest } = await openEdition(root, snapshot)
      const file = manifest.files[0].sha256
      for (const id of [snapshot, file]) files.set('/v1/objects/' + id, read(root, id).toString())
      return { snapshot, file: '/v1/objects/' + file }
    }
    return [await add(before), await add(after)]
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

async function rapidMove(page, query) {
  const stalled = Promise.withResolvers()
  await page.route('**/v1/latest.json', (route) => stalled.resolve(route), { times: 1 })
  await page.evaluate((q) => {
    window.replies = []
    worker.onmessage = (e) => replies.push(e.data)
    worker.postMessage({
      staticVisit: { query: { ...q, home: { ...q.home, postcode: '9999' } }, refresh: true },
    })
  }, query)
  const old = await stalled.promise
  await page.evaluate(
    (query) => worker.postMessage({ staticVisit: { query, refresh: true } }),
    query,
  )
  await page.waitForFunction(() => replies.length > 0)
  await old.abort().catch(() => {})
  assert.deepEqual(await page.evaluate(() => replies.map((r) => r.route?.status)), ['available'])
}

function checkDay(comparison, home, changed) {
  const rows = Object.values(comparison.versions)
  const timed = rows.find((r) => r.label === 'Timed')
  const flat = rows.find((r) => r.label === 'Flat')
  const first = comparison.comparison.dailyOrder.shifted[0]
  assert.equal(comparison.versions[first].label, changed ? 'Flat' : 'Timed')
  assert.equal(flat.day.moveAppliances.purchasesAUD, '5.2')
  assert.equal(timed.day.moveAppliances.purchasesAUD, changed ? '6.4' : '4')
  assert.equal(timed.day.unchangedAUD, changed ? '7' : '6.4')
  assert.equal(
    timed.day.gridRefill?.purchasesAUD,
    home.battery ? (changed ? '6.6925' : '4.2925') : undefined,
  )
  assert.equal(
    timed.day.spareSolar?.purchasesAUD,
    home.battery && home.solar ? (changed ? '4.2925' : '3.6925') : undefined,
  )
  assert.equal(comparison.assumptions.solarKW, home.solar ? 10 : 0)
  assert.equal(comparison.assumptions.usableKWh, home.battery ? 32 : 0)
  assert.deepEqual(comparison.comparison.comparableKeys, [])
}

export async function checkReset(browser, source) {
  const files = new Map()
  const [a, b] = await staged(files)
  const pointer = (sequence, snapshot, previous) =>
    files.set(latest, JSON.stringify({ schema: 'static-1', sequence, snapshot, previous }))
  const { page, calls, setOffline } = await staticPage(browser, source, files)
  try {
    pointer(1, a.snapshot, null)
    const visit = await staticVisits(page, files, createStaticCatalogue)
    const homes = [true, false].flatMap((solar) =>
      [true, false].map((battery) => ({ postcode: '6100', solar, battery })),
    )
    const q = { at: after.generatedAt, home: homes[0] }
    await rapidMove(page, q)
    assert.deepEqual(calls.splice(0), [latest, '/v1/objects/' + a.snapshot, a.file])
    async function all(edition, changed) {
      await setOffline(false)
      for (const [i, home] of homes.entries()) {
        const response = await visit(
          { home, at: changed ? after.generatedAt : before.generatedAt },
          i === 0,
        )
        assert.equal(response.snapshot, edition.snapshot)
        checkDay(response.result.comparison, home, changed)
        if (i === 0) await setOffline(true)
      }
      assert.deepEqual(calls.splice(0), [latest, '/v1/objects/' + edition.snapshot, edition.file])
    }
    await all(a, false)
    pointer(2, b.snapshot, a.snapshot)
    const bytes = files.get(b.file)
    files.delete(b.file)
    await setOffline(false)
    assert.deepEqual(await visit(q, true), { failed: true })
    assert.deepEqual(calls.splice(0), [latest, '/v1/objects/' + b.snapshot, b.file])
    await setOffline(true)
    const retained = await visit({ ...q, at: before.reviewAfter, gridCharging: 'decline' }, false)
    assert.equal(retained.snapshot, a.snapshot)
    assert.equal(retained.freshness.ageMs, 604800000)
    assert.equal(retained.freshness.stale, true)
    const [replaced, withdrawn] = after.networks[0].projection.notices.map((n) => n.key)
    assert.equal(retained.result.comparison.versions[replaced].day.gridRefill, null)
    files.set(b.file, bytes)
    await all(b, true)
    const saved = await visit({ ...q, current: replaced, starredKeys: [withdrawn] }, false)
    assert.deepEqual(saved.result.comparison.reference.reasons, ['replaced'])
    assert.equal(saved.result.comparison.filters.retained[0].status, 'withdrawn')
    assert.deepEqual(calls, [])
    console.log(
      'National reset matched all four homes in Node and Chromium through interruption and recovery.',
    )
  } finally {
    await page.close()
  }
}
