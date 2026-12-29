import assert from 'node:assert/strict'
import { generateKeyPairSync, sign } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { it, type TestContext } from 'node:test'
import { createStaticCatalogue } from '../home/snapshot.ts'
import { publicationCommand } from './publish.ts'
import { createTempDirectory } from '../../test/helpers/temp-directory.ts'
import { synthetic } from '../../test/fixtures/regions.ts'
import { stageCandidate, ausgridOnly, reviewedSnapshots } from './candidate.ts'
import { nationalSample } from './national-sample.ts'
import { buildRegionalRelease } from './regional-release.ts'
import { regionalSample } from './regional-reviews.ts'
import { hash, read } from './store.ts'
import { publish, verifyPublished } from './publication.ts'

const { ausgrid, national } = reviewedSnapshots
const approvedAt = '2026-12-29T04:00:00Z'
const until = '2026-12-30T00:00:00Z'
const evidence = 'private test evidence'
const keyPair = () => generateKeyPairSync('ed25519')

async function rehearsal(t: TestContext) {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse(approvedAt) })
  const workspace = createTempDirectory(t)
  const root = join(workspace, 'publication')
  const authority = join(workspace, 'release-authority')
  const run = (...args: string[]) => publicationCommand(workspace, args)
  const site = join(root, 'site', 'v1')
  const release = await buildRegionalRelease(nationalSample)
  await stageCandidate(root, ausgridOnly(release))
  await stageCandidate(root, release)
  const keys = keyPair()
  mkdirSync(join(authority, 'evidence'), { recursive: true })
  const citation = join(authority, 'evidence', hash(evidence))
  writeFileSync(citation, evidence)
  writeFileSync(
    join(authority, 'owner.pem'),
    keys.publicKey.export({ type: 'spki', format: 'pem' }),
  )
  function decide(snapshot: string, overrides: Record<string, unknown> = {}, signer = keys) {
    const { manifest } = JSON.parse(read(root, snapshot).toString())
    const outputs = [snapshot, ...manifest.files.map((f: { sha256: string }) => f.sha256)]
    const rights = Object.fromEntries(outputs.map((id) => [id, hash(evidence)]))
    const decision = {
      purpose: 'enket-static-1',
      action: 'publish',
      from: null,
      snapshot,
      approvedAt,
      until,
      publicDistribution: true,
      rights,
      ...overrides,
    }
    const bytes = Buffer.from(JSON.stringify(decision, null, 2) + '\n')
    writeFileSync(join(authority, 'decision.json'), bytes)
    writeFileSync(join(authority, 'decision.sig'), sign(null, bytes, signer.privateKey))
  }
  const activate = (id: string) => publish(root, authority, 'publish', id)
  const rollback = (id: string) => publish(root, authority, 'rollback', id)
  return { root, authority, site, decide, activate, rollback, citation, release, run }
}

it('requires an independently trusted signature for the exact reviewed bytes and action', async (t) => {
  const { root, site, decide, activate, rollback, authority, run } = await rehearsal(t)
  await assert.rejects(activate(ausgrid), /ENOENT/)
  decide(ausgrid, {}, keyPair())
  await assert.rejects(activate(ausgrid), /Invalid release signature/)
  decide(ausgrid)
  await assert.rejects(activate(national), /Wrong release decision/)
  await assert.rejects(rollback(ausgrid), /Wrong release decision/)
  writeFileSync(join(authority, 'decision.json'), '{}')
  await assert.rejects(activate(ausgrid), /Invalid release signature/)
  const example = await stageCandidate(
    root,
    await buildRegionalRelease({ ...regionalSample, reviews: [synthetic] }),
  )
  await assert.rejects(run('validate', example), /Unreviewed projection/)
  decide(example)
  await assert.rejects(activate(example), /Unreviewed projection/)
  assert.equal(existsSync(site), false)
})

it('holds the entire release for missing or damaged private rights evidence', async (t) => {
  const { site, decide, activate, citation } = await rehearsal(t)
  decide(ausgrid, { rights: { [ausgrid]: hash(evidence) } })
  await assert.rejects(activate(ausgrid), /Incomplete rights review/)
  decide(ausgrid, { rights: { [ausgrid]: hash(evidence), [national]: hash(evidence) } })
  await assert.rejects(activate(ausgrid), /Uncleared output/)
  decide(ausgrid)
  writeFileSync(citation, 'different evidence')
  await assert.rejects(activate(ausgrid), /Rights evidence mismatch/)
  assert.equal(existsSync(site), false)
})

it('rejects premature, expired and stale activations at their own boundaries', async (t) => {
  const { site, decide, activate } = await rehearsal(t)
  decide(ausgrid)
  t.mock.timers.setTime(Date.parse(approvedAt) - 1)
  await assert.rejects(activate(ausgrid), /outside review period/)
  t.mock.timers.setTime(Date.parse(until))
  await assert.rejects(activate(ausgrid), /outside review period/)
  decide(ausgrid, { until: '2027-01-06T00:00:00Z' })
  t.mock.timers.setTime(Date.parse('2027-01-05T00:00:00Z'))
  await assert.rejects(activate(ausgrid), /outside review period/)
  assert.equal(existsSync(site), false)
})

it('copies only approved objects and rolls back the complete set without replaying old approval', async (t) => {
  const { root, site, decide, activate, rollback, release } = await rehearsal(t)
  writeFileSync(join(root, 'journal.json'), evidence)
  assert.equal(await verifyPublished(root), null)
  decide(ausgrid)
  const first = await activate(ausgrid)
  assert.deepEqual(first, { schema: 'static-1', sequence: 1, snapshot: ausgrid, previous: null })
  assert.deepEqual(readdirSync(site).sort(), ['latest.json', 'objects'])
  const file = release.files['Ausgrid']!
  assert.deepEqual(readdirSync(join(site, 'objects')).sort(), [ausgrid, hash(file)].sort())
  assert.equal(read(site, hash(file)).toString(), file)
  assert.doesNotMatch(
    read(site, ausgrid).toString(),
    /evidence|decision|signature|approval|journal/i,
  )
  await assert.rejects(activate(ausgrid), /changed since approval/)
  decide(national, { from: first })
  const second = await activate(national)
  assert.equal(second.sequence, 2)
  assert.equal(second.previous, ausgrid)
  decide(national, { action: 'rollback', from: second })
  await assert.rejects(rollback(national), /Not the previous release/)
  decide(ausgrid, { action: 'rollback', from: second })
  const restored = await rollback(ausgrid)
  assert.deepEqual(restored, { ...first, sequence: 3, previous: national })
  assert.deepEqual(await verifyPublished(root), restored)
  decide(national, { from: first })
  await assert.rejects(activate(national), /changed since approval/)
})

it('retains the last usable pair after failure part way through copying an update', async (t) => {
  const { root, site, decide, activate, release } = await rehearsal(t)
  decide(ausgrid)
  const first = await activate(ausgrid)
  const last = release.manifest.files.at(-1)!
  const pointer = () => readFileSync(join(site, 'latest.json'))
  const before = pointer()
  writeFileSync(join(site, 'objects', last.sha256), 'damaged')
  decide(national, { from: first })
  await assert.rejects(activate(national), /Corrupt object/)
  assert.deepEqual(pointer(), before)
  assert.deepEqual(await verifyPublished(root), first)
  assert.ok(existsSync(join(site, 'objects', hash(release.files['Energex']!))))
})

it('refuses rollback to a damaged retained object even with a healthy private copy', async (t) => {
  const { root, site, decide, activate, rollback } = await rehearsal(t)
  decide(national)
  const first = await activate(national)
  decide(ausgrid, { from: first })
  const from = await activate(ausgrid)
  writeFileSync(join(site, 'objects', national), 'damaged')
  decide(national, { action: 'rollback', from })
  await assert.rejects(rollback(national), /Corrupt object/)
  assert.deepEqual(await verifyPublished(root), from)
})

it('uses the operator commands for a reviewed withdrawal and an explicitly authorised rollback', async (t) => {
  const { run, decide, site } = await rehearsal(t)
  const session = createStaticCatalogue(async (path) =>
    readFileSync(join(site, '..', path), 'utf8'),
  )
  const key = '3f3f8f9fc98225f9e5e30308e69989b699c1ece410c997ef189010964720dea8'
  const compare = async () => {
    await session.refresh('2250', 'Ausgrid')
    const { result } = session.compare(
      {
        at: approvedAt,
        home: { postcode: '2250', solar: false, battery: true },
        current: key,
        starredKeys: [key],
      },
      'Ausgrid',
    )
    assert.ok(result)
    return result.comparison
  }
  assert.equal(await run('build', 'ausgrid'), ausgrid)
  const limited = reviewedSnapshots.limited
  assert.equal(await run('build', 'limited'), limited)
  assert.ok(await run('validate', limited))
  decide(ausgrid)
  const first = await run('publish', ausgrid)
  const before = await compare()
  assert.ok(before.versions[key])
  decide(limited, { from: first })
  const second = await run('publish', limited)
  assert.deepEqual(await run('verify'), second)
  const held = await compare()
  assert.equal(held.versions[key], undefined)
  assert.deepEqual(held.reference, { key, status: 'held', reasons: ['missing-revision'] })
  assert.deepEqual(held.filters.retained, [
    { key, kept: false, starred: true, status: 'unavailable' },
  ])
  decide(ausgrid, { from: second })
  await assert.rejects(run('publish', ausgrid), /Require explicit rollback/)
  decide(ausgrid, { action: 'rollback', from: second })
  assert.deepEqual(await run('rollback', ausgrid), {
    schema: 'static-1',
    sequence: 3,
    snapshot: ausgrid,
    previous: limited,
  })
  assert.deepEqual(await compare(), before)
})

it('keeps the national comparison at the next monthly review without renewing stale evidence', async (t) => {
  const { run, decide, site } = await rehearsal(t)
  decide(ausgrid)
  const first = await run('publish', ausgrid)
  decide(national, { from: first })
  const active = await run('publish', national)
  const nextMonth = '2027-01-29T04:00:00Z'
  t.mock.timers.setTime(Date.parse(nextMonth))

  // Neither a fresh signature nor a repeatable build can update the evidence.
  assert.equal(await run('build', 'national'), national)
  const narrower = reviewedSnapshots.limited
  assert.equal(await run('build', 'limited'), narrower)
  await run('validate', narrower)
  const authority = { from: active, approvedAt: nextMonth, until: '2027-01-30T04:00:00Z' }
  decide(narrower, authority)
  await assert.rejects(run('publish', narrower), /outside review period/)
  decide(ausgrid, { ...authority, action: 'rollback' })
  await assert.rejects(run('rollback', ausgrid), /outside review period/)
  assert.deepEqual(await run('verify'), active)

  const session = createStaticCatalogue(async (path) =>
    readFileSync(join(site, '..', path), 'utf8'),
  )
  const home = { postcode: '6000', solar: true, battery: true }
  await session.refresh(home.postcode)
  const retained = session.compare({ at: nextMonth, home })
  assert.equal(retained.snapshot, national)
  assert.equal(retained.freshness.stale, true)
  assert.equal(retained.freshness.reviewAfter, '2027-01-05T00:00:00Z')
  const comparison = retained.result?.comparison
  assert.equal(comparison?.coverage, 'strategy')
  const saver = Object.values(comparison.versions).find(
    (row) => row.facts.planId === 'midday-2026-07',
  )
  assert.ok(saver?.day?.gridRefill)
  const source = retained.result?.sources[saver.facts.key]
  assert.equal(source?.stale, true)
  assert.equal(source?.observedAt, '2026-12-29T03:20:31Z')

  const expired = session.compare({ at: '2027-02-01T00:00:00Z', home, current: saver.facts.key })
  const later = expired.result?.comparison
  assert.equal(later?.coverage, 'strategy')
  assert.equal(later.versions[saver.facts.key]?.day, null)
  assert.equal(later.reference?.status, 'held')
})
