import { readFileSync } from 'node:fs'
import { hash } from '../../src/ingest/store.ts'
import { buildRegionalRelease } from '../../src/national/build.ts'
import { edition } from '../helpers/edition.ts'

// A reviewed local selection includes the route map as well as per-network commitments.
// Never load from the operator's active pointer or silently substitute the fictional edition.
export async function privateFiles(raw: Buffer, digest: string) {
  if (hash(raw) !== digest)
    throw Error('Private selection changed. Check the reviewed file and digest.')
  return edition(await buildRegionalRelease(JSON.parse(raw.toString())))
}
export function localFiles() {
  const path = '.enket/beta/selection.json'
  return privateFiles(readFileSync(path), readFileSync(path + '.sha256', 'utf8').trim())
}
