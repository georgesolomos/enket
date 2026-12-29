import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { canonical, hash } from '../../src/ingest/store.ts'
import { dailyProfile } from '../../src/home/pilot-daily.ts'
import { buildCatalogue } from '../../src/ingest/catalogue.ts'
import { buildRegionalRelease } from '../../src/ingest/regional-release.ts'
import { nationalSample } from '../../src/ingest/national-sample.ts'
import { openRegion } from '../../src/home/regions.ts'
import { currentDetail } from './current.mjs'

// Join the exact 90 reviewed SA windows, never a test correction, quote or reduced capture.
export async function nationwide(entries) {
  const snapshot = readFileSync('.enket/p10-workload/sample.json')
  assert.equal(hash(snapshot), '22726bb6e6e1f8ff9591b2d59edeb97efbd2a182799d82e362ec5e90f387748d')
  const { retailers } = JSON.parse(snapshot)
  const observations = { ...nationalSample.observations }
  const sources = entries.map(({ capture }) => capture.sha256)
  const daily = entries.flatMap(({ selection }) => dailyProfile(selection.scope) ?? [])
  const dates = entries.map(({ capture, selection: { scope } }) => {
    currentDetail({ ...scope, sha256: capture.sha256 }, scope.postcode, capture.raw)
    const ref = retailers[scope.endpoint].details[scope.planId]
    assert.equal(ref.sha256, capture.sha256)
    return ref.fetchedAt
  })
  const pilot = buildCatalogue(dates.toSorted().at(-1), entries, [])
  for (const [i, row] of pilot.versions.entries())
    observations[row.key] = { observedAt: dates[i], failed: false }
  const termsSha256 = '1f956364d93b42bdf983ce775791099910000e5c3d96f1cf9fe3444858678b72'
  assert.equal(hash(canonical([pilot.catalogueId, daily])), termsSha256)
  const { manifest, files } = await buildRegionalRelease({
    ...nationalSample,
    observations,
    pilot,
    sources,
    daily,
    termsSha256,
  })
  const at = manifest.generatedAt
  assert.equal(manifest.files.length, 16)
  const totals = [0, 0, 0, 0]
  for (const [name, raw] of Object.entries(files)) {
    const compare = await openRegion(manifest, raw)
    const { postcode } = manifest.locations.find((l) => l.networks.includes(name))
    const { versions } = compare(
      { home: { postcode, solar: true, battery: true }, at },
      name,
    ).comparison
    const rows = Object.values(versions)
    const measures = [
      rows.length,
      rows.filter((r) => r.status !== 'unsupported' && r.status !== 'review-inactive').length,
      rows.filter(
        (r) => r.summer?.netAUD.status === 'indicative' && r.winter?.netAUD.status === 'indicative',
      ).length,
      rows.filter((r) => r.annualAUD?.status === 'indicative').length,
    ]
    console.log(name, ...measures)
    measures.forEach((value, i) => (totals[i] += value))
  }
  assert.deepEqual(totals, [109, 107, 10, 4])
  if (process.argv.includes('--stage')) {
    await import('./strategies.mjs')
    const { stageCandidate, reviewedSnapshots } = await import('../../src/ingest/candidate.ts')
    const snapshot = await stageCandidate('.enket/publication', { manifest, files })
    assert.equal(snapshot, reviewedSnapshots.joined)
    console.log('Private snapshot', snapshot)
  }
}
