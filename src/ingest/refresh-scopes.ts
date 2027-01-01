import { sharedAreas, keyInput, type Projection, type Listing } from '../national/regions.ts'
import { hash } from './store.ts'

type Current = Listing & { codes: string[]; networks: string[] }
const id = (r: Pick<Listing, 'endpoint' | 'planId'>) => JSON.stringify([r.endpoint, r.planId])

/** Construct fresh exact scopes after a complete inventory. Retain reviewed
 * decisions on unchanged bytes only. Regenerate automatic terms from this
 * capture and preserve explicit removal notices. Missing routes or changed
 * manual dependencies require investigation, never a wider postcode join. */
export function refreshScopes(p: Projection, current: Current[], changed: Set<string>): Projection {
  const sites = new Set(p.sites.map((s) => s.postcode))
  const remaining = new Map<string, Set<string>>()
  const sources = new Map<string, Current>()
  for (const r of current) {
    if (!r.networks.includes(p.distributor)) continue
    if (
      !r.codes.length ||
      new Set(r.codes).size !== r.codes.length ||
      sources.has(id(r)) ||
      r.codes.some((code) => !sites.has(code))
    )
      throw Error('Check new or duplicate supply')
    sources.set(id(r), r)
    remaining.set(id(r), new Set(r.codes))
  }
  const areas = sharedAreas(p)
  const rows = []
  const notices = [...p.notices]
  const shared = []
  for (const r of p.rows) {
    const old = [r.postcode, ...(areas.get(r.key) ?? [])]
    const source = sources.get(id(r))
    const manual = r.offerType === 'manual'
    const retained = manual || r.kind !== 'recurring' || !r.automatic
    // A second unchanged capture cannot clear an unresolved review.
    const unresolved =
      r.kind === 'recurring' && r.automatic?.holds.includes('recheck changed reviewed terms')
    if (source && (unresolved || (retained && source.sha256 !== r.sha256)))
      changed.add(source.sha256)
    const active = []
    if (!retained && source?.sha256 === r.sha256 && old.every((c) => remaining.get(id(r))?.has(c)))
      continue
    for (const postcode of old) {
      if (manual || (source?.sha256 === r.sha256 && remaining.get(id(r))?.has(postcode))) {
        if (retained) {
          active.push(postcode)
          remaining.get(id(r))?.delete(postcode)
        }
      } else {
        const reason = source ? ('replaced' as const) : ('withdrawn' as const)
        notices.push({ postcode, key: hash(keyInput(r, postcode)), reason })
      }
    }
    const [postcode, ...postcodes] = active
    if (!postcode) continue
    const key = hash(keyInput(r, postcode))
    rows.push({ ...r, postcode, key })
    if (postcodes.length) shared.push({ postcodes, keys: [key] })
  }
  const groups = new Map<string, { postcodes: string[]; offers: Listing[] }>()
  for (const [key, codes] of remaining) {
    if (!codes.size) continue
    const postcodes = [...codes].sort()
    const signature = postcodes.join(',')
    const group = groups.get(signature) ?? { postcodes, offers: [] }
    const {
      endpoint,
      planId,
      sha256,
      lastUpdated,
      observedAt,
      offerType,
      name,
      effectiveFrom,
      effectiveTo,
      controlledLoad,
    } = sources.get(key)!
    group.offers.push({
      endpoint,
      planId,
      sha256,
      lastUpdated,
      observedAt,
      offerType,
      name,
      effectiveFrom,
      effectiveTo,
      controlledLoad,
    })
    groups.set(signature, group)
  }
  const { distributor, sites: locations } = p
  return {
    distributor,
    sites: locations,
    notices,
    rows,
    ...(shared.length && { shared }),
    ...(groups.size && { listings: [...groups.values()] }),
  }
}
