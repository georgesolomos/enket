import assert from 'node:assert/strict'
import { build } from 'esbuild'

// Check the whole runtime graph before tree shaking. Type-only imports are erased.
export async function browserBundle(
  entry:
    | 'src/engine.ts'
    | 'src/national/worker.ts'
    | 'src/national/build.ts'
    | 'src/home/regions.ts'
    | 'test/worker/engine-worker.mjs'
    | 'test/worker/region-worker.mjs'
    | 'test/benchmarks/static-timing-worker.mjs',
) {
  const { metafile, outputFiles } = await build({
    entryPoints: [entry],
    platform: 'browser',
    format: entry.startsWith('src/') ? 'esm' : 'iife',
    bundle: true,
    minify: true,
    metafile: true,
    write: false,
  })
  for (const file of Object.keys(metafile.inputs)) {
    if (file === entry || file.startsWith('node_modules/zod/')) continue
    if (entry.startsWith('src/national/')) {
      // Only the private study may load the hypothetical export prices.
      assert.notEqual(file, 'src/national/incentives.ts')
      assert.match(
        file,
        /^src\/(national\/[a-z-]+|billing\/(clock|money)|canonical|freshness|static|calendar|home\/solar-sharer|opportunities\/window|rates)\.ts$/,
        'Unexpected national dependency ' + file,
      )
      if (entry.endsWith('worker.ts'))
        assert.match(
          file,
          /^src\/(national\/(sunlight|usage|demand|demand-data|activity|schedule|dispatch|worker|snapshot|regions|request|compare|access|terms|day|manual|strategy|crossover|difference|purchases|timeline|recurring|sales|shift|timer)|billing\/(clock|money)|canonical|freshness|static|calendar|home\/solar-sharer|opportunities\/window|rates)\.ts$/,
          'Unexpected worker dependency ' + file,
        )
    }
    if (
      entry === 'src/home/regions.ts' ||
      entry === 'test/worker/region-worker.mjs' ||
      entry === 'test/benchmarks/static-timing-worker.mjs'
    )
      assert.doesNotMatch(file, /^src\/(home\/(catalogue|compare|pilot-.*)|eligibility)\.ts$/)
    assert.match(file, /^src\/.+\.ts$/, 'Unexpected browser dependency ' + file)
    assert.doesNotMatch(file, /\.(test|spec)\.ts$/)
    assert.doesNotMatch(file, /^src\/(ingest\/|components\/|interpret\/inspect\.ts|offer\.ts)/)
  }
  const [output] = outputFiles
  assert.ok(output && outputFiles.length === 1)
  return output
}
