import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { before, after } from '../../examples/reset.ts'
import { stageEdition, openEdition } from '../../src/ingest/edition.ts'
import { hash, read } from '../../src/ingest/store.ts'
import { query, malformed, slow } from '../fixtures/worker.ts'
import {
  latest,
  staticPage,
  staticVisits,
  nationalWorker,
  closeStaticPage,
  postToWorker,
} from './static-refresh.mjs'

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

// Keep recording through release and a distinct round trip. A late failure must not
// disappear between visits or be mistaken for the answer to the next edit.
async function interrupt({ page, calls, setOffline, stallPointer }, visit, a, oldPointer, action) {
  await setOffline(false)
  const move = action === 'move'
  const stalled = stallPointer()
  await page.evaluate((query) => {
    window.replies = []
    window.recordReply = ({ data }) => replies.push(data.result?.comparison.assumptions.eveningKWh)
    worker.addEventListener('message', recordReply)
    worker.postMessage({
      staticVisit: {
        query: { ...query, home: { ...query.home, postcode: '9999' } },
        refresh: true,
      },
    })
  }, query)
  const old = await stalled
  try {
    const active = await visit(query, move)
    assert.equal(active.snapshot, a.snapshot)
    assert.deepEqual(
      calls.splice(0),
      move ? [latest, latest, '/v1/objects/' + a.snapshot, a.file] : [latest],
    )
  } finally {
    await old.fulfill({ contentType: 'application/json', body: oldPointer })
  }
  await setOffline(true)
  const edited = await visit({ ...query, home: { ...query.home, eveningKWh: 5 } }, false)
  assert.equal(edited.snapshot, a.snapshot)
  assert.deepEqual(
    await page.evaluate(() => {
      worker.removeEventListener('message', recordReply)
      return replies
    }),
    [8, 5],
  )
  assert.deepEqual(calls, [])
}

async function invalidEdits({ page, calls }, visit) {
  for (const [name, message] of malformed) {
    assert.deepEqual(await postToWorker(page, message), { failed: true }, name)
    assert.deepEqual(calls, [], name)
  }
  const early = await visit({ ...query, at: slow }, false)
  assert.equal(early.freshness.clockBehind, true)
  assert.equal(early.result, null)
  const outside = await visit({ ...query, home: { ...query.home, postcode: '9999' } }, false)
  assert.equal(outside.route.status, 'unsupported')
  assert.equal(outside.result, null)
  assert.deepEqual(calls, [])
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

async function fourHomes({ calls, setOffline }, visit, edition, changed) {
  await setOffline(false)
  const at = changed ? after.generatedAt : before.generatedAt
  let refresh = true
  for (const solar of [true, false]) {
    for (const battery of [true, false]) {
      const home = { postcode: '6100', solar, battery }
      const response = await visit({ home, at }, refresh)
      assert.equal(response.snapshot, edition.snapshot)
      checkDay(response.result.comparison, home, changed)
      if (refresh) {
        assert.deepEqual(calls.splice(0), [latest, '/v1/objects/' + edition.snapshot, edition.file])
        await setOffline(true)
        refresh = false
      }
      const edit = await visit({ at, home: { ...home, eveningKWh: 5 } }, false)
      assert.equal(edit.result.comparison.assumptions.eveningKWh, 5)
      assert.deepEqual(calls, [])
    }
  }
}

async function rejectReplacements({ calls, setOffline }, visit, files, a, b) {
  const snapshot = '/v1/objects/' + b.snapshot
  const pointer = files.get(latest)
  const body = files.get(b.file)
  const padded = files.get(snapshot) + '\n'
  const digest = hash(padded)
  files.set('/v1/objects/' + digest, padded)
  const noncanonical = JSON.stringify({ ...JSON.parse(pointer), snapshot: digest })
  const timed = before.networks[0].projection.rows.find((r) => r.name === 'Timed')
  for (const [path, replacement, error, paths] of [
    [latest, '{', SyntaxError, [latest]],
    [latest, Buffer.from([0xff]), TypeError, [latest]],
    [
      latest,
      pointer.replace('{', '{"unexpected":true,'),
      { name: 'ZodError', message: /unexpected/ },
      [latest],
    ],
    [latest, noncanonical, /Noncanonical snapshot/, [latest, '/v1/objects/' + digest]],
    [b.file, files.get(a.file), /Wrong network file/, [latest, snapshot, b.file]],
    [b.file, undefined, /Static download failed/, [latest, snapshot, b.file]],
  ]) {
    await setOffline(false)
    if (replacement === undefined) files.delete(path)
    else files.set(path, replacement)
    assert.deepEqual(
      await visit({ ...query, search: 'private-marker' }, true, undefined, { refresh: error }),
      { failed: true },
    )
    assert.deepEqual(calls.splice(0), paths)
    await setOffline(true)
    const retained = await visit(
      { ...query, at: before.reviewAfter, gridCharging: 'decline' },
      false,
    )
    assert.equal(retained.snapshot, a.snapshot)
    assert.equal(retained.sequence, 1)
    assert.equal(retained.freshness.ageMs, 604800000)
    assert.equal(retained.freshness.stale, false)
    assert.equal(retained.result.sources[timed.key].ageMs, 604800000)
    const { comparison, versions } = retained.result.comparison
    assert.equal(comparison.dailyOrder.shifted[0], timed.key)
    assert.equal(versions[timed.key].day.moveAppliances.purchasesAUD, '4')
    assert.equal(versions[timed.key].day.gridRefill, null)
    assert.deepEqual(calls, [])
    files.set(latest, pointer)
    files.set(b.file, body)
  }
}

export async function checkReset(browser, source) {
  const files = new Map()
  const [a, b] = await staged(files)
  const pointer = (sequence, snapshot, previous) =>
    files.set(latest, JSON.stringify({ schema: 'static-1', sequence, snapshot, previous }))
  // Force module syntax even if this build happens to have no exports.
  const session = await staticPage(browser, source + '\nexport {};', files)
  const { page, calls, setOffline } = session
  let diagnostic = false
  page.on('pageerror', () => {
    diagnostic = true
  })
  page.on('console', () => {
    diagnostic = true
  })
  try {
    pointer(1, a.snapshot, null)
    const visit = await staticVisits(session, files, nationalWorker)
    await visit(query, false, undefined, { compare: /No verified release/ })
    assert.deepEqual(calls, [])
    await interrupt(session, visit, a, files.get(latest), 'move')
    await fourHomes(session, visit, a, false)
    pointer(2, b.snapshot, a.snapshot)
    await invalidEdits(session, visit)
    await interrupt(session, visit, a, files.get(latest), 'offline edit')
    await rejectReplacements(session, visit, files, a, b)
    await fourHomes(session, visit, b, true)
    const [replaced, withdrawn] = after.networks[0].projection.notices.map((n) => n.key)
    const saved = { ...query, current: replaced, starredKeys: [withdrawn] }
    const active = await visit(saved, false)
    assert.deepEqual(active.result.comparison.reference.reasons, ['replaced'])
    assert.equal(active.result.comparison.filters.retained[0].status, 'withdrawn')
    assert.equal(active.result.comparison.versions[withdrawn], undefined)
    assert.deepEqual(calls, [])

    pointer(1, a.snapshot, null)
    await setOffline(false)
    await visit(saved, true, undefined, { refresh: /Older publication/ })
    assert.deepEqual(calls.splice(0), [latest])
    await setOffline(true)
    assert.deepEqual(await visit(saved, false), active)
    assert.deepEqual(calls, [])
    assert.equal(diagnostic, false, 'Unexpected console output or uncaught error')
    console.log(
      'National reset matched all four homes in Node and Chromium through interruption and recovery.',
    )
  } finally {
    await closeStaticPage(page)
  }
}
