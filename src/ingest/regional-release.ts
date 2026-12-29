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
  generatedAt: string
  reviewAfter: string
  observedAt: string
  locations: readonly { postcode: string; networks: readonly string[] }[]
  reviews: readonly RegionalReview[]
} & (
  | {
      pilot: Catalogue
      sources: readonly string[]
      daily: readonly DailyRevision[]
      termsSha256: string
    }
  | { pilot?: never; sources?: never; daily?: never; termsSha256?: never }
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
}: Inputs) {
  const header = { ...regionalFormat, generatedAt }
  const files: Record<string, string> = Object.create(null)
  for (const [distributor, rows] of Map.groupBy(reviews, (r) => r.distributor)) {
    files[distributor] = JSON.stringify({ ...header, distributor, observedAt, reviews: rows })
  }
  if (pilot)
    files[pilot.distributor] = JSON.stringify({
      ...header,
      distributor: pilot.distributor,
      observedAt: pilot.observedAt,
      pilot,
      sources,
      daily,
    })
  const index = manifest.parse({
    ...header,
    reviewAfter,
    locations,
    files: Object.entries(files).map(([distributor, raw]) => ({
      distributor,
      sha256: hash(raw),
      ...(distributor === pilot?.distributor && { termsSha256 }),
    })),
  })
  for (const raw of Object.values(files)) await openRegion(index, raw)
  return { manifest: index, files }
}

/** Write verified content-addressed bytes before replacing the local manifest. */
export async function writeRegionalRelease(root: string, inputs: Inputs) {
  const { manifest, files } = await buildRegionalRelease(inputs)
  for (const raw of Object.values(files)) put(root, Buffer.from(raw))
  atomic(join(root, 'manifest.json'), manifest)
}
