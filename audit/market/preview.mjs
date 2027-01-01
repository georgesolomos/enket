import { openEdition } from '../../src/ingest/edition.ts'
import { canonical, read } from '../../src/ingest/store.ts'
import { preview } from '../../test/site/server.ts'
import { edition } from '../../test/helpers/edition.ts'
import { buildRegionalRelease } from '../../src/national/build.ts'
import { objectLimit } from '../../src/static.ts'
import { regionalHouseholds } from './selection.mjs'

// Serve only the verified objects reachable from this snapshot, with
// a temporary pointer in memory. Never read the active pointer or sign.
async function staged(root, snapshot) {
  const { manifest } = await openEdition(root, snapshot)
  const files = new Map()
  for (const id of [snapshot, ...manifest.files.map((f) => f.sha256)])
    files.set('/v1/objects/' + id, read(root, id, objectLimit).toString('utf8'))
  files.set(
    '/v1/latest.json',
    canonical({ schema: 'static-1', sequence: 1, previous: null, snapshot }),
  )
  return files
}

// Keep the dated comparison available on its original loopback port.
// A fixed nonzero port disables the test server's request recording.
const [, , root, snapshot] = process.argv
const catalogue = root
  ? await staged(root, snapshot)
  : edition(await buildRegionalRelease(await regionalHouseholds()))
for (const raw of catalogue.values())
  if (Buffer.byteLength(raw) > objectLimit) throw Error('Oversized catalogue')
const { url } = await preview(root ? 4181 : 4177, catalogue)
console.log('Private residential comparison · ' + url)
