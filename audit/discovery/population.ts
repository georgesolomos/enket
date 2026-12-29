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

type Plan = NormalisedOffer['interpretation']
function singleWindow(p: Plan) {
  const [tier] = p.freeImport
  if (
    p.freeImport.length !== 1 ||
    // Recognise the source shape before the separate clock check. An
    // unknown clock keeps a verification lead and a specific clock hold.
    p.imports.basis !== 'published' ||
    p.unverifiedTerms.some((t) => t.kind === 'hourly-cap') ||
    !tier?.path.endsWith('/rates/0') ||
    tier.measureUnit !== 'KWH' ||
    tier.windows.length !== 1
  )
    return null
  const w = tier.windows[0]!
  const days = new Set(w.days)
  if (days.size !== w.days.length) return null
  return { tier, w, days }
}

// Look at imports independently of any timed export. Keep the source
// period even when the incentive describes a different reset.
export function noonPeriod(p: Plan) {
  const one = singleWindow(p)
  if (!one) return null
  const { tier, w, days } = one
  return tier.volume === 24 &&
    days.size === 7 &&
    w.startTime === '12:00' &&
    w.endTime === '14:59' &&
    (tier.period === 'P1D' || tier.period === 'P1Y')
    ? tier.period
    : null
}

// Count comparable source shapes before checking the clock, circuit, dates
// or neighbouring rates. This never selects a study or a retailer rule.
export function windowShape(e: Plan) {
  if (!hasWindow(e)) return null
  if (!e.freeImport.length) return 'timed-export-only'
  if (e.timedExport.length) return 'other'
  if (noonPeriod(e) === 'P1D') return 'daily-24kWh'
  const one = singleWindow(e)
  if (!one) return 'other'
  const { tier, w, days } = one
  return tier.period === 'P1D' &&
    tier.volume === 15 &&
    days.size === 2 &&
    days.has('SAT') &&
    days.has('SUN') &&
    w.startTime === '10:00' &&
    w.endTime === '15:59'
    ? 'weekend-15kWh'
    : 'other'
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

// Source pattern only. Keep the existing single-window inventory and the
// "other" denominator stable. Order in the response need not be chronological.
function daily24(t: Plan['freeImport'][number]) {
  const w = t.windows[0]!
  return (
    t.period === 'P1D' &&
    t.volume === 24 &&
    t.windows.length === 1 &&
    w.days.length === 7 &&
    new Set(w.days).size === 7
  )
}

export function seasonalPair(p: Plan) {
  const tiers = p.freeImport
  if (tiers.length !== 2 || p.timedExport.length) return false
  function matches(from: string, through: string, start: string, end: string) {
    return tiers.some((t) => {
      const w = t.windows[0]!
      return (
        t.startDate === from &&
        t.endDate === through &&
        daily24(t) &&
        t.measureUnit === 'KWH' &&
        t.status === 'listed' &&
        w.startTime === start &&
        w.endTime === end
      )
    })
  }
  return matches('10-01', '04-30', '11:00', '14:59') && matches('05-01', '09-30', '12:00', '15:59')
}

// Compare repeated source hours, without assuming how either feed treats
// the last minute or whether the seasons actually cover the year.
export function repeatedInventory(captures: readonly DiscoveryCapture[]) {
  const plans = captures
    .map((c) => c.offer.interpretation)
    .filter((p) => p.freeImport.length > 1 && p.freeImport.every(daily24))
  const changes = (p: Plan) =>
    new Set(
      p.freeImport.map((t) => {
        const w = t.windows[0]!
        return w.startTime + '-' + w.endTime
      }),
    ).size > 1
  const shifting = plans.filter(changes)
  return {
    records: plans.length,
    sameHours: plans.length - shifting.length,
    shifting: shifting.length,
    shiftingMissingUnit: shifting.filter((p) => p.freeImport.some((t) => !t.measureUnit)).length,
    saPair: plans.filter(seasonalPair).length,
  }
}
