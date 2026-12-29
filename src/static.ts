import { z } from 'zod'
import { canonical, sha256Of } from './canonical.ts'
const digest = z.string().regex(/^[0-9a-f]{64}$/)
const instant = z.iso.datetime({ offset: true })
type Routes = {
  locations: { postcode: string; networks: string[]; confirmArea?: string | undefined }[]
  files: { distributor: string; sha256: string }[]
  generatedAt: string
  reviewAfter: string
}
/** Resolve a validated postcode against the complete local candidate set. */
export function routeFor(index: Routes, code: string, choice?: string) {
  const location = index.locations.find((row) => row.postcode === code)
  if (!location) return { status: 'unsupported' as const }
  const { networks, confirmArea } = location
  if (confirmArea && choice === undefined)
    return { status: 'choose-network' as const, networks, confirmArea }
  if (confirmArea && !networks.includes(choice ?? '')) return { status: 'unsupported' as const }
  if (choice === undefined && networks.length > 1)
    return { status: 'choose-network' as const, networks }
  const distributor = choice ?? networks[0]!
  if (!networks.includes(distributor)) return { status: 'network-mismatch' as const, networks }
  const selected = index.files.find((f) => f.distributor === distributor)
  if (!selected) return { status: 'no-reviewed-plans' as const, distributor }
  return { status: 'available' as const, distributor, sha256: selected.sha256 }
}

// A rollback advances the publication sequence without resetting the catalogue clock.
export const pointer = z
  .strictObject({
    schema: z.literal('static-1'),
    sequence: z.int().positive(),
    snapshot: digest,
    previous: digest.nullable(),
  })
  .refine((p) => (p.sequence === 1) === (p.previous === null) && p.previous !== p.snapshot)

type Choice = string | { distributor: string; confirmArea: string }
type Reader = (path: string) => Promise<string>
type Edition = z.infer<typeof pointer>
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

type Snapshot = { manifest: Routes; coverage: 'partial'; attribution: string[] }
type Input = { home: { postcode: string }; at: string }

/** Bind a compatible schema and local evaluator to a single static session.
 * Keep the entire last compatible pair on failure, including across area prompts. */
export function staticSession<HomeRequest extends Input, Result>(
  snapshot: { parse: (value: unknown) => Snapshot },
  resolveRegion: (
    source: unknown,
    postcode: string,
    choice?: string,
  ) => ReturnType<typeof routeFor>,
  openRegion: (
    source: unknown,
    raw: string,
  ) => Promise<(input: HomeRequest, choice?: string) => Result>,
) {
  type Loaded = {
    edition: Edition
    content: Snapshot
    file?: { sha256: string; compare: (input: HomeRequest, choice?: string) => Result }
  }
  function locationFor(content: Loaded['content'], code: string) {
    return content.manifest.locations.find((row) => row.postcode === code)
  }

  function resolveChoice(content: Loaded['content'], code: string, choice?: Choice) {
    const distributor = typeof choice === 'string' ? choice : choice?.distributor
    const location = locationFor(content, code)
    // The release may have changed between showing the prompt and fetching the file.
    if (
      location?.confirmArea &&
      distributor &&
      location.networks.includes(distributor) &&
      (typeof choice === 'string' || choice?.confirmArea !== location.confirmArea)
    )
      return resolveRegion(content.manifest, code)
    return resolveRegion(content.manifest, code, distributor)
  }

  async function download(
    read: Reader,
    current: Loaded | undefined,
    code: string,
    choice?: Choice,
  ) {
    const edition = pointer.parse(JSON.parse(await read(latest)))
    checkOrder(current?.edition, edition)
    const raw = await read(object(edition.snapshot))
    if ((await sha256Of(raw)) !== edition.snapshot) throw Error('Snapshot digest mismatch')
    const content = snapshot.parse(JSON.parse(raw))
    if (canonical(content) !== raw) throw Error('Noncanonical snapshot')
    const route = resolveChoice(content, code, choice)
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
   * Pass a distributor for shared networks. For a town include the exact
   * confirmArea the household accepted on both refresh and compare. A successful
   * coverage withdrawal clears the former comparison. Supply a fresh instant on
   * every offline edit. A null result needs a route choice, coverage or a file.
   */
  function createStaticCatalogue(read: Reader = readStatic) {
    let current: Loaded | undefined
    let fallback: Loaded | undefined
    let pending = false
    async function refresh(postcode: string, choice?: Choice) {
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
    function compare(input: HomeRequest, choice?: Choice) {
      if (!current) throw Error('No verified release')
      const code = input.home.postcode
      const route = resolveChoice(current.content, code, choice)
      if (route.status === 'available' && !current.file && fallback?.file) {
        const old = resolveChoice(fallback.content, code, choice)
        if (
          old.status === 'available' &&
          old.sha256 === fallback.file.sha256 &&
          old.distributor === route.distributor &&
          locationFor(current.content, code)?.confirmArea ===
            locationFor(fallback.content, code)?.confirmArea
        )
          return comparison(fallback, old, input)
      }
      return comparison(current, route, input)
    }
    return { refresh, compare }
  }

  function comparison(
    { edition, content, file }: Loaded,
    route: ReturnType<typeof resolveRegion>,
    input: HomeRequest,
  ) {
    const { generatedAt, reviewAfter } = content.manifest
    const at = Date.parse(instant.parse(input.at))
    const result =
      route.status === 'available' && file?.sha256 === route.sha256
        ? file.compare(input, route.distributor)
        : null
    return {
      ...edition,
      attribution: [...content.attribution],
      route,
      coverage: content.coverage,
      freshness: { generatedAt, reviewAfter, stale: at >= Date.parse(reviewAfter) },
      result,
    }
  }

  return createStaticCatalogue
}
