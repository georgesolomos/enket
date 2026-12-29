import assert from 'node:assert/strict'
import { readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { it } from 'node:test'
import { createTempDirectory } from '../../test/helpers/temp-directory.ts'
import { input } from '../../test/fixtures/catalogue.ts'
import { versions, createCorrection } from '../../test/fixtures/pilot.ts'
import { aglRewards } from '../../test/fixtures/offers/agl-rewards.ts'
import { at } from '../../test/fixtures/home.ts'
import { buildCatalogue } from './catalogue.ts'
import { renewal, continuing } from '../../test/fixtures/regions.ts'
import { resolveRegion } from '../home/regions.ts'
import { stageCandidate, validateCandidate, ausgridOnly, reviewedSnapshots } from './candidate.ts'
import { nationalSample } from './national-sample.ts'
import { buildRegionalRelease } from './regional-release.ts'
import { regionalSample } from './regional-reviews.ts'
import { objectLimit } from '../static.ts'
import { put, read, canonical, hash } from './store.ts'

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

it('reopens bounded canonical UTF-8 for the snapshot and each network', async (t) => {
  const root = createTempDirectory(t)
  const release = ausgridOnly(await buildRegionalRelease(nationalSample))
  const id = await stageCandidate(root, release)
  const raw = read(root, id)
  const content = JSON.parse(raw.toString())
  const invalid = Buffer.from(raw)
  invalid[invalid.indexOf('Based on')] = 255
  await assert.rejects(validateCandidate(root, put(root, invalid)), /utf-8/i)
  await assert.rejects(
    validateCandidate(root, put(root, Buffer.concat([raw, Buffer.from(' ')]))),
    /Noncanonical/,
  )
  const huge = Buffer.alloc(objectLimit + 1)
  await assert.rejects(validateCandidate(root, put(root, huge)), /too large/)
  for (const [bytes, reason] of [
    [invalid, /utf-8/i],
    [huge, /too large/],
  ] as const) {
    content.manifest.files[0].sha256 = put(root, bytes)
    await assert.rejects(
      validateCandidate(root, put(root, Buffer.from(canonical(content)))),
      reason,
    )
  }
  const text = 'é'.repeat(objectLimit / 2) + '!'
  release.files['Ausgrid'] = text
  release.manifest.files[0]!.sha256 = hash(text)
  await assert.rejects(stageCandidate(root, release), /too large/)
})

it('keeps private review and quote exercises out of publication', async (t) => {
  const selected = input(versions()[0])
  for (const quote of [null, aglRewards()]) {
    const pilot = buildCatalogue(at, [selected], quote ? [] : [createCorrection()], quote)
    const creditReviews = quote
      ? []
      : [
          {
            key: pilot.versions[0]!.key,
            from: '2026-12-01T00:00:00Z',
            until: '2027-01-01T00:00:00Z',
            fallback: { basis: 'listed' as const, audPerKWh: '0.01', applies: null },
          },
        ]
    const terms = creditReviews.length
      ? [pilot.catalogueId, [], creditReviews]
      : [pilot.catalogueId, []]
    const release = await buildRegionalRelease({
      ...regionalSample,
      reviews: [],
      pilot,
      daily: [],
      sources: [selected.capture.sha256],
      creditReviews,
      termsSha256: hash(canonical(terms)),
    })
    await assert.rejects(
      stageCandidate(createTempDirectory(t), release),
      /Not a publication projection/,
    )
  }
})

it('accepts exactly four MiB of snapshot bytes and rejects one more', async (t) => {
  const root = createTempDirectory(t)
  const release = ausgridOnly(await buildRegionalRelease(nationalSample))
  const location = release.manifest.locations[0]!
  location.confirmArea = 'A'
  const small = await stageCandidate(root, release)
  location.confirmArea += 'A'.repeat(objectLimit - read(root, small).length)
  const exact = await stageCandidate(root, release)
  assert.equal(read(root, exact).length, objectLimit)
  location.confirmArea += 'B'
  await assert.rejects(stageCandidate(root, release), /Static file too large/)
})
