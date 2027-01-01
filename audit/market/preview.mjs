import { readFileSync, watchFile } from 'node:fs'
import { build } from 'vite'
import { preview } from '../../test/site/server.ts'
import { catalogue, latest, selectors } from './local.ts'

if (process.argv.length > 2) throw Error('Run npm start without a catalogue or port.')

let site
let assets
let selected
let plans

// Build the same page and worker as the release. Switch both together
// after a successful build, without interrupting an open comparison.
async function update() {
  const next = latest()
  if (!next && selected) throw Error('Missing local plan data')
  if (next?.id !== selected?.id) {
    console.log('Checking real plans from', next.generatedAt)
    plans = await catalogue(next.store, next.id)
    selected = next
  }
  if (site) site.replace(new Map(assets), plans)
  else site = await preview(4177, plans, new Map(assets))
  console.log('Enket ·', site.url, '·', selected?.generatedAt ?? 'Fictional plans only')
}

let pending = Promise.resolve()
function refresh() {
  pending = pending.then(update).catch((error) => {
    if (error.code === 'EADDRINUSE')
      console.error('Port 4177 is in use. Check http://127.0.0.1:4177/ before restarting Enket.')
    else console.error(error)
    if (!site) process.exit(1)
    console.error('Keeping the last working site.')
  })
  return pending
}

for (const file of selectors)
  watchFile(file, { interval: 1000 }, () => {
    if (assets) void refresh()
  })

await build({
  root: 'site',
  configFile: 'vite.config.ts',
  logLevel: 'warn',
  build: { watch: { skipWrite: true }, outDir: '../.enket/site-build', emptyOutDir: false },
  plugins: [
    {
      name: 'local-enket',
      enforce: 'post',
      async generateBundle(_, bundle) {
        assets = new Map()
        for (const file of Object.values(bundle)) {
          const path = file.fileName === 'index.html' ? '/' : '/' + file.fileName
          assets.set(path, Buffer.from(file.type === 'chunk' ? file.code : file.source))
        }
        assets.set(
          '/nunito-sans-OFL.txt',
          readFileSync('node_modules/@fontsource-variable/nunito-sans/LICENSE'),
        )
        await refresh()
      },
    },
  ],
})
