// Measure the national engine in Node with the portable Adelaide example.
import assert from 'node:assert/strict'
import { cpus } from 'node:os'
import { gzipSync } from 'node:zlib'
import { createStaticCatalogue } from '../../src/national/snapshot.ts'
import { browserBundle } from '../helpers/bundle.ts'
import { australianEdition } from '../fixtures/australia.ts'
import { ask, offer } from '../helpers/australian-journeys.ts'

const files = await australianEdition()
let reads = 0
const catalogue = createStaticCatalogue(async (path) => {
  reads++
  const body = files.get(path)
  assert.ok(body)
  return body
})
const query = ask('5000', { solar: true, battery: false })
const start = performance.now()
await catalogue.refresh(query.home.postcode)
const loaded = performance.now()
const first = catalogue.compare(query).result
const compared = performance.now()
assert.ok(first)
const initialReads = reads
const current = offer(first.comparison, 'BASE').facts.key
const alternative = offer(first.comparison, 'EXPORT').facts.key

// Alternate only the export limit. Check both sides of the annual choice outside the timer.
const limited = { ...query.home, exportLimitKW: 0 }
const samples: number[] = []
for (let i = 0; i < 35; i++) {
  const blocked = i % 2 === 0
  const edit = { ...query, current, home: blocked ? limited : query.home }
  const before = performance.now()
  const result = catalogue.compare(edit).result
  const elapsed = performance.now() - before
  const reference = result?.comparison.reference
  assert.equal(reference?.status, 'indicative')
  assert.equal(reference.savingsAUD[alternative], blocked ? '-40.15' : '586.0905824')
  if (i >= 5) samples.push(elapsed)
}
assert.equal(reads, initialReads)
samples.sort((a, b) => a - b)
const percentile = (p: number) => samples[Math.ceil(samples.length * p) - 1]!.toFixed(2)
console.log(process.version, process.platform, process.arch, cpus()[0]?.model)
console.log('National · synthetic solar-only home in 5000 · Export versus Base')
console.log('In-memory refresh (ms)', (loaded - start).toFixed(2))
console.log('First comparison (ms)', (compared - loaded).toFixed(2))
console.log('30 offline edits (ms) p50', percentile(0.5), 'p95', percentile(0.95))
const { contents } = await browserBundle('src/national/worker.ts')
console.log(
  'National worker minified bytes',
  contents.length,
  'gzip bytes',
  gzipSync(contents).length,
)
