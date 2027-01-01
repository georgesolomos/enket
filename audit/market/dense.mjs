// One postcode at a time for a cost measurement, never a proposed file layout.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { hash, canonical } from '../../src/ingest/store.ts'
import { stageEdition } from '../../src/ingest/edition.ts'
import { buildRegionalRelease } from '../../src/national/build.ts'
import { openRegion } from '../../src/national/compare.ts'
import { edition } from '../../test/helpers/edition.ts'
import { launchTestBrowser } from '../../test/helpers/chromium.ts'
import { staticPage, startWorker, closeStaticPage } from '../../test/worker/static-refresh.mjs'
import { homes } from './classify.ts'

const worker = readdirSync('dist/assets').filter((f) => /^worker-.*\.js$/.test(f))
assert.equal(worker.length, 1)
const source = readFileSync('dist/assets/' + worker[0], 'utf8')

function network(projection) {
  return { projection, termsSha256: hash(canonical(projection)) }
}
export async function rejectLarge(metadata, projection) {
  const root = mkdtempSync(join(tmpdir(), 'enket-limit-'))
  try {
    const networks = [network(projection)]
    await assert.rejects(
      stageEdition(root, { ...metadata, networks, attribution: ['Local diagnostic'] }),
      /Static file too large/,
    )
    assert.deepEqual(readdirSync(root), [])
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

async function roundTrip(page, staticVisit) {
  return page.evaluate(async (visit) => {
    const start = performance.now()
    const reply = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('Worker timeout')), 60000)
      window.rejectVisit = reject
      window.worker.onmessage = (event) => {
        clearTimeout(timer)
        resolve(event.data)
      }
      window.worker.postMessage({ staticVisit: visit })
    })
    const ms = performance.now() - start
    const values = reply.result.comparison
    return {
      ms: Math.round(ms),
      rows: Object.keys(values.versions).length,
      annual: values.comparison.comparableKeys.map((k) => [k, values.versions[k].annualAUD.value]),
      bytes: new TextEncoder().encode(JSON.stringify(reply)).length,
    }
  }, staticVisit)
}

export async function benchmark(metadata, projection) {
  const {
    distributor,
    sites: [{ postcode }],
  } = projection
  const start = performance.now()
  const data = await buildRegionalRelease({ ...metadata, networks: [network(projection)] })
  const built = performance.now()
  const file = data.files[distributor]
  const compare = await openRegion(data.manifest, file)
  const opened = performance.now()
  const browser = await launchTestBrowser()
  try {
    const site = await staticPage(browser, source, edition(data))
    const { page, calls } = site
    await startWorker(page, 'module')
    const samples = []
    for (const [i, home] of [...homes, homes[0]].entries()) {
      const query = { at: metadata.generatedAt, home: { postcode, ...home } }
      const before = performance.now()
      const node = compare(query, distributor)
      const ms = Math.round(performance.now() - before)
      const result = await roundTrip(page, { query, choice: distributor, refresh: i === 0 })
      const model = node.comparison
      assert.equal(result.rows, projection.rows.length)
      assert.deepEqual(
        result.annual,
        model.comparison.comparableKeys.map((k) => [k, model.versions[k].annualAUD.value]),
      )
      assert.equal(calls.length, 3)
      if (!i) await site.setOffline(true)
      samples.push({ node: ms, worker: result.ms, bytes: result.bytes })
    }
    await closeStaticPage(page)
    console.log(
      JSON.stringify({
        distributor,
        rows: projection.rows.length,
        build: Math.round(built - start),
        open: Math.round(opened - built),
        bytes: Buffer.byteLength(file),
        gzip: gzipSync(file).length,
        samples,
      }),
    )
  } finally {
    await browser.close()
  }
}
