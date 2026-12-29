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
  // Freeze the two reduced exercises separately. A changed projection
  // must fail against these expectations even after rehashing the catalogue.
  const termsSha256 = pilot.quote
    ? '2761858cd31f2d463293f87b1d66f4d2cb13c1f87e724c1cb2c41784a8d28cc3'
    : 'b51ee0698636ef67e35048ef83ab825e87970f449b8198b43a4af0e96e12d8b0'
  return buildRegionalRelease({ ...regionalSample, pilot, sources, daily, termsSha256 })
}
