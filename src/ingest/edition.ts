import { objectLimit } from '../static.ts'
import { z } from 'zod'
import { buildRegionalRelease } from '../national/build.ts'
import {
  manifest,
  projection,
  scopeOf,
  sharedAreas,
  keyInput,
  verifiedRegion,
  type Projection,
} from '../national/regions.ts'
import { snapshot } from '../national/snapshot.ts'
import { digest, instant } from '../national/terms.ts'
import { canonical, decodeText, hash, put, read } from './store.ts'

const inputs = z.strictObject({
  generatedAt: instant,
  reviewAfter: instant.optional(),
  attribution: snapshot.shape.attribution,
  locations: manifest.shape.locations,
  networks: z.array(z.strictObject({ projection, termsSha256: digest })).min(1),
})

function readObject(root: string, id: string) {
  return decodeText(read(root, id, objectLimit))
}

// Listings have no stored revision key. Recreate it only for postcodes
// with a removal notice, so a withdrawn offer cannot return as unpriced.
function checkRemovedListings({ distributor, notices, listings }: Projection) {
  if (!listings || !notices.length) return
  const affected = new Set(notices.map((n) => n.postcode))
  const removed = new Set(notices.map((n) => n.key))
  for (const { postcodes, offers } of listings) {
    for (const postcode of postcodes) {
      if (!affected.has(postcode)) continue
      for (const offer of offers) {
        const scope = scopeOf({ ...offer, distributor, postcode })
        if (removed.has(hash(canonical([scope, offer.sha256]))))
          throw Error('Removed revision in listings')
      }
    }
  }
}

function* historyRows(p: Projection) {
  const areas = sharedAreas(p)
  for (const row of p.rows) {
    yield { row, postcode: row.postcode, key: row.key }
    for (const postcode of areas.get(row.key) ?? [])
      yield { row, postcode, key: hash(keyInput(row, postcode)) }
  }
}

function checkHistoryKeys(networks: Projection[]) {
  const keys = new Set<string>()
  for (const p of networks)
    for (const { key } of p.notices) {
      if (keys.has(key)) throw Error('Ambiguous regional history')
      keys.add(key)
    }
  // All row keys are derived from verified distributor and postcode
  // scopes. Notices can originate anywhere in the edition.
  for (const p of networks)
    for (const { key } of historyRows(p)) {
      if (keys.has(key)) throw Error('Ambiguous regional history')
      keys.add(key)
    }
  for (const network of networks) checkRemovedListings(network)
}

/** Recheck every object, including the independent projection digest and exact scope keys. */
export async function openEdition(root: string, id: string) {
  const raw = readObject(root, id)
  const content = snapshot.parse(JSON.parse(raw))
  if (canonical(content) !== raw) throw Error('Noncanonical snapshot')
  const networks: Projection[] = []
  for (const file of content.manifest.files) {
    const verified = await verifiedRegion(content.manifest, readObject(root, file.sha256))
    networks.push(verified.projection)
  }
  checkHistoryKeys(networks)
  return { ...content, networks }
}
type Edition = Awaited<ReturnType<typeof openEdition>>

/** Return a private review target only after reopening every bounded object and checking history keys. */
export async function stageEdition(root: string, value: unknown) {
  const { attribution, ...data } = inputs.parse(value)
  const { manifest, files } = await buildRegionalRelease(data)
  const content = snapshot.parse({ schema: 'static-1', coverage: 'partial', attribution, manifest })
  // Check the whole edition before writing any part to the shared evidence store.
  checkHistoryKeys(data.networks.map((n) => n.projection))
  const index = canonical(content)
  const regions = Object.values(files)
  if ([index, ...regions].some((raw) => Buffer.byteLength(raw) > objectLimit))
    throw Error('Static file too large')

  for (const raw of regions) put(root, Buffer.from(raw), objectLimit)
  const id = put(root, Buffer.from(index), objectLimit)
  await openEdition(root, id)
  return id
}

function history(p: Projection) {
  return p.notices.map((n) => ({ ...n, distributor: p.distributor }))
}
/** Throw on lost or altered notices. Only a signed rollback may undo a replacement. */
export function preserveNotices(previous: Edition, next: Edition, action: 'publish' | 'rollback') {
  const notices = new Map(next.networks.flatMap(history).map((n) => [n.key, n]))
  for (const n of previous.networks.flatMap(history)) {
    if (action === 'rollback' && n.reason === 'replaced') continue
    if (canonical(notices.get(n.key)) !== canonical(n)) throw Error('Lost removal notice')
  }
  return notices
}
function checkHistory(previous: Edition, next: Edition) {
  const notices = preserveNotices(previous, next, 'publish')
  for (const p of previous.networks) {
    const network = next.networks.find((n) => n.distributor === p.distributor)
    const rows = new Map<string, Projection['rows'][number]>()
    if (network) for (const { row, key } of historyRows(network)) rows.set(key, row)
    for (const { row: old, key, postcode } of historyRows(p)) {
      const current = rows.get(key)
      if (current) {
        if (
          Date.parse(current.observedAt) < Date.parse(old.observedAt) ||
          Date.parse(current.reviewedAt) < Date.parse(old.reviewedAt)
        )
          throw Error('Regressed evidence')
        continue
      }
      const notice = notices.get(key)
      if (notice?.postcode !== postcode || notice.distributor !== old.distributor)
        throw Error('Missing exact removal notice')
    }
  }
}

function changes<T>(before: T[], after: T[], key: (r: T) => string) {
  const previous = new Map(before.map((row) => [key(row), row]))
  const current = new Map(after.map((row) => [key(row), row]))
  // Keep previous order, then append new entries in the incoming order.
  const ids = new Set([...previous.keys(), ...current.keys()])
  return [...ids].flatMap((id) => {
    const from = previous.get(id) ?? null
    const to = current.get(id) ?? null
    return canonical(from) === canonical(to) ? [] : [{ id, from, to }]
  })
}
const sites = (e: Edition) =>
  e.networks.flatMap((p) => p.sites.map((s) => ({ ...s, distributor: p.distributor })))
const listings = ({ distributor, listings }: Projection) => ({ distributor, listings })
const rows = (e: Edition) => e.networks.flatMap((p) => p.rows)
const order = (e: Edition) =>
  e.networks.map((p) => ({
    distributor: p.distributor,
    keys: p.rows.map((r) => r.key),
    ...(p.shared && { shared: p.shared }),
  }))
/** Compare full review facts privately. A partial collection is never proof of withdrawal. */
export function editionChanges(previous: Edition | null, next: Edition) {
  if (previous) {
    const elapsed =
      Date.parse(next.manifest.generatedAt) - Date.parse(previous.manifest.generatedAt)
    if (elapsed < 0 || (elapsed === 0 && canonical(previous) !== canonical(next)))
      throw Error('Require a newer edition')
    checkHistory(previous, next)
  }
  return {
    generatedAt: next.manifest.generatedAt,
    reviewAfter: next.manifest.reviewAfter ?? null,
    previousReviewAfter: previous?.manifest.reviewAfter ?? null,
    attribution: { from: previous?.attribution ?? null, to: next.attribution },
    locations: changes(
      previous?.manifest.locations ?? [],
      next.manifest.locations,
      (r) => r.postcode,
    ),
    sites: changes(previous ? sites(previous) : [], sites(next), (s) =>
      canonical([s.distributor, s.postcode]),
    ),
    listings: changes(
      previous?.networks.filter((p) => p.listings).map(listings) ?? [],
      next.networks.filter((p) => p.listings).map(listings),
      (p) => p.distributor,
    ),
    revisions: changes(previous ? rows(previous) : [], rows(next), (r) => r.key),
    notices: changes(
      previous?.networks.flatMap(history) ?? [],
      next.networks.flatMap(history),
      (n) => n.key,
    ),
    order: changes(previous ? order(previous) : [], order(next), (p) => p.distributor),
  }
}
