// Private diagnostic. Stage the reviewed join first. No CI timing thresholds.
import assert from 'node:assert/strict'
import { cpus } from 'node:os'
import { gzipSync } from 'node:zlib'
import { browserBundle } from '../helpers/bundle.ts'
import { launchTestBrowser } from '../helpers/chromium.ts'
import { checkNational, desktop, phone, nationalObjects } from '../worker/static-national.mjs'
import { latest, staticPage } from '../worker/static-refresh.mjs'

const bytes = (text) => [Buffer.byteLength(text), gzipSync(text).length]
const rank = (samples, fraction = 0.5) =>
  samples.toSorted((a, b) => a - b)[Math.ceil(fraction * samples.length) - 1].toFixed(2)

// Query this page's dedicated worker separately from the page isolate.
async function heapReader(page) {
  const cdp = await page.context().newCDPSession(page)
  const { targetInfos } = await cdp.send('Target.getTargets')
  const workers = targetInfos.filter(
    (t) => t.type === 'worker' && t.url === 'https://enket.invalid/worker.js',
  )
  assert.equal(workers.length, 1)
  const { sessionId } = await cdp.send('Target.attachToTarget', {
    targetId: workers[0].targetId,
    flatten: false,
  })
  let id = 0
  const send = (method) => {
    const message = JSON.stringify({ id: ++id, method })
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('Worker heap timeout')), 10000)
      const answer = (e) => {
        if (e.sessionId !== sessionId) return
        const reply = JSON.parse(e.message)
        if (reply.id !== id) return
        cdp.off('Target.receivedMessageFromTarget', answer)
        clearTimeout(timer)
        if (reply.error) reject(Error(reply.error.message))
        else resolve(reply.result)
      }
      cdp.on('Target.receivedMessageFromTarget', answer)
      cdp.send('Target.sendMessageToTarget', { sessionId, message }).catch(reject)
    })
  }
  return heapSamples(page, cdp, send)
}

export function heapSamples(page, cdp, send) {
  const retained = async () => {
    await send('HeapProfiler.collectGarbage')
    await cdp.send('HeapProfiler.collectGarbage')
    const mib = (r) => (r.usedSize / 1048576).toFixed(2)
    return {
      worker: mib(await send('Runtime.getHeapUsage')),
      page: mib(await cdp.send('Runtime.getHeapUsage')),
    }
  }

  // Sample another edit series separately so the probes don't affect latency.
  async function highWater(query) {
    let done = false
    const running = page.evaluate(edits, query).finally(() => {
      done = true
    })
    let largest = 0
    let samples = 0
    do {
      const { usedSize } = await send('Runtime.getHeapUsage')
      largest = Math.max(largest, usedSize)
      samples++
      if (!done) await new Promise((resolve) => setTimeout(resolve, 5))
    } while (!done)
    await running
    return { worker: (largest / 1048576).toFixed(2), samples }
  }
  return { retained, highWater }
}

// Both clocks stay in the browser. Return only timings and sizes to Playwright.
async function start(query) {
  const before = performance.now()
  const worker = new Worker('/worker.js')
  window.call = (data) =>
    new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('Worker timeout')), 15000)
      worker.onmessage = (e) => {
        clearTimeout(timer)
        resolve(e.data)
      }
      worker.onerror = () => reject(Error('Worker failed'))
      worker.postMessage(data)
    })
  const { value, load, compare } = await window.call({ query, refresh: true })
  const cold = performance.now() - before
  window.first = value
  return {
    cold,
    load,
    compare,
    distributor: value.result.distributor,
    result: new TextEncoder().encode(JSON.stringify(value)).length,
  }
}

async function edits(query) {
  const compute = [],
    elapsed = []
  for (let i = 0; i < 35; i++) {
    const home = { ...query.home, solarKW: i % 2 ? 10 : 5, usableKWh: 32 }
    const before = performance.now()
    const { compare, value } = await window.call({ query: { ...query, home } })
    const ms = performance.now() - before
    if (value.result.comparison.assumptions.solarKW !== home.solarKW) throw Error('Edit failed')
    if (i >= 5) {
      compute.push(compare)
      elapsed.push(ms)
    }
  }
  return { compute, elapsed }
}

async function overhead({ query, objects }) {
  const echo = [],
    request = [],
    validate = []
  for (let i = 0; i < 35; i++) {
    const before = performance.now()
    await window.call({ echo: window.first })
    const middle = performance.now()
    // A single request can be faster than one browser clock tick.
    for (let j = 0; j < 20; j++) await window.call({ echo: query })
    const end = performance.now()
    const verification = await window.call({ query, objects })
    if (i >= 5) {
      echo.push(middle - before)
      request.push((end - middle) / 20)
      validate.push(verification)
    }
  }
  return { echo, request, validate }
}

async function measure(browser, source, release, options, code, network, open) {
  const { responses, files, snapshot } = release
  const query = { at: '2026-12-29T04:00:00Z', home: { postcode: code, solar: true, battery: true } }
  const file = files.find((f) => f.distributor === network)
  const paths = [latest, '/v1/objects/' + snapshot, '/v1/objects/' + file.sha256]
  const objects = Object.fromEntries(paths.map((p) => [p, responses.get(p)]))
  const runs = []
  for (let i = 0; i < 5; i++) {
    const {
      page,
      calls,
      setOffline,
      readHeap = heapReader,
    } = await open(browser, source, responses, options)
    const first = await page.evaluate(start, query)
    assert.equal(first.distributor, network)
    assert.deepEqual(calls.splice(0), paths)
    runs.push(first)
    if (i === 4) {
      await setOffline(true)
      const heap = await readHeap(page)
      const initial = await heap.retained()
      const { compute, elapsed } = await page.evaluate(edits, query)
      const after = await heap.retained()
      const sampled = await heap.highWater(query)
      const { echo, request, validate } = await page.evaluate(overhead, { query, objects })
      assert.deepEqual(calls, [])
      await setOffline(false)
      const median = (key) => rank(runs.map((r) => r[key]))
      console.log(
        network,
        JSON.stringify({
          result: first.result,
          cold: median('cold'),
          load: median('load'),
          first: median('compare'),
          initial,
          after,
          sampled,
          validate: rank(validate),
          request: rank(request),
          echo: rank(echo),
          compute: rank(compute),
          edit: rank(elapsed),
          p95: rank(elapsed, 0.95),
        }),
      )
    }
    await page.close()
  }
}

export async function benchmark(browser, profiles, open = staticPage) {
  const release = await nationalObjects(true)
  const { text } = await browserBundle('test/benchmarks/static-timing-worker.mjs')
  console.log('Worker', ...bytes(text))
  console.log('Test pointer', ...bytes(release.responses.get(latest)))
  console.log('Index', ...bytes(release.responses.get('/v1/objects/' + release.snapshot)))
  for (const file of release.files)
    console.log(file.distributor, ...bytes(release.responses.get('/v1/objects/' + file.sha256)))
  for (const [label, options] of profiles) {
    console.log(label)
    for (const [code, network] of [
      ['2000', 'Ausgrid'],
      ['6000', 'Western Power'],
      ['5000', 'SA Power Networks'],
    ])
      await measure(browser, text, release, options, code, network, open)
  }
}

// The caller owns a dedicated, disposable Chromium context on a trusted local device.
// No device discovery, remote service or simulated viewport. Use fresh pages in this context.
export async function checkDevice(context) {
  assert.equal(context.pages().length, 0, 'Use an empty test context')
  assert.equal(context.serviceWorkers().length, 0, 'Use a clean test profile')
  const { text } = await browserBundle('test/worker/region-worker.mjs')
  await checkNational(context, text, { joined: true, profiles: [undefined] })
  await benchmark(context, [['Supplied Chromium context', undefined]])
}

if (import.meta.main) {
  const browser = await launchTestBrowser()
  try {
    console.log(cpus()[0].model, process.version, browser.version())
    await benchmark(browser, [
      ['Desktop', desktop],
      ['Phone emulation', phone],
    ])
  } finally {
    await browser.close()
  }
}
