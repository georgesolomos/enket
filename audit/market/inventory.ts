import { isDeepStrictEqual } from 'node:util'
import { z } from 'zod'
import { decodeResponse, page, parseDetail, type Listing } from '../../src/ingest/source.ts'

const date = z.iso.datetime({ offset: true }).transform(Date.parse)
const codes = z.array(z.string().regex(/^\d{4}$/))
const scope = z.object({
  effectiveFrom: date,
  effectiveTo: date.optional(),
  geography: z.object({
    distributors: z.array(z.string().min(1)).min(1),
    includedPostcodes: codes.min(1),
    excludedPostcodes: codes.default([]),
  }),
})

// Count candidate addresses separately from revisions. Never interpret missing
// or malformed geography as national coverage.
export function territory(plan: Listing, at: string) {
  const { effectiveFrom: start, effectiveTo: end, geography: g } = scope.parse(plan)
  const instant = date.parse(at)
  if (end !== undefined && end <= start) throw Error('Invalid offer period')
  let status = 'current'
  if (instant < start) status = 'future'
  if (end !== undefined && instant >= end) status = 'ended'
  const included = new Set(g.includedPostcodes)
  const kept = included.difference(new Set(g.excludedPostcodes))
  return {
    status,
    codes: [...kept],
    networks: [...new Set(g.distributors)],
    excluded: included.size - kept.size,
  }
}

// Compare every wire field before the parser trims names and brands.
export function exactDetail(plan: Listing, raw: Buffer) {
  const data = z.record(z.string(), z.unknown()).parse(decodeResponse(raw)['data'])
  for (const [field, value] of Object.entries(plan))
    if (!isDeepStrictEqual(data[field], value)) throw Error('Detail mismatch ' + field)
  const listing = page.shape.data.shape.plans.element.parse(plan)
  return parseDetail(raw, listing)
}

// A later private review may have a later build time. Reuse this capture
// only if no known start or end falls between collection and comparison.
export function sameOfferPeriod(rows: { plan: Listing }[], capturedAt: string, at: string) {
  const start = date.parse(capturedAt)
  const end = date.parse(at)
  if (end < start) throw Error('Comparison predates capture')
  for (const { plan } of rows) {
    for (const field of ['effectiveFrom', 'effectiveTo']) {
      if (plan[field] === undefined) continue
      const bound = date.parse(plan[field])
      if (start < bound && bound <= end) throw Error('Offer period changed')
    }
  }
}
