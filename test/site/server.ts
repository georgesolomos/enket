import { readFileSync, readdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { extname } from 'node:path'
import { showcaseEdition } from '../fixtures/australia.ts'

const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.txt': 'text/plain',
}

/** Serve only known build files and in-memory fixture paths. Nothing is copied into dist. */
export async function preview(port = 0) {
  const assets = new Map<string, Buffer>()
  for (const file of readdirSync('dist', { recursive: true, encoding: 'utf8' })) {
    if (types[extname(file)])
      assets.set(file === 'index.html' ? '/' : '/' + file, readFileSync('dist/' + file))
  }
  const catalogue = await showcaseEdition('filters')
  const server = createServer((req, res) => {
    const path = req.url ?? ''
    const body = assets.get(path) ?? catalogue.get(path)
    if (req.method !== 'GET' || body === undefined) {
      res.writeHead(404).end()
      return
    }
    res.writeHead(200, {
      'Content-Type': types[extname(path)] ?? types['.html']!,
      'Cache-Control': 'no-store',
    })
    res.end(body)
  })
  server.listen(port, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  if (!address || typeof address === 'string') throw Error('Missing preview address')
  return {
    url: 'http://127.0.0.1:' + address.port + '/',
    catalogue,
    close: () => {
      server.close()
      server.closeAllConnections()
    },
  }
}

if (import.meta.main) {
  const { url } = await preview(4174)
  console.log('Fictional plans only · ' + url)
}
