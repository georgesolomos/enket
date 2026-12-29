import { canonical, hash } from '../../src/ingest/store.ts'
import type { buildRegionalRelease } from '../../src/national/build.ts'

/** Test origin only. Match the static consumer without issuing an approval. */
export function edition(
  { files, manifest }: Awaited<ReturnType<typeof buildRegionalRelease>>,
  previous?: string,
  sequence = previous ? 2 : 1,
) {
  const raw = canonical({
    manifest,
    schema: 'static-1',
    coverage: 'partial',
    attribution: ['Private exercise only'],
  })
  const responses = new Map([
    [
      '/v1/latest.json',
      canonical({ schema: 'static-1', sequence, previous: previous ?? null, snapshot: hash(raw) }),
    ],
  ])
  for (const body of [raw, ...Object.values(files)])
    responses.set('/v1/objects/' + hash(body), body)
  return responses
}
