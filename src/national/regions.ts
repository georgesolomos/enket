import { routeFor as resolve } from '../static.ts'
import { regionCity, type UsageRegion } from './usage.ts'
import { sunlight } from './sunlight.ts'
import { z } from 'zod'
import { canonical, sha256Of } from '../canonical.ts'
import { decisionDate } from '../calendar.ts'
import { solarSharerPeriod, solarSharerReference } from '../home/solar-sharer.ts'
import {
  digest,
  instant,
  label,
  middayPowerSaverPeriod,
  postcode,
  revision,
  type Dated,
  type Revision,
} from './terms.ts'

const unique = (items: string[]) => new Set(items).size === items.length
export const format = { schema: 'regional-8', rulesId: 'household-4' } as const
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
    reviewAfter: instant.optional(),
    locations: z.array(location).min(1),
    files: z.array(descriptor),
  })
  .refine(
    (m) =>
      unique(m.locations.map((r) => r.postcode)) &&
      unique(m.files.map((r) => r.distributor)) &&
      unique(m.files.map((r) => r.sha256)) &&
      m.files.every((f) => m.locations.some((l) => l.networks.includes(f.distributor))),
  )
const site = z
  .strictObject({
    postcode,
    confirmArea: label.optional(),
    gaps: z.array(label).min(1).optional(),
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
    usageRegion: z.enum(Object.keys(regionCity) as UsageRegion[]).optional(),
    solarCity: z.enum(Object.keys(sunlight) as (keyof typeof sunlight)[]).optional(),
    solarYield: z.array(z.number().min(0).max(24).multipleOf(0.01)).length(12).nullable(),
  })
  .refine(
    (s) => !s.usageRegion || regionCity[s.usageRegion] === s.solarCity,
    'Household region mismatch',
  )
  .refine((s) => !s.solarCity || sunlight[s.solarCity].zone === s.zone, 'Solar clock mismatch')
// A listing is evidence of a possible match only. It cannot carry a rate,
// a review date, a permission, or an instruction to switch.
const listing = z
  .strictObject({
    endpoint: label,
    planId: label,
    name: label,
    offerType: z.enum(['MARKET', 'REGULATED', 'STANDING']),
    lastUpdated: instant,
    observedAt: instant,
    effectiveFrom: instant,
    effectiveTo: instant.nullable(),
    sha256: digest,
    controlledLoad: z.boolean(),
  })
  .refine(
    (r) =>
      Date.parse(r.lastUpdated) <= Date.parse(r.observedAt) &&
      (!r.effectiveTo || Date.parse(r.effectiveFrom) < Date.parse(r.effectiveTo)),
  )
export type Listing = z.infer<typeof listing>
const group = z.strictObject({
  postcodes: z.array(postcode).min(1).refine(unique),
  offers: z.array(listing).min(1),
})
export const projection = z.strictObject({
  distributor: label,
  sites: z.array(site).min(1),
  rows: z.array(revision),
  // Additional, explicit scopes for identical terms. The original
  // postcode stays on the source row and cannot appear again here.
  shared: z
    .array(
      z.strictObject({
        postcodes: z.array(postcode).min(1).refine(unique),
        keys: z.array(digest).min(1).refine(unique),
      }),
    )
    .min(1)
    .optional(),
  listings: z.array(group).min(1).optional(),
  notices: z.array(
    z.strictObject({ postcode, key: digest, reason: z.enum(['withdrawn', 'replaced']) }),
  ),
})
const file = z.strictObject({ ...header, projection })
export type Projection = z.infer<typeof projection>
export type Site = z.infer<typeof site>
type Manifest = z.infer<typeof manifest>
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
  if (r.basis !== 'midday-power-saver' && r.basis !== 'solar-sharer') return
  // Require an intersection with this determination. The timer separately
  // requires both complete contract days before allocating a single minute.
  const period = r.basis === 'solar-sharer' ? solarSharerPeriod : middayPowerSaverPeriod
  const first = decisionDate(Date.parse(r.effectiveFrom), site.zone)
  const last = r.effectiveTo && decisionDate(Date.parse(r.effectiveTo) - 1, site.zone)
  if (first > period.through || (last && last < period.from))
    throw Error('Outside regulated period')
  if (r.basis === 'midday-power-saver') {
    if (site.zone !== 'Australia/Melbourne' || r.distributor !== 'AusNet Services (electricity)')
      throw Error('Outside Victorian review')
    return
  }
  checkSolarSharer(r, site, first < period.from ? period.from : first)
}

function checkSolarSharer(r: Dated, site: Site, date: string) {
  const zones: Record<string, string[]> = {
    Ausgrid: ['Australia/Sydney'],
    'Endeavour Energy': ['Australia/Sydney'],
    'Essential Energy': ['Australia/Sydney', 'Australia/Broken_Hill'],
    Energex: ['Australia/Brisbane'],
    'SA Power Networks': ['Australia/Adelaide'],
  }
  if (!Object.hasOwn(zones, r.distributor) || !zones[r.distributor]?.includes(site.zone))
    throw Error('Outside regulated clock scope')
  const reference = solarSharerReference(
    r.distributor as Parameters<typeof solarSharerReference>[0],
    date,
  )
  if (!reference || r.from !== reference.from || r.until !== reference.until)
    throw Error('Outside standing review')
}
function checkListings(p: Projection, sites: Map<string, Site>, generatedAt: string) {
  // Each listing occurs once per distributor. A scoped review takes its
  // place only where explicitly excluded from the listing's postcode set.
  const areas = new Map<string, Set<string>>()
  const id = (r: Listing | Revision) => canonical([r.endpoint, r.planId, r.lastUpdated])
  for (const { postcodes, offers } of p.listings ?? []) {
    const codes = new Set(postcodes)
    if (postcodes.some((c) => !sites.has(c))) throw Error('Outside listing scope')
    for (const r of offers) {
      if (Date.parse(r.observedAt) > Date.parse(generatedAt) || areas.has(id(r)))
        throw Error('Invalid listing')
      areas.set(id(r), codes)
    }
  }
  return areas
}

/** Index explicit additional postcodes by the first source-bound key.
 * Unreferenced rows apply only to their own postcode. */
export function sharedAreas(p: Projection) {
  const areas = new Map<string, string[]>()
  for (const group of p.shared ?? [])
    for (const key of group.keys) {
      if (areas.has(key)) throw Error('Repeated shared key')
      areas.set(key, group.postcodes)
    }
  return areas
}

/** Recreate the exact local identity used by a separately stored row. */
export function keyInput(r: Revision, postcode: string) {
  return canonical([{ ...scopeOf(r), postcode }, r.sha256])
}

async function checkScopes(index: Manifest, p: Projection, sites: Map<string, Site>) {
  const areas = sharedAreas(p)
  const listings = checkListings(p, sites, index.generatedAt)
  const scopes = new Map<string, Set<string>>()
  const removed = new Set(p.notices.map((n) => n.key))
  const affected = new Set(p.notices.map((n) => n.postcode))
  let matches = 0
  for (const r of p.rows) {
    if (!sites.has(r.postcode)) throw Error('Outside review')
    if (r.distributor !== p.distributor || Date.parse(r.reviewedAt) > Date.parse(index.generatedAt))
      throw Error('Outside review')
    if ((await sha256Of(keyInput(r, r.postcode))) !== r.key) throw Error('Invalid revision')
    const id = canonical([r.endpoint, r.planId, r.lastUpdated])
    const seen = scopes.get(id) ?? new Set<string>()
    scopes.set(id, seen)
    for (const code of [r.postcode, ...(areas.get(r.key) ?? [])]) {
      // Bound expansion independently of transport bytes. The January
      // market has fewer than a million matches on any network.
      if (++matches > 1_000_000) throw Error('Too many regional matches')
      const site = sites.get(code)
      if (!site) throw Error('Outside review')
      if (seen.has(code)) throw Error('Invalid revision')
      if (listings.get(id)?.has(code)) throw Error('Duplicate listing and review')
      if (affected.has(code) && removed.has(await sha256Of(keyInput(r, code))))
        throw Error('Removed shared revision')
      if (r.kind === 'recurring' && r.reward?.hourly && !site.usageRegion)
        throw Error('Hourly reward needs a regional demand profile')
      checkRegulation(r, site)
      seen.add(code)
    }
    areas.delete(r.key)
  }
  if (areas.size) throw Error('Unknown shared key')
}
async function checkRows(index: Manifest, p: Projection) {
  const sites = new Map(p.sites.map((s) => [s.postcode, s]))
  if (sites.size !== p.sites.length) throw Error('Repeated postcode')
  for (const s of p.sites) {
    const area = index.locations.find((l) => l.postcode === s.postcode)?.confirmArea
    if (s.confirmArea !== area) throw Error('Area confirmation mismatch')
    if (resolve(index, s.postcode, p.distributor).status !== 'available')
      throw Error('Outside routing')
  }
  if (
    !unique([...p.rows, ...p.notices].map((r) => r.key)) ||
    p.notices.some((n) => !sites.has(n.postcode))
  )
    throw Error('Invalid notice or duplicate key')
  await checkScopes(index, p, sites)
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
