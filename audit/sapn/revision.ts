import { hash } from '../../src/ingest/store.ts'
import { matchesGeography, type DiscoveryCapture } from '../discovery/population.ts'
import { postcode, distributor } from './regional.ts'

export type Revision = {
  distributor: string
  endpoint: string
  planId: string
  lastUpdated: string
  sha256: string
}

// population() has already checked the listing against the detail.
export function reviewedRevision<T extends Revision>(
  { capture, offer }: DiscoveryCapture,
  type: 'STANDING' | 'MARKET',
  reviews: readonly T[],
): T | null {
  const d = offer.detail
  const matches = reviews.filter(
    (r) =>
      r.endpoint === capture.endpoint &&
      r.planId === d.planId &&
      r.lastUpdated === d.lastUpdated &&
      r.distributor === distributor &&
      r.sha256 === capture.sha256,
  )
  if (
    matches.length !== 1 ||
    d.brand !== capture.endpoint ||
    d['type'] !== type ||
    d.customerType !== 'RESIDENTIAL' ||
    d.fuelType !== 'ELECTRICITY' ||
    !matchesGeography(offer, postcode, distributor) ||
    hash(capture.raw) !== capture.sha256
  )
    return null
  return matches[0]!
}
