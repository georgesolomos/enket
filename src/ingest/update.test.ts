import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { generateKeyPairSync, sign } from 'node:crypto'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, it, type TestContext } from 'node:test'
import { before, after } from '../../examples/reset.ts'
import { createTempDirectory } from '../../test/helpers/temp-directory.ts'
import { createStaticCatalogue } from '../national/snapshot.ts'
import { canonical, hash, read } from './store.ts'
import { openEdition } from './edition.ts'
import { updateCommand, recheck } from './update.ts'

const first = '2ba4cac90f9ab522356ebef51555c5db06ad675dbf4acfa161127f849690f01c'
const second = 'c1d2650cfc09bc95fa80d6337e27fbc10c0020a9a68f09dcd06b17f5af0da8ec'

function setup(t: TestContext) {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse(before.generatedAt) })
  const workspace = createTempDirectory(t)
  const root = join(workspace, 'national')
  const site = join(root, 'site', 'v1')
  const auth = join(workspace, 'national-authority')
  const input = join(workspace, 'editions')
  const pair = generateKeyPairSync('ed25519')
  const evidence = Buffer.from('Test only')
  mkdirSync(input)
  mkdirSync(join(auth, 'evidence'), { recursive: true })
  writeFileSync(join(auth, 'owner.pem'), pair.publicKey.export({ type: 'spki', format: 'pem' }))
  writeFileSync(join(auth, 'evidence', hash(evidence)), evidence)
  const run = (...args: string[]) => updateCommand(workspace, args)
  async function build(name: string, data: typeof after) {
    writeFileSync(join(input, name + '.json'), JSON.stringify(data))
    const id = await run('build', name)
    assert.equal(typeof id, 'string')
    return id as string
  }
  const review = (...ids: string[]) =>
    writeFileSync(join(auth, 'reviewed.json'), JSON.stringify(ids))
  async function decide(snapshot: string, action = 'publish', from?: unknown) {
    const { manifest } = await openEdition(root, snapshot)
    const ids = [snapshot, ...manifest.files.map((f) => f.sha256)]
    const decision = {
      purpose: 'enket-static-1',
      action,
      from: from ?? (await run('verify')),
      snapshot,
      approvedAt: new Date().toISOString(),
      until: '2027-02-03T00:00:00Z',
      publicDistribution: true,
      rights: Object.fromEntries(ids.map((id) => [id, hash(evidence)])),
    }
    const bytes = Buffer.from(JSON.stringify(decision, null, 2) + '\n')
    writeFileSync(join(auth, 'decision.json'), bytes)
    writeFileSync(join(auth, 'decision.sig'), sign(null, bytes, pair.privateKey))
  }
  async function start() {
    assert.equal(await build('before', before), first)
    assert.equal(await build('after', after), second)
    review(first, second)
    await decide(first)
    const active = await run('publish', first)
    t.mock.timers.setTime(Date.parse(after.generatedAt))
    return active
  }
  return { root, site, input, auth, run, start, build, review, decide }
}

describe('National operator', () => {
  it('runs the CLI in isolation and keeps validation diagnostics out of public logs', (t) => {
    const cwd = createTempDirectory(t)
    const cli = (...args: string[]) =>
      spawnSync(process.execPath, [resolve('src/ingest/update.ts'), ...args], {
        cwd,
        encoding: 'utf8',
      })
    assert.equal(spawnSync(process.execPath, [resolve('examples/reset.ts')], { cwd }).status, 0)
    assert.equal(JSON.parse(cli('build', 'before').stdout), first)
    assert.equal(JSON.parse(cli('build', 'after').stdout), second)
    assert.equal(JSON.parse(cli('validate', second).stdout).firstOfferEnd, null)
    assert.equal(JSON.parse(cli('diff', second, first).stdout).from, first)
    for (const args of [
      ['build', '../private'],
      ['verify', ''],
      ['validate', second, first],
      ['unexpected', first],
      ['diff', 'private'],
    ]) {
      const result = cli(...args)
      assert.equal(result.status, 1)
      assert.equal(result.stdout, '')
      assert.doesNotMatch(result.stderr, /private\]|\.enket|Zod|Example network/)
    }
    const bad = { ...after, confidential: 'sensitive' }
    writeFileSync(join(cwd, '.enket/editions/bad.json'), JSON.stringify(bad))
    const failed = cli('build', 'bad')
    assert.equal(failed.status, 1)
    assert.doesNotMatch(failed.stderr, /confidential|sensitive/)
    assert.match(readFileSync(join(cwd, '.enket/national/diagnostic.json'), 'utf8'), /confidential/)
  })
  it('holds malformed and oversized builds without changing the active comparison or authority', async (t) => {
    const { run, start, input, site, auth, build } = setup(t)
    const active = await start()
    const pointer = join(site, 'latest.json')
    const authority = () =>
      ['reviewed.json', 'decision.json', 'decision.sig'].map((name) =>
        readFileSync(join(auth, name)),
      )
    const original = readFileSync(pointer)
    const approvals = authority()

    const bytes = Buffer.from(JSON.stringify(after))
    const offset = bytes.indexOf('Invented')
    assert.ok(offset > 0)
    bytes[offset] = 0xff
    writeFileSync(join(input, 'bad.json'), bytes)
    await assert.rejects(run('build', 'bad'), /encoded data/)
    const oversized = { ...after, attribution: Array<string>(5000).fill('電'.repeat(300)) }
    await assert.rejects(build('large', oversized), /Static file too large/)
    assert.deepEqual(readFileSync(pointer), original)
    assert.deepEqual(authority(), approvals)
    assert.deepEqual(await run('verify'), active)
  })

  it('accepts a private selection larger than the static limit when its outputs fit', async (t) => {
    const { run, input } = setup(t)
    const raw = JSON.stringify(after).padEnd(4 * 1024 * 1024 + 1)
    writeFileSync(join(input, 'padded.json'), raw)
    assert.equal(await run('build', 'padded'), second)
    assert.partialDeepStrictEqual(await run('validate', second), {
      snapshot: second,
      failed: false,
      firstOfferEnd: null,
    })
  })

  it('verifies only pointers the worker can read, with strictly decoded review pins', async (t) => {
    const { run, start, site, auth } = setup(t)
    const active = await start()
    const path = join(site, 'latest.json')
    const pointer = JSON.stringify(active).padEnd(4096)
    writeFileSync(path, pointer + ' ')
    await assert.rejects(run('verify'), /Static file too large/)
    writeFileSync(path, pointer)
    assert.deepEqual(await run('verify'), active)
    writeFileSync(join(auth, 'reviewed.json'), Buffer.from([0xff]))
    await assert.rejects(run('verify'), /encoded data/)
  })

  it('allows an older predecessor with fresh rollback approval and no withdrawals', async (t) => {
    const { run, build, review, decide } = setup(t)
    const initial = structuredClone(before)
    initial.reviewAfter = after.reviewAfter
    const network = initial.networks[0]!
    network.projection.rows[0]!.observedAt = '2026-12-28T00:00:00Z'
    network.termsSha256 = hash(canonical(network.projection))
    const prior = await build('prior', initial)
    const next = await build('next', { ...before, generatedAt: '2027-01-03T00:00:00Z' })
    review(prior, next)
    await decide(prior)
    await run('publish', prior)
    t.mock.timers.setTime(Date.parse('2027-01-03T00:00:00Z'))
    await decide(next)
    const active = await run('publish', next)

    t.mock.timers.setTime(Date.parse('2027-01-04T00:00:00Z'))
    await decide(prior, 'rollback')
    const restored = await run('rollback', prior)
    assert.partialDeepStrictEqual(restored, { snapshot: prior, previous: next, sequence: 3 })
    assert.notDeepEqual(active, restored)
    assert.deepEqual(await run('verify'), restored)
  })

  it('compares with the active pointer, checks independent pins and requires a fresh signed rollback', async (t) => {
    const { run, start, site, root, review, decide, build } = setup(t)
    const active = await start()
    const diff = await run('diff', second)
    assert.ok(diff && typeof diff === 'object' && 'report' in diff)
    const report = JSON.parse(read(join(root, 'reports'), diff.report).toString())
    assert.equal(report.from, first)
    assert.equal(report.snapshot, second)
    assert.equal(report.notices.length, 2)
    await decide(second)
    review(first)
    await assert.rejects(run('publish', second), /Unreviewed national/)
    review(first, second)
    const reset = await run('publish', second)
    assert.deepEqual(readdirSync(site).sort(), ['latest.json', 'objects'])
    await assert.rejects(run('rollback', first), /Wrong release/)
    await decide(first, 'rollback', active)
    await assert.rejects(run('rollback', first), /changed since approval/)
    await decide(first, 'rollback')
    await assert.rejects(run('rollback', first), /Lost removal/)
    assert.deepEqual(await run('verify'), reset)
    const generatedAt = '2027-01-04T01:00:00Z'
    t.mock.timers.setTime(Date.parse(generatedAt))
    const third = await build('revision', {
      ...after,
      generatedAt,
      reviewAfter: '2027-01-10T00:00:00Z',
    })
    review(first, second, third)
    await decide(third)
    await run('publish', third)
    await decide(second, 'rollback')
    writeFileSync(join(site, 'objects', third), 'interrupted')
    await assert.rejects(run('verify'), /Corrupt/)
    await run('rollback', second)
    assert.deepEqual(await run('verify'), {
      schema: 'static-1',
      sequence: 4,
      previous: third,
      snapshot: second,
    })
  })
  it('keeps the original observation through a failed pass and refuses an incomplete reset even when signed', async (t) => {
    const { run, start, build, decide, review, root } = setup(t)
    const active = await start()
    const failed = structuredClone(before)
    failed.generatedAt = after.generatedAt
    failed.reviewAfter = after.reviewAfter
    const network = failed.networks[0]!
    network.projection.rows[0]!.failed = true
    network.termsSha256 = hash(canonical(network.projection))
    const partial = structuredClone(after)
    partial.networks[0]!.projection.notices.splice(1)
    partial.networks[0]!.termsSha256 = hash(canonical(partial.networks[0]!.projection))
    const loss = await build('loss', partial)
    const retry = await build('retry', failed)
    review(first, loss, retry)
    await decide(loss)
    await assert.rejects(run('publish', loss), /Missing exact/)
    assert.deepEqual(recheck(await openEdition(root, retry)), {
      failed: true,
      firstOfferEnd: null,
    })
    await decide(retry)
    await assert.rejects(run('publish', retry), /collection/)
    assert.deepEqual(await run('verify'), active)
  })
  for (const field of ['expiresAt', 'effectiveTo', 'observedAt'] as const)
    it('keeps other offers available past ' + field, async (t) => {
      const { build, review, decide, run, site: workspaceSite } = setup(t)
      const data = structuredClone(before)
      data.reviewAfter = after.reviewAfter
      const network = data.networks[0]!
      const row = network.projection.rows[0]!
      if (field === 'observedAt') row.observedAt = '2026-12-28T00:00:00Z'
      else row[field] = after.generatedAt
      network.termsSha256 = hash(canonical(network.projection))
      const target = await build('earlier', data)
      review(target)
      await decide(target)
      t.mock.timers.setTime(Date.parse(after.generatedAt))
      await run('publish', target)
      assert.partialDeepStrictEqual(await run('verify'), { snapshot: target })
      const catalogue = createStaticCatalogue(async (path) =>
        readFileSync(join(workspaceSite, '..', path), 'utf8'),
      )
      await catalogue.refresh('6100')
      const rows = catalogue.compare({
        at: after.generatedAt,
        home: { postcode: '6100', solar: false, battery: true },
      }).result!.comparison.versions
      assert.equal(!!rows[row.key], field !== 'effectiveTo')
      assert.ok(rows[network.projection.rows[1]!.key]?.day)
    })
  it('keeps a loaded comparison through a monthly refresh and the former review expiry', async (t) => {
    const { run, start, site, decide, build } = setup(t)
    const active = await start()
    const session = createStaticCatalogue(async (path) =>
      readFileSync(join(site, '..', path), 'utf8'),
    )
    await session.refresh('6100')
    const at = '2027-01-29T00:00:00Z'
    t.mock.timers.setTime(Date.parse(at))
    assert.equal(await build('after', after), second)
    await decide(second)
    const updated = await run('publish', second)
    assert.notDeepEqual(updated, active)
    assert.deepEqual(await run('verify'), updated)
    const home = { postcode: '6100', solar: false, battery: true }
    const key = before.networks[0]!.projection.rows[1]!.key
    const saved = session.compare({ at, home, current: key })
    assert.equal(saved.result?.sources[key]?.ageMs, 31 * 86400000)
    assert.equal(saved.result?.sources[key]?.stale, false)
    assert.equal(saved.result?.comparison.versions[key]?.day?.moveAppliances.purchasesAUD, '4')
    const expired = session.compare({ at: '2027-02-01T00:00:00Z', home, current: key })
    assert.equal(expired.result?.comparison.versions[key]?.day?.moveAppliances.purchasesAUD, '4')
    await session.refresh('6100')
    assert.equal(session.compare({ at, home }).snapshot, second)
  })
})

it('publishes an approved listing without ranking it or extending its end', async (t) => {
  const { run, build, review, decide, site } = setup(t)
  const offer = {
    endpoint: 'test',
    planId: 'NEW',
    name: 'New',
    offerType: 'MARKET' as const,
    sha256: hash('new'),
    observedAt: before.generatedAt,
    lastUpdated: before.generatedAt,
    effectiveFrom: before.generatedAt,
    effectiveTo: '2027-01-01T00:00:00Z',
    controlledLoad: false,
  }
  const projection = {
    ...before.networks[0]!.projection,
    listings: [{ postcodes: ['6100'], offers: [offer] }],
  }
  const data = { ...before, networks: [{ projection, termsSha256: hash(canonical(projection)) }] }
  const id = await build('listings', data)
  assert.equal(
    ((await run('validate', id)) as { firstOfferEnd: string }).firstOfferEnd,
    '2027-01-01T00:00:00.000Z',
  )
  await decide(id)
  review(first)
  await assert.rejects(run('publish', id), /Unreviewed national/)
  assert.equal(await run('verify'), null)
  review(id)
  await run('publish', id)

  const catalogue = createStaticCatalogue(async (path) =>
    readFileSync(join(site, '..', path), 'utf8'),
  )
  await catalogue.refresh('6100')
  for (const solar of [true, false]) {
    for (const battery of [true, false]) {
      const home = { postcode: '6100', solar, battery }
      const visit = (at: string) => catalogue.compare({ at, home }).result!.comparison
      const active = visit(before.generatedAt)
      assert.deepEqual(active.listings, [offer])
      assert.deepEqual(
        Object.keys(active.versions),
        projection.rows.map((r) => r.key),
      )
      assert.equal(active.comparison.dailyOrder.shifted[0], projection.rows[1]!.key)
      assert.equal(active.comparison.annualPick, null)
      assert.deepEqual(visit(offer.effectiveTo).listings, [])
    }
  }
})

it('keeps the approved tariff warning through an update and signed rollback', async (t) => {
  const { run, build, review, decide, site } = setup(t)
  const input = structuredClone(before)
  const network = input.networks[0]!
  const gaps = ['Check prepayment']
  network.projection.sites[0]!.gaps = gaps
  network.termsSha256 = hash(canonical(network.projection))
  const prior = await build('notes', input)
  const next = await build('next', { ...before, generatedAt: after.generatedAt })
  review(prior, next)
  await decide(prior)
  await run('publish', prior)
  const catalogue = createStaticCatalogue(async (path) =>
    readFileSync(join(site, '..', path), 'utf8'),
  )
  const home = { postcode: '6100', solar: true, battery: true }
  const compare = () => catalogue.compare({ home, at: after.generatedAt }).result!.comparison
  await catalogue.refresh(home.postcode)
  const original = compare()
  assert.deepEqual(original.gaps, gaps)

  t.mock.timers.setTime(Date.parse(after.generatedAt))
  await decide(next)
  await run('publish', next)
  assert.deepEqual(compare().gaps, gaps)
  await catalogue.refresh(home.postcode)
  assert.equal(compare().gaps, undefined)
  await decide(prior, 'rollback')
  await run('rollback', prior)
  await catalogue.refresh(home.postcode)
  assert.deepEqual(compare(), original)
})
