import { dailyProfile } from '../../src/home/pilot-daily.ts'
import { canonical, hash } from '../../src/ingest/store.ts'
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
  const termsSha256 = hash(canonical([pilot.catalogueId, daily]))
  return buildRegionalRelease({ ...regionalSample, pilot, sources, daily, termsSha256 })
}
