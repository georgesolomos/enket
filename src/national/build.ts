import { canonical, sha256Of } from '../canonical.ts'
import { format, timedFormat, manifest, verifiedRegion, type Projection } from './regions.ts'

type Inputs = {
  generatedAt: string
  reviewAfter: string
  locations: readonly {
    postcode: string
    networks: readonly string[]
    confirmArea?: string | undefined
  }[]
  networks: readonly { projection: Projection; termsSha256: string }[]
}
/** Package one mixed file per network. Supply independent review commitments.
 * Reopen the exact canonical bytes before returning any part of the edition. */
export async function buildRegionalRelease({
  generatedAt,
  reviewAfter,
  locations,
  networks,
}: Inputs) {
  const files: Record<string, string> = Object.create(null)
  const edition = networks.some((n) =>
    n.projection.rows.some((r) => r.kind === 'recurring' && r.schedule),
  )
    ? timedFormat
    : format
  const descriptors = []
  for (const { projection, termsSha256 } of networks) {
    const { distributor } = projection
    const raw = canonical({ ...edition, generatedAt, projection })
    descriptors.push({ distributor, termsSha256, sha256: await sha256Of(raw) })
    files[distributor] = raw
  }
  const index = manifest.parse({
    ...edition,
    generatedAt,
    reviewAfter,
    locations,
    files: descriptors,
  })
  for (const raw of Object.values(files)) await verifiedRegion(index, raw)
  return { manifest: index, files }
}
