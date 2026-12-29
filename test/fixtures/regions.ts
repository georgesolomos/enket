import { dailyProfile } from '../../src/home/pilot-daily.ts'
import { archivedInputs, studyDatedInputs, studySubscriptionInputs } from './archived.ts'
import type { Catalogue } from '../../src/engine.ts'
import { buildRegionalRelease } from '../../src/ingest/regional-release.ts'
import { ausgrid, regionalSample } from '../../src/ingest/regional-reviews.ts'

// An invented source and exact postcode pin. Never include it in the sample build.
export const synthetic = {
  ...ausgrid[1],
  endpoint: 'example',
  name: 'Synthetic Ausgrid timer',
  planId: 'EXA9999999SRE2@EME',
  lastUpdated: '2026-12-27T00:00:00Z',
  effectiveFrom: '2026-12-28T00:00:00Z',
  sha256: 'ed4c52fcab4d8b3174c717a42d9680c428249cfa6cf9751c4e1558270be8ce90',
  keys: { '2250': 'f18cd38993c69cccb4b9a5c7efe982942f707b664e54bc821291ea937ee23efd' },
} as const

export function sampleRelease(pilot?: Catalogue) {
  if (!pilot) return buildRegionalRelease(regionalSample)
  const inputs = [...archivedInputs(), ...studyDatedInputs(), ...studySubscriptionInputs()]
  const sources = inputs.map(({ capture }) => capture.sha256)
  const daily = inputs.flatMap(({ selection }) => dailyProfile(selection.scope) ?? [])
  const creditReviews = pilot.versions
    .filter((v) => v.retailer.basis === 'corrected')
    .map((v) => ({
      key: v.key,
      from: '2026-12-01T00:00:00Z',
      until: '2027-01-01T00:00:00Z',
      fallback: {
        basis: 'listed' as const,
        audPerKWh: '0.01',
        applies: { from: '2023-07-01', through: '2024-06-30' },
      },
    }))
  // Freeze the two reduced exercises separately. A changed projection
  // must fail against these expectations even after rehashing the catalogue.
  const termsSha256 = pilot.quote
    ? 'd37520a85a31ad90d5a1d80ecc6b380e2898b46e42cbd2992c9c07de9466dfcc'
    : 'b51ee0698636ef67e35048ef83ab825e87970f449b8198b43a4af0e96e12d8b0'
  return buildRegionalRelease({
    ...regionalSample,
    pilot,
    sources,
    daily,
    creditReviews,
    termsSha256,
  })
}
