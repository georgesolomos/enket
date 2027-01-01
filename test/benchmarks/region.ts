// Local diagnostic only. No live data, private archives or CI timing thresholds.
import { once } from 'node:events'
import { cpus } from 'node:os'
import { Worker } from 'node:worker_threads'
import { gzipSync } from 'node:zlib'
import { openRegion } from '../../src/engine.ts'
import { buildCatalogue } from '../../src/ingest/catalogue.ts'
import { browserBundle } from '../helpers/bundle.ts'
import { archivedInputs, studyDatedInputs, studySubscriptionInputs } from '../fixtures/archived.ts'
import { at, createRequest } from '../fixtures/home.ts'
import { sampleRelease } from '../fixtures/regions.ts'

const pilot = buildCatalogue(
  at,
  [...archivedInputs(), ...studyDatedInputs(), ...studySubscriptionInputs()],
  [],
)
const { manifest, files } = await sampleRelease(pilot)

async function median(run: () => unknown) {
  const samples = []
  for (let i = 0; i < 35; i++) {
    const start = performance.now()
    await run()
    if (i >= 5) samples.push(performance.now() - start)
  }
  return samples.sort((a, b) => a - b)[14]!.toFixed(3)
}
const echo = new Worker(
  `const {parentPort}=require('node:worker_threads')
parentPort.on('message',value=>parentPort.postMessage(value))`,
  { eval: true },
)
async function roundTrip(data: unknown) {
  const reply = once(echo, 'message')
  echo.postMessage(data)
  await reply
}
try {
  console.log(
    process.version,
    cpus()[0]?.model,
    'manifest bytes',
    Buffer.byteLength(JSON.stringify(manifest)),
  )
  for (const [distributor, raw] of Object.entries(files)) {
    const postcode = manifest.locations.find((row) => row.networks.includes(distributor))!.postcode
    const visit = createRequest({ at: '2026-12-29T00:00:00Z', home: { postcode } })
    const open = () => openRegion(manifest, raw)
    const compare = await open()
    const result = compare(visit)
    let iteration = 0
    const recalculate = () =>
      compare({ ...visit, home: { ...visit.home, solarKW: ++iteration % 2 ? 10 : 5 } })
    console.log(distributor, {
      fileBytes: Buffer.byteLength(raw),
      gzipBytes: gzipSync(raw).length,
      resultBytes: Buffer.byteLength(JSON.stringify(result)),
      parseMs: await median(() => JSON.parse(raw)),
      openMs: await median(open),
      compareMs: await median(recalculate),
      resultRoundTripMs: await median(() => roundTrip(result)),
    })
  }
  console.log('request round trip ms', await median(() => roundTrip(createRequest())))
  for (const entry of [
    'src/home/regions.ts',
    'test/worker/region-worker.mjs',
    'src/engine.ts',
    'test/worker/engine-worker.mjs',
  ] as const) {
    const { contents } = await browserBundle(entry)
    console.log(entry, 'bytes', contents.length, 'gzip', gzipSync(contents).length)
  }
} finally {
  await echo.terminate()
}
