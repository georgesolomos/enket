// Portable fixtures only. Include pins and holds. Exclude the changing outer envelope.
import { openRegion } from '../../../src/engine.ts'
import { buildCatalogue } from '../../../src/ingest/catalogue.ts'
import {
  archivedInputs,
  studyDatedInputs,
  studySubscriptionInputs,
} from '../../fixtures/archived.ts'
import { sampleRelease } from '../../fixtures/regions.ts'
import { at, createRequest } from '../../fixtures/home.ts'
import { createCorrection } from '../../fixtures/pilot.ts'
import { aglRewards } from '../../fixtures/offers/agl-rewards.ts'
import { canonical, hash } from '../../../src/ingest/store.ts'
const pilot = buildCatalogue(
  at,
  [...archivedInputs(), ...studyDatedInputs(), ...studySubscriptionInputs()],
  [createCorrection()],
  aglRewards(),
)
const { manifest, files } = await sampleRelease(pilot)
const results = []
for (const { postcode, networks } of manifest.locations) {
  const name = networks[0]
  if (!files[name]) continue
  const compare = await openRegion(manifest, files[name])
  for (const solar of [true, false])
    for (const battery of [true, false]) {
      const q = createRequest({ home: { postcode, solar, battery }, at: '2026-12-29T00:00:00Z' })
      const { comparison } = compare(q, name)
      results.push(comparison)
      if (solar && battery)
        for (const [current, row] of Object.entries(comparison.versions)) {
          results.push(
            compare(
              { ...q, current, starredKeys: [current], lookup: { planId: row.facts.planId } },
              name,
            ).comparison,
          )
        }
    }
}
const line = canonical(results) + '\n'
if (process.argv.includes('--json')) process.stdout.write(line)
else console.log(results.length, 'canonical household results', hash(line))
