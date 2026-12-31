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
export async function preview(port = 0, privateFiles?: Map<string, string>) {
  const assets = new Map<string, Buffer>()
  for (const file of readdirSync('dist', { recursive: true, encoding: 'utf8' })) {
    if (types[extname(file)])
      assets.set(file === 'index.html' ? '/' : '/' + file, readFileSync('dist/' + file))
  }
  if (privateFiles) {
    const page = assets.get('/')!.toString()
    const marked = page.replace('<html ', '<html data-catalogue="private" ')
    if (page === marked) throw Error('Missing private catalogue label')
    assets.set('/', Buffer.from(marked))
  }
  const catalogue = privateFiles ?? (await showcaseEdition('filters'))
  const requests: {
    path: string
    method: string | undefined
    cookie: string | undefined
    referer: string | undefined
  }[] = []
  let gate: (() => Promise<void>) | undefined
  function holdPointer() {
    const request = Promise.withResolvers<void>()
    const response = Promise.withResolvers<void>()
    gate = () => {
      request.resolve()
      return response.promise
    }
    return { requested: request.promise, release: response.resolve }
  }
  let addressPort = port
  const server = createServer((req, res) => {
    const path = req.url ?? ''
    if (
      privateFiles &&
      (req.headers.host !== '127.0.0.1:' + addressPort ||
        req.headers['sec-fetch-site'] === 'cross-site')
    ) {
      res.writeHead(403).end()
      return
    }
    // Request inspection is confined to isolated tests on ephemeral ports.
    if (!port)
      requests.push({
        path,
        method: req.method,
        cookie: req.headers.cookie,
        referer: req.headers.referer,
      })
    const body = assets.get(path) ?? catalogue.get(path)
    if (req.method !== 'GET' || body === undefined) {
      res.writeHead(404).end()
      return
    }
    function reply() {
      res.writeHead(200, {
        'Content-Type': types[extname(path)] ?? types['.html']!,
        'Cache-Control': 'no-store',
      })
      res.end(body)
    }
    if (gate && path === '/v1/latest.json') {
      void gate().then(reply)
      gate = undefined
    } else reply()
  })
  server.listen(port, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  if (!address || typeof address === 'string') throw Error('Missing preview address')
  addressPort = address.port
  return {
    url: 'http://127.0.0.1:' + address.port + '/',
    catalogue,
    requests,
    holdPointer,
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
