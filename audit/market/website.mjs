import assert from 'node:assert/strict'
import { readFileSync, readdirSync, mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { gzipSync } from 'node:zlib'
import { amount } from '../../site/format.ts'
import { expect } from '@playwright/test'
import { buildRegionalRelease } from '../../src/national/build.ts'
import { openRegion } from '../../src/national/compare.ts'
import { stageEdition } from '../../src/ingest/edition.ts'
import { canonical, hash } from '../../src/ingest/store.ts'
import { objectLimit } from '../../src/static.ts'
import { preview } from '../../test/site/server.ts'
import { edition } from '../../test/helpers/edition.ts'
import { staticPage, startWorker, closeStaticPage } from '../../test/worker/static-refresh.mjs'
import { launchTestBrowser } from '../../test/helpers/chromium.ts'
import { initialSettings, queryFor } from '../../site/comparison.ts'
import { Worker, workerData } from 'node:worker_threads'
import { denseSelection, marketSelection, routeDigests, triple } from './selection.mjs'
import { homes } from './classify.ts'
import { measures } from './outcomes.ts'

const worker = readdirSync('dist/assets').filter((f) => /^worker-.*\.js$/.test(f))
assert.equal(worker.length, 1)
const source = readFileSync('dist/assets/' + worker[0], 'utf8')
const expected = routeDigests()
const prices = workerData?.prices ?? process.argv.includes('--prices')
const full = prices || process.argv.includes('--all') || !!workerData
const annual = full
  ? JSON.parse(readFileSync(prices ? '.enket/p13c/counts.json' : '.enket/p13b/counts.json'))
  : null
if (full)
  assert.equal(
    hash(canonical(annual)),
    prices
      ? 'b1423d97c4342f9035b6c78369de2963e974753cea2512d9dc50ea4798f3e431'
      : '4f1c85c51a730b762f4ebf9944685abe3615864d4fc4c57b03b71890e4098cde',
  )
const emit = (data) => console.log(JSON.stringify(data))
async function build(input) {
  const dir = mkdtempSync(join(tmpdir(), 'enket-website-'))
  try {
    const stage = (where) =>
      stageEdition(join(dir, where), { ...input, attribution: ['Private exercise only'] })
    const id = await stage('first')
    assert.equal(await stage('second'), id)
    const start = performance.now()
    const release = await buildRegionalRelease(input)
    const files = edition(release)
    assert.equal(JSON.parse(files.get('/v1/latest.json')).snapshot, id)
    emit({
      snapshot: id,
      bytes: Buffer.byteLength(files.get('/v1/objects/' + id)),
      build: Math.round(performance.now() - start),
    })
    return { manifest: release.manifest, raw: release.files, responses: files }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

// Compare the actual module worker with Node. Hash the complete set of
// unpriced and reviewed identities in the browser before returning counts.
async function visit(page, query, choice, refresh) {
  return page.evaluate(
    async (staticVisit) => {
      const start = performance.now()
      const reply = await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(Error('Visit timeout')), 30000)
        window.rejectVisit = reject
        worker.onmessage = (e) => {
          clearTimeout(timer)
          resolve(e.data)
        }
        worker.postMessage({ staticVisit })
      })
      const elapsed = Math.round(performance.now() - start)
      if (!reply.result) return reply
      const model = reply.result.comparison
      const data = [...(model.listings ?? []), ...Object.values(model.versions).map((v) => v.facts)]
        .map((r) => [r.endpoint, r.planId, r.lastUpdated])
        .sort()
      const buf = await crypto.subtle.digest(
        'SHA-256',
        new TextEncoder().encode(JSON.stringify(data)),
      )
      const digest = Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join(
        '',
      )
      const payload = staticVisit.refresh
        ? new TextEncoder().encode(JSON.stringify(reply)).length
        : undefined
      delete model.listings
      const bytes = await crypto.subtle.digest(
        'SHA-256',
        new TextEncoder().encode(JSON.stringify(reply.result)),
      )
      return {
        digest,
        count: data.length,
        elapsed,
        payload,
        result: Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join(''),
      }
    },
    { query, choice, refresh },
  )
}

async function recovery(site, responses, query, choice, original) {
  const latest = '/v1/latest.json'
  const pointer = responses.get(latest)
  const { snapshot } = JSON.parse(pointer)
  const old = JSON.parse(responses.get('/v1/objects/' + snapshot))
  old.manifest.schema = 'regional-7'
  const incompatible = canonical(old)
  const next = hash(incompatible)
  const file = '/v1/objects/' + original.sha256
  const raw = responses.get(file)
  responses.set('/v1/objects/' + next, incompatible)
  await site.setOffline(false)
  for (const error of ['incompatible', 'missing', 'oversize']) {
    if (error === 'incompatible')
      responses.set(
        latest,
        canonical({ schema: 'static-1', sequence: 2, previous: snapshot, snapshot: next }),
      )
    if (error === 'missing') responses.delete(file)
    if (error === 'oversize') responses.set(file, 'x'.repeat(objectLimit + 1))
    assert.deepEqual(await visit(site.page, query, choice, true), { failed: true })
    responses.set(latest, pointer)
    responses.set(file, raw)
    assert.equal(
      (await visit(site.page, query, choice, false)).result,
      hash(JSON.stringify(original)),
    )
  }
  assert.equal((await visit(site.page, query, choice, true)).result, hash(JSON.stringify(original)))
}
// Preserve all three picks and the close decision for private reconciliation.
function choices({ versions, comparison: c }) {
  const id = (key) => key && versions[key].facts.planId
  return {
    picks: [c.annualPick, c.summerPick, c.winterPick].map(id),
    ties: [c.leadingPair.tie ?? false, c.summerTie, c.winterTie],
    close: c.leadingPair.close,
    rows: Object.values(versions).map((v) => ({
      id: v.facts.planId,
      year: v.annualAUD.value ?? v.annualAUD.reasons,
      summer: v.summer?.netAUD.value,
      winter: v.winter?.netAUD.value,
      blocked: v.blocks,
    })),
  }
}

// Repeat each distinct comparison with an exact reference while offline.
async function reference(site, compare, query, choice, distributor, model) {
  const current = model.comparison.annualPick
  if (!current) return
  const { endpoint, planId } = model.versions[current].facts
  const request = { ...query, current, lookup: { endpoint, planId } }
  const local = compare(request, distributor)
  const result = local.comparison
  assert.deepEqual(result.lookup, [current])
  assert.equal(result.reference.key, current)
  assert.equal(result.reference.annualAUD, model.versions[current].annualAUD.value)
  assert.ok(!result.recommendations.suggestedKeys.includes(current))
  const [first, second] = model.comparison.comparableKeys
  assert.equal(first, current)
  if (second) assert.deepEqual(result.reference.differences[second], model.comparison.leadingPair)
  delete result.listings
  const remote = await visit(site.page, request, choice, false)
  assert.equal(remote.result, hash(JSON.stringify(local)))
}

async function network(browser, data, p) {
  const { distributor, sites } = p
  const raw = data.raw[distributor]
  const begin = performance.now()
  const compare = await openRegion(data.manifest, raw)
  const opened = Math.round(performance.now() - begin)
  const responses = new Map(data.responses)
  const site = await staticPage(browser, source, responses)
  const at = data.manifest.generatedAt
  const results = []
  const visits = []
  const references = new Set()
  try {
    await startWorker(site.page, 'module')
    const ordered = sites.toSorted(
      (a, b) => Number(b.postcode === '2113') - Number(a.postcode === '2113'),
    )
    for (const { postcode, confirmArea } of ordered) {
      const choice = confirmArea ? { distributor, confirmArea } : distributor
      const route = distributor + '/' + postcode
      const answers = []
      for (const home of homes) {
        const query = full
          ? {
              ...queryFor({ ...home, postcode }, initialSettings(), at),
              // The frozen ledger withholds years with expiring prices.
              estimateAtListedRates: false,
            }
          : { at, home: { ...home, postcode } }
        const start = performance.now()
        const local = compare(query, distributor)
        const ms = Math.round(performance.now() - start)
        const remote = await visit(site.page, query, choice, !visits.length)
        if (!visits.length) await site.setOffline(true)
        const model = local.comparison
        const offers = [
          ...(model.listings ?? []),
          ...Object.values(model.versions).map((r) => r.facts),
        ]
        assert.deepEqual(
          model.comparison.matchingKeys.toSorted(),
          Object.keys(model.versions).sort(),
        )
        if (full && expected[route])
          assert.deepEqual(
            model.comparison.comparableKeys.toSorted(),
            annual[route][home.solar ? 0 : 1],
            route,
          )
        const digest = hash(JSON.stringify(offers.map(triple).sort()))
        if (expected[route]) assert.equal(digest, expected[route], route)
        else assert.ok(offers.length && offers.every((r) => r.offerType === 'manual'))
        assert.equal(remote.digest, digest, route)
        assert.equal(remote.count, offers.length)
        delete model.listings
        assert.equal(remote.result, hash(JSON.stringify(local)), route)
        visits.push({ node: ms, worker: remote.elapsed, bytes: remote.payload })
        const answer = measures(model, offers.length)
        if (prices) {
          answer.choices = choices(model)
          const group = JSON.stringify([home, answer.choices])
          if (answer.annual && !references.has(group)) {
            await reference(site, compare, query, choice, distributor, model)
            references.add(group)
          }
        }
        answers.push(answer)
      }
      results.push({ postcode, answers })
      if (results.length % 50 === 0) console.error(distributor, results.length, sites.length)
    }
    assert.equal(site.calls.length, 3)
    if (distributor === 'Ausgrid') {
      const query = { at, home: { ...homes[0], postcode: '2113' } }
      const local = compare(query, distributor)
      delete local.comparison.listings
      await recovery(site, responses, query, distributor, local)
    }
    assert.ok(!site.calls.includes('unexpected'))
    emit({
      distributor,
      opened,
      bytes: Buffer.byteLength(raw),
      gzip: gzipSync(raw).length,
      references: prices ? references.size : undefined,
      first: visits.slice(0, 4),
      results,
    })
  } finally {
    await closeStaticPage(site.page)
  }
}

async function rendered(browser, site, data, postcode, network, home, width) {
  const page = await browser.newPage({
    viewport: { width, height: 844 },
    hasTouch: width === 390,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(6000)
  const button = (name) => page.getByRole('button', { name, exact: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  try {
    const at = data.manifest.generatedAt
    await page.clock.setFixedTime(new Date(at))
    await page.context().route('**/*', (route) => {
      const request = route.request()
      if (
        !request.url().startsWith(site.url) ||
        request.method() !== 'GET' ||
        request.postData() !== null
      ) {
        errors.push('Unexpected request')
        return route.abort()
      }
      return route.continue()
    })
    await page.goto(site.url)
    await page.getByRole('textbox', { name: 'Postcode' }).fill(postcode)
    for (const [item, installed] of Object.entries(home))
      await page
        .getByRole('group', { name: new RegExp(item) })
        .getByRole('radio', { name: installed ? 'Yes' : 'No' })
        .press('Space')
    await button('Compare plans').click()
    const location = data.manifest.locations.find((l) => l.postcode === postcode)
    if (!location) {
      await expect(page.getByRole('heading', { name: /doesn’t cover/ })).toBeVisible()
      return
    }
    if (location.networks.length > 1)
      await page.getByRole('radio', { name: network, exact: true }).check()
    if (location.confirmArea) await page.getByRole('checkbox').check()
    const start = performance.now()
    if (location.networks.length > 1 || location.confirmArea) await button('Compare plans').click()
    if (!data.raw[network]) {
      await expect(page.getByRole('heading', { name: /No reviewed plans/ })).toBeVisible()
      return
    }
    await expect(page.getByRole('banner')).toContainText(network)
    const ms = Math.round(performance.now() - start)
    const compare = await openRegion(data.manifest, data.raw[network])
    const query = queryFor({ ...home, postcode }, initialSettings(), at)
    const model = compare(query, network).comparison
    const rows = Object.values(model.versions)
    await expect(page.getByRole('article')).toHaveCount(rows.length)
    const main = page.getByRole('main')
    for (const row of rows) {
      if (row.annualAUD.status === 'indicative')
        await expect(main).toContainText(amount(row.annualAUD.value))
    }
    if (model.gaps) {
      for (const note of model.gaps) await expect(main).toContainText(note)
      const costs = {
        6000: ['$5.85', '$6.90', '$4.12'],
        6725: ['$5.85'],
        '0800': ['$5.06', '$5.13', '$4.68'],
      }
      for (const value of costs[postcode]) await expect(main).toContainText(value)
    }
    const before = site.requests.length
    await page.context().setOffline(true)
    if (model.listings?.length) {
      const section = page.getByRole('region', { name: 'Unpriced listings' })
      await expect(section.locator('summary')).toContainText(String(model.listings.length))
      if (!(await section.locator('details').evaluate((el) => el.open)))
        await section.locator('summary').click()
      await expect(section.getByRole('searchbox')).toBeVisible()
      const search = section.getByRole('searchbox')
      const items = section.getByRole('listitem')
      if (postcode === '2113' && network === 'Ausgrid' && home.battery && home.solar) {
        const records = []
        for (let n = 0; n < model.listings.length; n += 25) {
          records.push(...(await items.allInnerTexts()))
          if (await button('Next').isDisabled()) break
          await button('Next').click()
        }
        assert.equal(records.length, model.listings.length)
        for (const [i, r] of model.listings.entries())
          assert.ok(records[i].includes(r.planId) && records[i].includes(r.lastUpdated))
      }
      const last = model.listings.at(-1)
      await search.fill(last.planId)
      await expect(items.first()).toContainText(last.planId)
      await search.fill('no such listing')
      await expect(section).toContainText('No matches')
      await search.fill('')
      await expect(items.first()).toContainText(model.listings[0].planId)
      await section.locator('summary').click()
    }
    if (rows.length) {
      const star = page
        .locator('article')
        .first()
        .getByRole('button', { name: /^Shortlist / })
        .first()
      await star.click()
      await expect(star).toHaveAttribute('aria-pressed', 'true')
      await expect(page.locator('.example')).toHaveAttribute('aria-busy', 'false')
    }
    if (postcode === '5000' && home.solar && home.battery) {
      for (const value of ['$272.81', '$409.87']) await expect(main).toContainText(value)
      await button('Adjust preferences').click()
      await page.getByRole('slider', { name: 'Spare stored solar to sell' }).press('Home')
      for (const value of ['$795.97', '$621.54']) await expect(main).toContainText(value)
    }
    assert.equal(site.requests.length, before)
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
    )
    assert.deepEqual(errors, [])
    emit({ network, postcode, width, home, ms })
  } finally {
    await page.close()
  }
}

async function run(input) {
  const data = await build(input)
  if (full && !process.argv.includes('--page')) {
    // Disjoint network readers share the same immutable release. Each
    // comparison still runs separately in Node and in Chromium.
    const queue = input.networks
      .map((n) => n.projection)
      .sort((a, b) => b.rows.length - a.rows.length)
    async function replay() {
      while (queue.length) {
        const { distributor, sites } = queue.shift()
        const raw = data.raw[distributor]
        const paths = [
          '/v1/latest.json',
          '/v1/objects/' + hash(raw),
          '/v1/objects/' + JSON.parse(data.responses.get('/v1/latest.json')).snapshot,
        ]
        const part = {
          manifest: data.manifest,
          raw: { [distributor]: raw },
          responses: new Map(paths.map((path) => [path, data.responses.get(path)])),
        }
        await new Promise((resolve, reject) => {
          const worker = new Worker(import.meta.filename, {
            workerData: { prices, data: part, projection: { distributor, sites } },
          })
          worker.on('error', reject)
          worker.on('exit', (code) => (code === 0 ? resolve() : reject(Error('Replay failed'))))
        })
      }
    }
    await Promise.all(Array.from({ length: 4 }, replay))
  }
  if (process.argv.includes('--worker')) return
  const browser = await launchTestBrowser()
  try {
    if (!full) for (const { projection: p } of input.networks) await network(browser, data, p)
    const site = await preview(0, data.responses)
    try {
      for (const width of [1434, 390]) {
        for (const home of homes)
          await rendered(browser, site, data, '2113', 'Ausgrid', home, width)
        if (full) {
          for (const [code, name] of [
            ['2113', 'Endeavour'],
            ['5000', 'SA Power Networks'],
            ['5006', 'SA Power Networks'],
            ['4005', 'Energex'],
            ['2601', 'Evoenergy'],
            ['7004', 'TasNetworks'],
            ['4810', 'Ergon'],
            ['2648', 'Essential Energy Standard'],
            ['2830', 'Essential Energy Standard'],
            ['3000', 'Citipower'],
            ['6000', 'Western Power'],
            ['6725', 'Horizon Power'],
            ['0800', 'Power and Water'],
          ])
            for (const home of homes) await rendered(browser, site, data, code, name, home, width)
        } else await rendered(browser, site, data, '2113', 'Endeavour', homes[0], width)
        await rendered(browser, site, data, '0872', null, homes[0], width)
      }
      for (const r of site.requests)
        if (!site.catalogue.has(r.path))
          assert.match(r.path, /^(\/|\/assets\/[\w-]+\.(js|css|woff2))$/)
    } finally {
      site.close()
    }
  } finally {
    await browser.close()
  }
}
if (workerData) {
  const browser = await launchTestBrowser()
  try {
    await network(browser, workerData.data, workerData.projection)
  } finally {
    await browser.close()
  }
} else await run(await (full ? marketSelection({ prices }) : denseSelection()))
