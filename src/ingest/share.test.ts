import { it } from 'node:test'
import assert from 'node:assert/strict'
import { at, coast, dates, mixed, network, recurring } from '../../test/fixtures/national.ts'
import { createTempDirectory } from '../../test/helpers/temp-directory.ts'
import { openRegion } from '../national/compare.ts'
import { buildRegionalRelease } from '../national/build.ts'
import { shareTerms } from './share.ts'
import { stageEdition, openEdition, editionChanges } from './edition.ts'

const codes = ['2113', '2114', '2115']
const locations = codes.map((postcode) => ({ postcode, networks: [coast.distributor] }))
function example() {
  const p = mixed(codes.map((postcode) => recurring({ ...coast, postcode })))
  p.sites = codes.map((postcode) => ({ ...p.sites[0]!, postcode }))
  p.rows[2]!.requires = ['solar']
  return p
}
const build = (p: ReturnType<typeof example>) =>
  buildRegionalRelease({ ...dates, locations, networks: [network(p)] })
it('shares only identical terms and keeps each local price, key, and restriction', async () => {
  const p = example()
  const q = shareTerms(p)
  assert.deepEqual(q.shared, [{ postcodes: ['2114'], keys: [p.rows[0]!.key] }])
  assert.equal(q.rows.length, 2)
  for (const [i, postcode] of codes.entries()) {
    const { manifest, files } = await build(q)
    const run = await openRegion(manifest, files[p.distributor]!)
    const home = { postcode, solar: false, battery: false }
    const v = run({ home, at }).comparison.versions
    assert.deepEqual(Object.keys(v), [p.rows[i]!.key])
    assert.deepEqual(v[p.rows[i]!.key]!.facts, p.rows[i])
  }
  assert.throws(() => shareTerms(q), /Already/)
  p.rows[1]!.sha256 = '0'.repeat(64)
  assert.throws(() => shareTerms(p), /source key/)
})
it('rejects unknown, conflicting, withdrawn, or unrouted scopes', async () => {
  for (const code of ['2113', '2115', '2116']) {
    const p = shareTerms(example())
    p.shared![0]!.postcodes.push(code)
    await assert.rejects(build(p))
  }
  const p = shareTerms(example())
  p.shared![0]!.keys.push('0'.repeat(64))
  await assert.rejects(build(p), /Unknown shared/)
  p.shared![0]!.keys.pop()
  p.notices.push({ postcode: '2114', key: example().rows[1]!.key, reason: 'withdrawn' })
  await assert.rejects(build(p), /Removed shared/)
})
it('requires a removal notice for the second postcode alone', async (t) => {
  const dir = createTempDirectory(t)
  const p = shareTerms(example())
  async function stage(generatedAt: string) {
    const id = await stageEdition(dir, {
      generatedAt,
      attribution: ['Example'],
      locations,
      networks: [network(p)],
    })
    return openEdition(dir, id)
  }
  const before = await stage(dates.generatedAt)
  delete p.shared
  const after = await stage(dates.reviewAfter)
  assert.throws(() => editionChanges(before, after), /exact removal/)
  p.notices.push({ postcode: '2114', key: example().rows[1]!.key, reason: 'withdrawn' })
  assert.equal(editionChanges(before, await stage(dates.reviewAfter)).order.length, 1)
})
it('prepares just the requested local keys and moves to another postcode offline', async () => {
  const p = shareTerms(example())
  const { manifest, files } = await build(p)
  const raw = files[p.distributor]!
  const sync = await openRegion(manifest, raw)
  const worker = await openRegion(manifest, raw, true)
  for (const postcode of ['2114', '2115', '2113', '2114']) {
    const input = { at, home: { postcode, solar: false, battery: true } }
    await worker.prepare!(postcode)
    assert.deepEqual(worker(input), sync(input))
  }
})
