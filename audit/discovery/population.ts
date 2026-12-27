import { parseDetail } from '../../src/ingest/source.ts'
import type { Capture } from '../../src/ingest/credits.ts'
import { hash } from '../../src/ingest/store.ts'
import { normalise, type NormalisedOffer } from '../../src/offer.ts'

export type DiscoveryCapture = { offer: NormalisedOffer; capture: Capture }

// Discovery stored one response per endpoint and opaque ID, without a
// collector manifest. Always derive the digest from the bytes being replayed.
export function population(sources: readonly Omit<Capture, 'sha256'>[]): DiscoveryCapture[] {
  const seen = new Set<string>()
  return sources.map(({ endpoint, listing, raw }) => {
    const key = JSON.stringify([endpoint, listing.planId])
    if (seen.has(key)) throw Error('Duplicate discovery capture ' + key)
    seen.add(key)
    const offer = normalise(parseDetail(raw, listing))
    return { offer, capture: { endpoint, listing, raw, sha256: hash(raw) } }
  })
}

export function matchesGeography(
  { constraints: c }: NormalisedOffer,
  postcode: string,
  distributor: string,
) {
  return !!(
    c.includedPostcodes?.includes(postcode) &&
    c.excludedPostcodes &&
    !c.excludedPostcodes.includes(postcode) &&
    c.distributors?.includes(distributor)
  )
}

type Features = { freeImport: readonly unknown[]; timedExport: readonly unknown[] }
export function hasWindow(e: Features) {
  return !!(e.freeImport.length || e.timedExport.length)
}

export function visibility(rows: readonly Features[]) {
  return {
    captures: rows.length,
    free: rows.filter((e) => e.freeImport.length).length,
    timed: rows.filter((e) => e.timedExport.length).length,
    both: rows.filter((e) => e.freeImport.length && e.timedExport.length).length,
    either: rows.filter(hasWindow).length,
  }
}
