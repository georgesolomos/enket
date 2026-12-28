import { z } from 'zod'
import { catalogue, instant, release } from './catalogue.ts'
import { compareHome } from './compare.ts'
import { request, type HomeRequest } from './day.ts'
import { regionalReviews } from './regional-reviews.ts'
import { compareDatedRegion } from './dated-region.ts'

// The discovery replay checks these exact candidate sets. Omitting an
// unreviewed neighbour must not turn a split postcode into a unique match.
export const regionalLocations: Readonly<Record<string, readonly string[]>> = {
  '2000': ['Ausgrid'],
  '2250': ['Ausgrid', 'Endeavour'],
  '3075': ['AusNet Services (electricity)'],
  '4000': ['Energex'],
  '5000': ['SA Power Networks'],
  '7000': ['TasNetworks'],
  '4870': ['Ergon'],
}
const postcode = z.string().regex(/^\d{4}$/)
const locations = z
  .array(z.strictObject({ postcode, networks: z.array(z.string()) }))
  .refine((rows) => {
    const codes = new Set(rows.map((row) => row.postcode))
    if (codes.size !== rows.length || codes.size !== Object.keys(regionalLocations).length)
      return false
    return rows.every((row) => {
      const expected = regionalLocations[row.postcode]
      return (
        expected &&
        expected.length === row.networks.length &&
        expected.every((n) => row.networks.includes(n))
      )
    })
  })
const header = {
  schema: z.literal('regional-1'),
  rulesId: z.literal('timers-1+' + release.rulesId),
  generatedAt: instant,
}
const sa = z.literal('SA Power Networks')
const network = z.enum(['Ausgrid', 'AusNet Services (electricity)', 'Energex'])
const descriptor = z.strictObject({
  distributor: z.union([network, sa]),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
})
const unique = (values: string[]) => new Set(values).size === values.length
const manifest = z
  .strictObject({ ...header, reviewAfter: instant, locations, files: z.array(descriptor) })
  .refine((m) => Date.parse(m.generatedAt) < Date.parse(m.reviewAfter))
  .refine((m) => unique(m.files.map((f) => f.distributor)) && unique(m.files.map((f) => f.sha256)))
const file = z
  .discriminatedUnion('distributor', [
    z.strictObject({ ...header, observedAt: instant, distributor: sa, pilot: catalogue }),
    z.strictObject({
      ...header,
      observedAt: instant,
      distributor: network,
      keys: z.array(z.string()).min(1).refine(unique),
    }),
  ])
  .refine((f) => Date.parse(f.observedAt) <= Date.parse(f.generatedAt))

type Manifest = z.infer<typeof manifest>
function resolve(index: Manifest, code: string, choice?: string) {
  const networks = index.locations.find((row) => row.postcode === code)?.networks
  if (!networks) return { status: 'unsupported' as const }
  if (choice === undefined && networks.length > 1)
    return { status: 'choose-network' as const, networks }
  const distributor = choice ?? networks[0]!
  if (!networks.includes(distributor)) return { status: 'network-mismatch' as const, networks }
  const selected = index.files.find((f) => f.distributor === distributor)
  if (!selected) return { status: 'no-reviewed-plans' as const, distributor }
  return { status: 'available' as const, ...selected }
}

/**
 * Resolve an exact postcode in a trusted application manifest locally.
 * Ask for a distributor on ambiguous coverage. Only the returned digest
 * is needed to address a file. Missing coverage says nothing about eligibility.
 */
export function resolveRegion(source: unknown, code: string, distributor?: string) {
  return resolve(manifest.parse(source), postcode.parse(code), distributor)
}

async function digest(raw: string) {
  const bytes = new TextEncoder().encode(raw)
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function reviewedKeys(distributor: string, keys: string[], observedAt: string) {
  return keys.map((key) => {
    for (const review of regionalReviews) {
      if (review.distributor !== distributor) continue
      const match = Object.entries(review.keys).find(([, id]) => key === id)
      if (!match) continue
      if (Date.parse(review.lastUpdated) > Date.parse(observedAt))
        throw Error('Revision after observation')
      return { key, postcode: match[0], review }
    }
    throw Error('Unreviewed regional key')
  })
}

/**
 * Verify an immutable UTF-8 JSON file against a trusted manifest in a secure
 * context. Keep the returned comparison function local to the worker.
 * Recheck the chosen network on every visit. Old files retain their age
 * and stale flag. Invalid files throw without replacing a usable release.
 */
export async function openRegion(source: unknown, raw: string) {
  const index = manifest.parse(source)
  const sha256 = await digest(raw)
  const descriptor = index.files.find((f) => f.sha256 === sha256)
  if (!descriptor) throw Error('Unknown catalogue digest')
  const data = file.parse(JSON.parse(raw))
  const { distributor, generatedAt, observedAt } = data
  if (descriptor.distributor !== distributor || generatedAt !== index.generatedAt)
    throw Error('Regional release mismatch')
  if ('pilot' in data && data.pilot.observedAt !== observedAt) throw Error('Observation mismatch')
  const versions = 'keys' in data ? reviewedKeys(distributor, data.keys, observedAt) : []
  return (input: HomeRequest, choice?: string) => {
    const query = request.parse(input)
    const route = resolve(index, query.home.postcode, choice)
    if (route.status !== 'available' || route.sha256 !== sha256)
      throw Error('Choose the matching network file')
    const { reviewAfter } = index
    const at = Date.parse(query.at)
    const comparison =
      'pilot' in data ? compareHome(data.pilot, query) : compareDatedRegion(versions, query)
    return {
      schema: index.schema,
      rulesId: index.rulesId,
      sha256,
      distributor,
      coverage: 'partial' as const,
      freshness: {
        generatedAt,
        observedAt,
        reviewAfter,
        stale: at >= Date.parse(reviewAfter),
        beforeObservation: at < Date.parse(observedAt),
      },
      comparison,
    }
  }
}
