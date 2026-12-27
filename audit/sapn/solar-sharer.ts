// Private scope of the evidence reviewed in study.md. Classification is
// specific to each captured revision. The regional rule lives in src/home.
import type { SolarSharerTerms } from '../../src/home/solar-sharer.ts'
import { hash } from '../../src/ingest/store.ts'
import { matchesGeography, type DiscoveryCapture } from '../discovery/population.ts'
import { postcode, distributor } from './regional.ts'

export type SolarSharerReview = SolarSharerTerms & {
  endpoint: string
  planId: string
  lastUpdated: string
  sha256: string
}

const agl = { endpoint: 'agl', distributor: 'SA Power Networks', retailerDailyKWh: 24 } as const
const reviewed: readonly SolarSharerReview[] = [
  {
    ...agl,
    planId: 'AGL1123054SRE3@EME',
    lastUpdated: '2026-12-09T04:45:15.807Z',
    sha256: '2d2b2f06d2a49512ce3343f51be6dc36e5ccb2bb9eb93592c91986cb641d6828',
  },
  {
    ...agl,
    planId: 'AGL1175154SRE3@EME',
    lastUpdated: '2026-12-09T04:45:24.748Z',
    sha256: 'a3db22343a6dbb385552bcfa28dc97beb5e40da96d3cf4522194c009ef5e227a',
  },
  {
    ...agl,
    planId: 'AGL1175153SRE3@EME',
    lastUpdated: '2026-12-09T04:45:16.492Z',
    sha256: '5bcf03afd3b0b88df55e3e719c7e0d32f489b8501923a58fa8fbd5370968ee6c',
  },
]

// population() has already checked the listing against the detail.
export function reviewedSolarSharer(
  { capture, offer }: DiscoveryCapture,
  reviews: readonly SolarSharerReview[] = reviewed,
): SolarSharerTerms | null {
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
    d['type'] !== 'STANDING' ||
    d.customerType !== 'RESIDENTIAL' ||
    d.fuelType !== 'ELECTRICITY' ||
    !matchesGeography(offer, postcode, distributor) ||
    hash(capture.raw) !== capture.sha256
  )
    return null
  const { distributor: network, retailerDailyKWh } = matches[0]!
  return { distributor: network, retailerDailyKWh }
}
