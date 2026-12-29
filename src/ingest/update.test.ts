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

const first = '24eddffd4995bf21c94dfabfbdcfc6a27f45db9028391e4625176996bf4a7856'
const second = '247a322f4d7e05bb4132a02ca182e75dfc52e3348122b4fc0f0f7ff20584a6a1'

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
  return { root, site, run, start, build, review, decide }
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
    assert.equal(JSON.parse(cli('validate', second).stdout).deadline, '2027-01-11T00:00:00.000Z')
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
    await run('publish', second)
    assert.deepEqual(readdirSync(site).sort(), ['latest.json', 'objects'])
    await assert.rejects(run('rollback', first), /Wrong release/)
    await decide(first, 'rollback', active)
    await assert.rejects(run('rollback', first), /changed since approval/)
    await decide(first, 'rollback')
    await assert.rejects(run('rollback', first), /Lost removal/)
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
      deadline: '2027-01-05T00:00:00.000Z',
    })
    await decide(retry)
    await assert.rejects(run('publish', retry), /collection/)
    assert.deepEqual(await run('verify'), active)
  })
  for (const field of ['expiresAt', 'effectiveTo', 'observedAt'] as const)
    it('holds activation exactly at the earlier ' + field + ' deadline', async (t) => {
      const { build, review, decide, run } = setup(t)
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
      await assert.rejects(run('publish', target), /deadlines/)
      assert.equal(await run('verify'), null)
    })
  it('preserves the last comparison at monthly fallback and holds the day at review expiry', async (t) => {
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
    await assert.rejects(run('publish', second), /outside review period/)
    assert.deepEqual(await run('verify'), active)
    const home = { postcode: '6100', solar: false, battery: true }
    const key = before.networks[0]!.projection.rows[1]!.key
    const saved = session.compare({ at, home, current: key })
    assert.equal(saved.result?.sources[key]?.ageMs, 31 * 86400000)
    assert.equal(saved.result?.sources[key]?.stale, true)
    assert.equal(saved.result?.comparison.versions[key]?.day?.moveAppliances.purchasesAUD, '4')
    const expired = session.compare({ at: '2027-02-01T00:00:00Z', home, current: key })
    assert.equal(expired.result?.comparison.versions[key]?.day, null)
  })
})
