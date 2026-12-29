import { createServer } from 'node:http'
import { australianEdition } from '../test/fixtures/australia.ts'
import { assets } from './build.ts'

// Only serve the generated assets and public synthetic files. Never serve the workspace.
const files = new Map([...(await assets()), ...(await australianEdition())])
files.set(
  '/index.html',
  files
    .get('/index.html')!
    .replace('<main', '<p class="warning">Synthetic examples only · no live offers</p><main'),
)
const server = createServer((req, res) => {
  const path = req.url === '/' ? '/index.html' : (req.url ?? '')
  const body = files.get(path)
  if (!body || req.method !== 'GET') {
    res.writeHead(404).end()
    return
  }
  let type = 'application/json'
  if (path.endsWith('.js')) type = 'text/javascript'
  if (path.endsWith('.html')) type = 'text/html'
  if (path.endsWith('.css')) type = 'text/css'
  res
    .writeHead(200, {
      'Content-Type': type + '; charset=utf-8',
      'Referrer-Policy': 'no-referrer',
      'Cache-Control': 'no-store',
    })
    .end(body)
})
server.listen(4173, '127.0.0.1', () => console.log('Synthetic comparison at http://127.0.0.1:4173'))
