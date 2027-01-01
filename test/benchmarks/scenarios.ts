// Run in a fresh Node process, separate from the concurrent test runner and browser.
import assert from 'node:assert/strict'
import { cpus } from 'node:os'
import { gzipSync } from 'node:zlib'
import { candidates } from '../../examples/comparison.ts'
import { study } from '../../examples/scenarios.ts'
import { compareScenarios } from '../../src/engine.ts'
import { browserBundle } from '../helpers/bundle.ts'

const compare = () => compareScenarios(study, candidates)
const initialRSS = process.memoryUsage().rss
const start = performance.now()
const first = compare()
const firstMs = performance.now() - start
const runs = first.offers.flatMap((offer) => offer.policies.flatMap((p) => p.runs))
assert.equal(runs.length, 27)
assert.equal(runs.filter((r) => r.result.status === 'modelled').length, 18)
assert.equal(runs.filter((r) => r.result.status === 'unresolved').length, 9)

for (let i = 0; i < 5; i++) compare()
const samples = Array.from({ length: 30 }, () => {
  const before = performance.now()
  compare()
  return performance.now() - before
}).sort((a, b) => a - b)
const peakRSS = process.resourceUsage().maxRSS * 1024
const percentile = (p: number) => {
  const value = samples[Math.ceil(samples.length * p) - 1]
  assert.ok(value !== undefined)
  return value.toFixed(2)
}
console.log(process.version, process.platform, process.arch, cpus()[0]?.model)
console.log('27 two-day runs per comparison, 18 modelled and 9 held')
console.log('First comparison (ms)', firstMs.toFixed(2))
console.log('30 warm comparisons (ms) p50', percentile(0.5), 'p95', percentile(0.95))
console.log(
  'Node RSS (MiB) before first comparison',
  (initialRSS / 2 ** 20).toFixed(1),
  'process peak before bundling',
  (peakRSS / 2 ** 20).toFixed(1),
)
for (const entry of ['src/engine.ts', 'test/worker/engine-worker.mjs'] as const) {
  const { contents } = await browserBundle(entry)
  console.log(entry, 'minified bytes', contents.length, 'gzip bytes', gzipSync(contents).length)
}
