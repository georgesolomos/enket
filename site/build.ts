import { build } from 'esbuild'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export async function assets() {
  const files = new Map<string, string>()
  for (const name of ['index.html', 'style.css'])
    files.set('/' + name, readFileSync('site/' + name, 'utf8'))
  for (const [target, entry] of [
    ['app', 'site/app.ts'],
    ['worker', 'src/national/worker.ts'],
  ] as const) {
    const built = await build({
      entryPoints: [entry],
      platform: 'browser',
      format: 'esm',
      bundle: true,
      minify: true,
      write: false,
      metafile: true,
    })
    const client =
      /^(site\/(app|bill|ui\/(household|prices|charging)|form|files|rows|charts|html|reference|words)|src\/(national\/(request|usage|terms|schedule)|rates|billing\/(clock|money)))\.ts$/
    const worker =
      /^src\/(national\/(sunlight|usage|activity|schedule|dispatch|worker|snapshot|regions|request|compare|access|terms|day|manual|strategy|crossover|difference|purchases|timeline|recurring|sales|shift|timer)|billing\/(clock|money)|canonical|freshness|static|calendar|home\/solar-sharer|opportunities\/window|rates)\.ts$/
    for (const path of Object.keys(built.metafile.inputs)) {
      if (!path.startsWith('node_modules/zod/') && !(target === 'app' ? client : worker).test(path))
        throw Error('Unexpected browser input ' + path)
    }
    files.set('/' + target + '.js', built.outputFiles[0]!.text)
  }
  return files
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const dir = 'dist'
  mkdirSync(dir, { recursive: true })
  for (const [path, body] of await assets()) {
    writeFileSync(dir + path, body)
    console.log(path, Buffer.byteLength(body), 'bytes')
  }
}
