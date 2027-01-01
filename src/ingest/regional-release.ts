import { objectLimit } from '../static.ts'
import type { StrategyReview } from '../home/strategy-region.ts'
import type { Successor } from '../home/rollover.ts'
import type { Observations, CreditReview } from '../home/validity.ts'
import { join } from 'node:path'
import type { DailyRevision } from '../home/daily.ts'
import { adelaideTerms, release, type Catalogue, type Version, type Quote } from '../home/terms.ts'
import { manifest, openRegion, regionalFormat } from '../home/regions.ts'
import type { RegionalReview } from '../home/regional-review.ts'
import { atomic, canonical, hash, put } from './store.ts'

/**
 * Assemble explicitly selected public projections for 5000, in display order.
 * Keep the reviewed source keys intact. The caller must separately supply
 * the trusted terms digest before these facts can enter a regional release.
 */
export function assembleAdelaide(
  observedAt: string,
  rows: readonly {
    version: Version
    sourceSha256: string
    daily?: DailyRevision
  }[],
  quote: Quote | null = null,
) {
  const content = {
    schema: release.schema,
    rulesId: release.rulesId,
    postcode: '5000',
    distributor: 'SA Power Networks',
    observedAt,
    versions: rows.map((row) => row.version),
    quote,
  }
  const pilot = adelaideTerms.parse({ ...content, catalogueId: hash(canonical(content)) })
  return {
    pilot,
    sources: rows.map((r) => r.sourceSha256),
    daily: rows.flatMap((r) => r.daily ?? []),
  }
}

type Inputs = {
  strategies?: readonly {
    distributor: string
    rows: readonly StrategyReview[]
    strategySha256: string
  }[]
  successors?: readonly Successor[]
  observations?: Observations
  generatedAt: string
  reviewAfter: string
  observedAt: string
  locations: readonly { postcode: string; confirmArea?: string; networks: readonly string[] }[]
  reviews: readonly RegionalReview[]
} & (
  | {
      pilot: Catalogue
      sources: readonly string[]
      daily: readonly DailyRevision[]
      termsSha256: string
      creditReviews?: readonly CreditReview[]
    }
  | { pilot?: never; creditReviews?: never; sources?: never; daily?: never; termsSha256?: never }
)

/**
 * Package explicit public projections and complete reviewed candidate sets.
 * Validate the serialized files with the consumer before returning any release.
 * Source reconciliation and approval must precede use of these inputs.
 */
export async function buildRegionalRelease({
  generatedAt,
  reviewAfter,
  observedAt,
  locations,
  reviews,
  pilot,
  sources,
  daily,
  termsSha256,
  observations,
  creditReviews = [],
  successors = [],
  strategies = [],
}: Inputs) {
  const header = { ...regionalFormat, generatedAt }
  // A shared capture instant is an explicit assertion for uniform historical samples.
  // Mixed runs must supply every key so a missing observation cannot look fresh.
  const pending = new Set(Object.keys(observations ?? {}))
  function captures(keys: string[], at: string) {
    return Object.fromEntries(
      keys.map((key) => {
        pending.delete(key)
        return [key, observations ? observations[key] : { observedAt: at, failed: false }]
      }),
    )
  }

  const unmatched = new Set(successors)
  function renewals(keys: string[]) {
    const selected = successors.filter((r) => keys.includes(r.key))
    for (const row of selected) unmatched.delete(row)
    return selected
  }

  // A distributor gets exactly one file, whether it carries dated
  // offers, strategy examples, or the Adelaide pilot.
  const files: Record<string, string> = Object.create(null)
  for (const [distributor, rows] of Map.groupBy(reviews, (r) => r.distributor)) {
    const keys = rows.flatMap((row) => Object.values(row.keys))
    files[distributor] = JSON.stringify({
      ...header,
      distributor,
      observedAt,
      observations: captures(keys, observedAt),
      successors: renewals(keys),
      reviews: rows,
    })
  }

  const commitments = new Map<string, string>()
  for (const { distributor, rows, strategySha256 } of strategies) {
    if (files[distributor] || distributor === pilot?.distributor)
      throw Error('Duplicate regional file')
    commitments.set(distributor, strategySha256)
    files[distributor] = JSON.stringify({
      ...header,
      distributor,
      observedAt,
      observations: captures(
        rows.map((r) => r.key),
        observedAt,
      ),
      successors: [],
      strategies: rows,
    })
  }

  if (pilot && files[pilot.distributor]) throw Error('Duplicate regional file')
  if (pilot)
    files[pilot.distributor] = JSON.stringify({
      ...header,
      distributor: pilot.distributor,
      observedAt: pilot.observedAt,
      observations: captures(
        [...pilot.versions.map((v) => v.key), ...(pilot.quote ? [pilot.quote.key] : [])],
        pilot.observedAt,
      ),
      creditReviews,
      successors: renewals(pilot.versions.map((v) => v.key)),
      pilot,
      sources,
      daily,
    })

  // Do not silently discard a review that failed to match its scope.
  if (unmatched.size) throw Error('Unmatched successor')
  if (pending.size) throw Error('Unexpected source observation')

  const index = manifest.parse({
    ...header,
    reviewAfter,
    locations,
    files: Object.entries(files).map(([distributor, raw]) => ({
      distributor,
      sha256: hash(raw),
      ...(commitments.has(distributor) && { strategySha256: commitments.get(distributor) }),
      ...(distributor === pilot?.distributor && { termsSha256 }),
    })),
  })
  for (const raw of Object.values(files)) {
    if (Buffer.byteLength(raw) > objectLimit) throw Error('Static file too large')
    await openRegion(index, raw)
  }
  return { manifest: index, files }
}

/** Write verified content-addressed bytes before replacing the local manifest. */
export async function writeRegionalRelease(root: string, inputs: Inputs) {
  const { manifest, files } = await buildRegionalRelease(inputs)
  for (const raw of Object.values(files)) put(root, Buffer.from(raw), objectLimit)
  atomic(join(root, 'manifest.json'), manifest)
}
