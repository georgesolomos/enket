import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { it } from 'node:test'
import { createTempDirectory } from '../../test/helpers/temp-directory.ts'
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
