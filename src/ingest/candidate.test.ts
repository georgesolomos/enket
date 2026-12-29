import assert from 'node:assert/strict'
import { readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { it } from 'node:test'
import { createTempDirectory } from '../../test/helpers/temp-directory.ts'
import { renewal, continuing } from '../../test/fixtures/regions.ts'
import { resolveRegion } from '../home/regions.ts'
import { stageCandidate, validateCandidate, ausgridOnly, reviewedSnapshots } from './candidate.ts'
import { nationalSample } from './national-sample.ts'
import { buildRegionalRelease } from './regional-release.ts'
import { regionalSample } from './regional-reviews.ts'
import { hash } from './store.ts'

it('stages exactly one reviewed network without suppressing a shared postcode choice', async (t) => {
  const root = createTempDirectory(t)
  const release = ausgridOnly(await buildRegionalRelease(nationalSample))
  release.files['unlisted'] = 'private notes'
  const id = await stageCandidate(root, release)
  assert.equal(id, reviewedSnapshots.ausgrid)
  const { manifest, attribution } = await validateCandidate(root, id)
  assert.deepEqual(
    readdirSync(join(root, 'objects')).sort(),
    [id, manifest.files[0]!.sha256].sort(),
  )
  assert.deepEqual(resolveRegion(manifest, '2250'), {
    status: 'choose-network',
    networks: ['Ausgrid', 'Endeavour'],
  })
  assert.equal(resolveRegion(manifest, '2250', 'Endeavour').status, 'no-reviewed-plans')
  assert.equal(resolveRegion(manifest, '6725').status, 'unsupported')
  assert.match(attribution.join(' '), /Energy Made Easy/)
})

it('rechecks every file, including an unselected town, after a repeatable national build', async (t) => {
  const root = createTempDirectory(t)
  const release = await buildRegionalRelease(nationalSample)
  const id = await stageCandidate(root, release)
  assert.equal(id, reviewedSnapshots.national)
  assert.equal(await stageCandidate(root, release), id)
  const { manifest } = await validateCandidate(root, id)
  assert.equal(manifest.files.length, 15)
  assert.deepEqual(resolveRegion(manifest, '6725'), {
    status: 'choose-network',
    networks: ['Horizon Power'],
    confirmArea: 'Broome town supply',
  })
  const town = manifest.files.find((f) => f.distributor === 'Horizon Power')!
  writeFileSync(join(root, 'objects', town.sha256), '{}')
  await assert.rejects(validateCandidate(root, id), /Corrupt object/)
})

it('cannot transfer the review to a rehashed projection with prose in a display name', async (t) => {
  const root = createTempDirectory(t)
  const release = ausgridOnly(await buildRegionalRelease(nationalSample))
  const raw = release.files['Ausgrid']!.replace('CovaU Solar Sharer', 'Private journal text')
  release.files['Ausgrid'] = raw
  await assert.rejects(stageCandidate(root, release), /Wrong regional bytes/)
  release.manifest.files[0]!.sha256 = hash(raw)
  const changed = await stageCandidate(root, release)
  assert.ok(!Object.values(reviewedSnapshots).includes(changed))
})

it('rejects the fictional 30 kWh successor even though the worker understands it', async (t) => {
  const release = await buildRegionalRelease({
    ...regionalSample,
    reviews: [continuing],
    successors: [renewal],
    generatedAt: '2027-07-02T00:00:00Z',
    reviewAfter: '2027-07-10T00:00:00Z',
  })
  await assert.rejects(
    stageCandidate(createTempDirectory(t), release),
    /Not a publication projection/,
  )
})
