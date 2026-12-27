import assert from 'node:assert/strict'
import { build } from 'esbuild'

// Check the whole runtime graph before tree shaking. Type-only imports are erased.
export async function browserBundle(entry: 'src/engine.ts' | 'test/worker.mjs') {
  const { metafile, outputFiles } = await build({
    entryPoints: [entry],
    platform: 'browser',
    format: entry === 'src/engine.ts' ? 'esm' : 'iife',
    bundle: true,
    minify: true,
    metafile: true,
    write: false,
  })
  for (const file of Object.keys(metafile.inputs)) {
    if (file === entry || file.startsWith('node_modules/zod/')) continue
    assert.match(file, /^src\/.+\.ts$/, 'Unexpected browser dependency ' + file)
    assert.doesNotMatch(file, /\.(test|spec)\.ts$/)
    assert.doesNotMatch(file, /^src\/(ingest\/|components\/|interpret\/inspect\.ts|offer\.ts)/)
  }
  const [output] = outputFiles
  assert.ok(output && outputFiles.length === 1)
  return output
}
