import { z } from 'zod'
import { canonical, sha256Of } from '../canonical.ts'
import { solarSharerReference } from '../home/solar-sharer.ts'
import { digest, instant, label, postcode, revision, type Revision } from './terms.ts'

const unique = (items: string[]) => new Set(items).size === items.length
export const format = { schema: 'regional-6', rulesId: 'household-1' } as const
const header = {
  schema: z.literal(format.schema),
  rulesId: z.literal(format.rulesId),
  generatedAt: instant,
}
const location = z.strictObject({
  postcode,
  networks: z.array(label).min(1).refine(unique),
  confirmArea: label.optional(),
})
const descriptor = z.strictObject({ distributor: label, sha256: digest, termsSha256: digest })
export const manifest = z
  .strictObject({
    ...header,
    reviewAfter: instant,
    locations: z.array(location).min(1),
    files: z.array(descriptor),
  })
  .refine(
    (m) =>
      Date.parse(m.generatedAt) < Date.parse(m.reviewAfter) &&
      unique(m.locations.map((r) => r.postcode)) &&
      unique(m.files.map((r) => r.distributor)) &&
      unique(m.files.map((r) => r.sha256)) &&
      m.files.every((f) => m.locations.some((l) => l.networks.includes(f.distributor))),
  )
const site = z.strictObject({
  postcode,
  zone: z.enum([
    'Australia/Sydney',
    'Australia/Brisbane',
    'Australia/Perth',
    'Australia/Adelaide',
    'Australia/Darwin',
    'Australia/Melbourne',
    'Australia/Hobart',
    'Australia/Broken_Hill',
    'Australia/Eucla',
    'Australia/Lord_Howe',
  ]),
  solarYield: z.array(z.number().min(0).max(24).multipleOf(0.01)).length(12).nullable(),
})
export const projection = z.strictObject({
  distributor: label,
  sites: z.array(site).min(1),
  rows: z.array(revision),
  notices: z.array(
    z.strictObject({ postcode, key: digest, reason: z.enum(['withdrawn', 'replaced']) }),
  ),
})
const file = z.strictObject({ ...header, projection })
export type Projection = z.infer<typeof projection>
export type Site = z.infer<typeof site>
type Manifest = z.infer<typeof manifest>
function resolve(index: Manifest, code: string, choice?: string) {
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

/**
 * Resolve an exact postcode in a trusted application manifest locally.
 * Ask for a distributor on ambiguous coverage. Only the returned digest
 * is needed to address a file. Missing coverage says nothing about eligibility.
 */
export function resolveRegion(source: unknown, code: string, distributor?: string) {
  return resolve(manifest.parse(source), postcode.parse(code), distributor)
}
/** Identity binds one listing revision and address scope to its source bytes. */
export function scopeOf(
  r: Pick<Revision, 'endpoint' | 'planId' | 'lastUpdated' | 'distributor' | 'postcode'>,
) {
  const { endpoint, planId, lastUpdated, distributor, postcode } = r
  return { endpoint, planId, ...(lastUpdated && { lastUpdated }), distributor, postcode }
}
function checkRegulation(r: Revision, site: Site) {
  if (r.kind !== 'dated') return
  if (r.basis === 'midday-power-saver' && site.zone !== 'Australia/Melbourne')
    throw Error('Outside Victorian review')
  if (r.basis !== 'solar-sharer') return
  const reference = solarSharerReference(
    r.distributor as Parameters<typeof solarSharerReference>[0],
    '2027-01-01',
  )
  if (!reference || r.from !== reference.from || r.until !== reference.until)
    throw Error('Outside standing review')
}
async function checkRows(index: Manifest, p: Projection) {
  const sites = new Map(p.sites.map((s) => [s.postcode, s]))
  if (sites.size !== p.sites.length) throw Error('Repeated postcode')
  for (const s of p.sites)
    if (resolve(index, s.postcode, p.distributor).status !== 'available')
      throw Error('Outside routing')
  if (
    !unique([...p.rows, ...p.notices].map((r) => r.key)) ||
    p.notices.some((n) => !sites.has(n.postcode))
  )
    throw Error('Invalid notice or duplicate key')
  const scopes = new Set<string>()
  for (const r of p.rows) {
    const site = sites.get(r.postcode)
    if (
      !site ||
      r.distributor !== p.distributor ||
      Date.parse(r.reviewedAt) > Date.parse(index.generatedAt)
    )
      throw Error('Outside review')
    checkRegulation(r, site)
    const scope = scopeOf(r)
    const id = canonical(scope)
    if (scopes.has(id) || (await sha256Of(canonical([scope, r.sha256]))) !== r.key)
      throw Error('Invalid revision')
    scopes.add(id)
  }
}

/** Verify transport, ordered reviewed terms and every source-bound key before installation. */
export async function verifiedRegion(source: unknown, raw: string) {
  const index = manifest.parse(source)
  const sha256 = await sha256Of(raw)
  const descriptor = index.files.find((f) => f.sha256 === sha256)
  const data = file.parse(JSON.parse(raw))
  const p = data.projection
  if (
    !descriptor ||
    data.generatedAt !== index.generatedAt ||
    descriptor.distributor !== p.distributor ||
    canonical(data) !== raw
  )
    throw Error('Incompatible network file')
  if ((await sha256Of(canonical(p))) !== descriptor.termsSha256)
    throw Error('Unreviewed projection')
  await checkRows(index, p)
  return { index, sha256, projection: p }
}
