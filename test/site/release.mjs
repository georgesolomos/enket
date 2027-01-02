import { build } from 'vite'
import { relative } from 'node:path'
import { readFileSync, readdirSync } from 'node:fs'
import assert from 'node:assert/strict'

// Inspect both full graphs independently of minification and the esbuild boundary tests.
// Rebuild in memory and require the same bytes that Chromium will actually run.
const checked = new Set()
/**
 * @param {'page' | 'worker'} target
 * @returns {import('vite').Plugin}
 */
function boundary(target) {
  return {
    name: 'check-' + target,
    generateBundle() {
      for (const id of this.getModuleIds()) {
        if (id === '\0vite/modulepreload-polyfill.js') continue
        const file = relative(process.cwd(), id).replaceAll('\\', '/')
        if (file.startsWith('node_modules/zod/')) continue
        if (target === 'worker') {
          // The site consumes a prepared edition. Neither the private builder
          // nor the hypothetical export study may run on a household device.
          assert.doesNotMatch(file, /^src\/national\/(build|incentives)\.ts$/)
          assert.match(
            file,
            /^src\/(national\/[a-z-]+|billing\/(clock|money)|canonical|freshness|static|calendar|home\/solar-sharer|opportunities\/window|rates)\.ts$/,
          )
        } else {
          assert.match(
            file,
            /^(site\/(ui\/)?[a-zA-Z-]+\.(html|svelte|js|ts|css|svg)(\?.*)?$|node_modules\/(svelte|esm-env)\/|src\/(national\/(request|terms|schedule|usage|demand|demand-data)|billing\/(money|clock)|rates)\.ts$)/,
          )
        }
      }
      checked.add(target)
    },
  }
}
const built = await build({
  root: 'site',
  configFile: 'vite.config.ts',
  plugins: [boundary('page')],
  worker: { plugins: () => [boundary('worker')] },
  build: { write: false },
})
assert.deepEqual(checked, new Set(['page', 'worker']))
const files = ['nunito-sans-OFL.txt']
assert.deepEqual(
  readFileSync('dist/' + files[0]),
  readFileSync('node_modules/@fontsource-variable/nunito-sans/LICENSE'),
)
assert.ok('output' in built, 'Expected one non-watching site build')
for (const output of built.output) {
  const file = output.fileName
  assert.match(
    file,
    /^((index|how-enket-works)\.html|assets\/(main-|worker-|nunito-sans-latin-wght-normal-)[\w-]+\.(js|css|woff2))$/,
  )
  files.push(file)
  const bytes = readFileSync('dist/' + file)
  if (file.endsWith('.js')) {
    const licences = ['LICENSE', 'node_modules/zod/LICENSE']
    if (file.startsWith('assets/main-'))
      licences.push('node_modules/svelte/LICENSE.md', 'node_modules/esm-env/LICENSE')
    for (const path of licences) {
      assert.ok(bytes.includes(readFileSync(path)), 'Missing ' + path)
    }
  }
  assert.ok(bytes.equals(Buffer.from(output.type === 'chunk' ? output.code : output.source)), file)
  if (file.endsWith('.woff2')) {
    assert.ok(
      bytes.equals(
        readFileSync(
          'node_modules/@fontsource-variable/nunito-sans/files/nunito-sans-latin-wght-normal.woff2',
        ),
      ),
    )
  } else {
    assert.doesNotMatch(
      bytes.toString(),
      /storybook|REWARD1@EME|Private exercise only|\.enket\/|audit\/raw|showcase\/generated|design\/household|test\/fixtures/i,
    )
  }
}
assert.deepEqual(readdirSync('dist', { recursive: true }).sort(), ['assets', ...files].sort())
console.log('Verified the page and worker graphs, local assets, and exact release files.')
