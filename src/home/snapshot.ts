import { z } from 'zod'
import { digest } from './regional-review.ts'
import { canonical, sha256Of } from '../canonical.ts'
import type { HomeRequest } from './day.ts'
import { manifest, openRegion, resolveRegion } from './regions.ts'

// A rollback advances the publication sequence without resetting the catalogue clock.
export const pointer = z
  .strictObject({
    schema: z.literal('static-1'),
    sequence: z.int().positive(),
    snapshot: digest,
    previous: digest.nullable(),
  })
  .refine((p) => (p.sequence === 1) === (p.previous === null) && p.previous !== p.snapshot)

export const snapshot = z.strictObject({
  schema: z.literal('static-1'),
  coverage: z.literal('partial'),
  attribution: z.array(z.string().min(1).max(300)).min(1),
  manifest,
})

type Reader = (path: string) => Promise<string>
type Edition = z.infer<typeof pointer>
type Loaded = {
  edition: Edition
  content: z.infer<typeof snapshot>
  file?: { sha256: string; compare: Awaited<ReturnType<typeof openRegion>> }
}

const latest = '/v1/latest.json'
const object = (id: string) => '/v1/objects/' + id

async function readStatic(path: string) {
  const response = await fetch(path, {
    cache: path === latest ? 'no-cache' : 'default',
    mode: 'same-origin',
    credentials: 'omit',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
  })
  if (response.status !== 200) throw Error('Static download failed')
  return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(
    await response.arrayBuffer(),
  )
}

function checkOrder(previous: Edition | undefined, next: Edition) {
  if (!previous) return
  if (next.sequence < previous.sequence) throw Error('Older publication')
  if (next.sequence === previous.sequence && canonical(next) !== canonical(previous))
    throw Error('Conflicting publication')
  if (next.sequence === previous.sequence + 1 && next.previous !== previous.snapshot)
    throw Error('Broken publication link')
}

async function download(read: Reader, current: Loaded | undefined, code: string, choice?: string) {
  const edition = pointer.parse(JSON.parse(await read(latest)))
  checkOrder(current?.edition, edition)
  const raw = await read(object(edition.snapshot))
  if ((await sha256Of(raw)) !== edition.snapshot) throw Error('Snapshot digest mismatch')
  const content = snapshot.parse(JSON.parse(raw))
  if (canonical(content) !== raw) throw Error('Noncanonical snapshot')
  const route = resolveRegion(content.manifest, code, choice)
  const next: Loaded = { edition, content }
  if (route.status === 'available') {
    const file = await read(object(route.sha256))
    // openRegion accepts any advertised network. Require the one requested.
    if ((await sha256Of(file)) !== route.sha256) throw Error('Wrong network file')
    next.file = { sha256: route.sha256, compare: await openRegion(content.manifest, file) }
  } else if (current?.edition.snapshot === edition.snapshot && current.file) {
    next.file = current.file
  }
  return { next, route }
}

/**
 * Keep one verified comparison in memory. Only refresh contacts the trusted
 * static origin. A failed refresh rejects without replacing the previous pair.
 * Confirm a shared network or town before retrying with a choice. A successful
 * coverage withdrawal clears the former comparison. Supply a fresh instant on
 * every offline edit. A null result needs a route choice, coverage or a file.
 */
export function createStaticCatalogue(read: Reader = readStatic) {
  let current: Loaded | undefined
  let fallback: Loaded | undefined
  let pending = false
  async function refresh(postcode: string, choice?: string) {
    if (pending) throw Error('Refresh in progress')
    pending = true
    try {
      const { next, route } = await download(read, current, postcode, choice)
      // A prompt is only a routing decision. Keep the whole last pair in
      // reserve until the household confirms a network and its file opens.
      if (route.status === 'choose-network' || route.status === 'network-mismatch') {
        if (current?.file) fallback = current
      } else fallback = undefined
      current = next
      return route
    } finally {
      pending = false
    }
  }
  function compare(input: HomeRequest, choice?: string) {
    if (!current) throw Error('No verified release')
    const code = input.home.postcode
    const route = resolveRegion(current.content.manifest, code, choice)
    if (route.status === 'available' && !current.file && fallback?.file) {
      const old = resolveRegion(fallback.content.manifest, code, choice)
      const area = (release: Loaded) =>
        release.content.manifest.locations.find((row) => row.postcode === code)?.confirmArea
      if (
        old.status === 'available' &&
        old.sha256 === fallback.file.sha256 &&
        old.distributor === route.distributor &&
        area(current) === area(fallback)
      )
        return comparison(fallback, old, input, choice)
    }
    return comparison(current, route, input, choice)
  }
  return { refresh, compare }
}

function comparison(
  { edition, content, file }: Loaded,
  route: ReturnType<typeof resolveRegion>,
  input: HomeRequest,
  choice?: string,
) {
  const available = route.status === 'available' && file?.sha256 === route.sha256
  return {
    ...edition,
    attribution: [...content.attribution],
    route,
    result: available ? file.compare(input, choice) : null,
  }
}
