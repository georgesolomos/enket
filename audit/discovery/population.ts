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

// Count comparable source shapes before checking the clock, circuit, dates
// or neighbouring rates. This never selects a study or a retailer rule.
export function windowShape(e: NormalisedOffer['interpretation']) {
  if (!hasWindow(e)) return null
  if (!e.freeImport.length) return 'timed-export-only'
  const [tier] = e.freeImport
  const w = tier?.windows[0]
  if (
    e.freeImport.length === 1 &&
    !e.timedExport.length &&
    tier?.status === 'listed' &&
    tier.period === 'P1D' &&
    tier.measureUnit === 'KWH' &&
    tier.windows.length === 1 &&
    w
  ) {
    const days = new Set(w.days)
    if (days.size !== w.days.length) return 'other'
    if (tier.volume === 24 && days.size === 7 && w.startTime === '12:00' && w.endTime === '14:59')
      return 'daily-24kWh'
    if (
      tier.volume === 15 &&
      days.size === 2 &&
      days.has('SAT') &&
      days.has('SUN') &&
      w.startTime === '10:00' &&
      w.endTime === '15:59'
    )
      return 'weekend-15kWh'
  }
  return 'other'
}

// Other networks can have the same volume with different hours, several
// seasons or no explicit unit. Count records, never bands, in each measure.
export function middayInventory(captures: readonly DiscoveryCapture[]) {
  const plans = captures.map((c) => c.offer.interpretation)
  const daily = plans.filter((p) => p.freeImport.some((t) => t.volume === 24 && t.period === 'P1D'))
  return {
    noon: plans.filter((p) => windowShape(p) === 'daily-24kWh').length,
    weekend: plans.filter((p) => windowShape(p) === 'weekend-15kWh').length,
    daily24: daily.length,
    missingUnit: daily.filter((p) =>
      p.freeImport.some((t) => t.volume === 24 && t.period === 'P1D' && !t.measureUnit),
    ).length,
    multipleTiers: daily.filter((p) => p.freeImport.length > 1).length,
  }
}
