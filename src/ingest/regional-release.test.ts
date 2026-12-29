import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { it } from 'node:test'
import { createTempDirectory } from '../../test/helpers/temp-directory.ts'
import { pilot } from '../../test/fixtures/pilot.ts'
import { synthetic } from '../../test/fixtures/regions.ts'
import { openRegion, resolveRegion } from '../home/regions.ts'
import { regionalSample, ausgrid, energex } from './regional-reviews.ts'
import { writeRegionalRelease, buildRegionalRelease } from './regional-release.ts'
import { read } from './store.ts'

it('repeats a local build and keeps the earlier objects and manifest after a failed addition', async (t) => {
  const root = createTempDirectory(t)
  const index = () => readFileSync(join(root, 'manifest.json'), 'utf8')
  await writeRegionalRelease(root, regionalSample)
  const first = index()
  const route = resolveRegion(JSON.parse(first), '2250', 'Ausgrid')
  assert.equal(route.status, 'available')
  const original = read(root, route.sha256).toString()
  await writeRegionalRelease(root, regionalSample)
  assert.equal(index(), first)
  const reviews = [...regionalSample.reviews, synthetic]
  const privateReview = { ...synthetic, approval: { journal: 'private' } }
  await assert.rejects(
    writeRegionalRelease(root, { ...regionalSample, reviews: [privateReview] }),
    /approval/,
  )
  assert.equal(index(), first)
  await writeRegionalRelease(root, { ...regionalSample, reviews })
  const next = resolveRegion(JSON.parse(index()), '2250', 'Ausgrid')
  assert.equal(next.status, 'available')
  assert.notEqual(next.sha256, route.sha256)
  assert.equal(read(root, route.sha256).toString(), original)
  await openRegion(JSON.parse(first), original)
})

it('cannot drop a reviewed postcode while emitting a file that still claims it', async () => {
  const locations = regionalSample.locations.filter((l) => l.postcode !== '2250')
  await assert.rejects(
    buildRegionalRelease({ ...regionalSample, locations }),
    /Outside reviewed network/,
  )
})

it('rejects competing detail bytes for one revision', async () => {
  const conflict = { ...ausgrid[0], sha256: energex.sha256 }
  await assert.rejects(
    buildRegionalRelease({ ...regionalSample, reviews: [ausgrid[0], conflict] }),
    /Duplicate regional revision/,
  )
})

it('withdraws the final network file without losing a shared postcode choice', async () => {
  const { manifest, files } = await buildRegionalRelease({ ...regionalSample, reviews: [energex] })
  assert.deepEqual(Object.keys(files), ['Energex'])
  assert.equal(resolveRegion(manifest, '2250').status, 'choose-network')
  assert.equal(resolveRegion(manifest, '2250', 'Ausgrid').status, 'no-reviewed-plans')
})

it('requires complete observations for a mixed collection and preserves a failed neighbour’s earlier age', async () => {
  const old = ausgrid[0].keys['2000']
  const other = ausgrid[0].keys['2250']
  const fresh = ausgrid[1].keys['2000']
  const shared = ausgrid[1].keys['2250']
  const stale = { observedAt: '2026-12-19T00:00:00Z', failed: true }
  const recent = { observedAt: regionalSample.observedAt, failed: false }
  const inputs = { ...regionalSample, reviews: ausgrid }
  const partial = { [old]: stale, [other]: stale, [fresh]: recent }
  await assert.rejects(buildRegionalRelease({ ...inputs, observations: partial }), /Source count/)
  const observations = { ...partial, [shared]: recent }
  const { manifest, files } = await buildRegionalRelease({ ...inputs, observations })
  const compare = await openRegion(manifest, files['Ausgrid']!)
  const result = compare({
    at: '2026-12-29T00:00:00Z',
    home: { postcode: '2000', solar: false, battery: true },
  })
  assert.equal(result.freshness.stale, false)
  assert.equal(result.sources[old]?.ageMs, 864000000)
  assert.equal(result.sources[old]?.failed, true)
  assert.equal(result.sources[fresh]?.ageMs, 7200000)
  assert.equal(result.sources[fresh]?.stale, false)
})

it('rejects a future SA review colliding with the pilot before writing files', async (t) => {
  const root = createTempDirectory(t)
  const collision = structuredClone(synthetic)
  Object.assign(collision, { distributor: 'SA Power Networks' })
  await assert.rejects(
    writeRegionalRelease(root, {
      ...regionalSample,
      reviews: [collision],
      pilot: pilot(),
      sources: [],
      daily: [],
      termsSha256: 'a'.repeat(64),
    }),
    /Duplicate regional file/,
  )
  assert.deepEqual(readdirSync(root), [])
})

it('bounds a regional file before writing a manifest or any objects', async (t) => {
  const root = createTempDirectory(t)
  const oversized = { ...synthetic, name: 'é'.repeat(2 * 1024 * 1024) }
  await assert.rejects(
    writeRegionalRelease(root, { ...regionalSample, reviews: [oversized] }),
    /Static file too large/,
  )
  assert.deepEqual(readdirSync(root), [])
})
