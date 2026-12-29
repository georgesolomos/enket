import { ZodError } from 'zod'
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { canonical, hash } from '../ingest/store.ts'
import {
  coast,
  dates,
  mixed,
  network,
  recurring,
  strategy,
  timer,
} from '../../test/fixtures/national.ts'
import { buildRegionalRelease } from './build.ts'
import { resolveRegion, verifiedRegion, type Projection } from './regions.ts'
const locations = [{ postcode: coast.postcode, networks: [coast.distributor, 'Neighbour'] }]
const build = (p: Projection) =>
  buildRegionalRelease({ ...dates, locations, networks: [network(p)] })
describe('Independent review and transport', () => {
  it('keeps three decisions in one network alongside a neighbour without terms', async () => {
    const { manifest, files } = await build(mixed())
    assert.equal(resolveRegion(manifest, '2113').status, 'choose-network')
    assert.equal(resolveRegion(manifest, '2113', 'Neighbour').status, 'no-reviewed-plans')
    assert.equal(resolveRegion(manifest, '2113', coast.distributor).status, 'available')
    const raw = files[coast.distributor]!
    const data = JSON.parse(raw)
    data.projection.rows[0].supplyAUD = '0'
    const edited = canonical(data)
    manifest.files[0]!.sha256 = hash(edited)
    await assert.rejects(verifiedRegion(manifest, edited), /Unreviewed/)
  })
  for (const [name, corrupt, error] of [
    ['malformed JSON', (raw: string) => raw.slice(1), SyntaxError],
    ['noncanonical JSON', (raw: string) => raw + '\n', /Incompatible network file/],
    [
      'unexpected key',
      (raw: string) => raw.replace('{', '{"__proto__":{},'),
      { name: 'ZodError', message: /__proto__/ },
    ],
  ] as const) {
    it('rejects ' + name + ' with a matching file digest', async () => {
      const { manifest, files } = await build(mixed())
      const body = corrupt(files[coast.distributor]!)
      manifest.files[0]!.sha256 = hash(body)
      await assert.rejects(verifiedRegion(manifest, body), error)
    })
  }
  function invalidRow(error: unknown) {
    assert.ok(error instanceof ZodError)
    assert.equal(error.issues[0]?.code, 'custom')
    assert.deepEqual(error.issues[0]?.path, ['projection', 'rows', 0])
    return true
  }
  for (const [name, error, change] of [
    [
      'missing town confirmation',
      /Area confirmation mismatch/,
      () => {
        const p = mixed()
        p.sites[0]!.confirmArea = 'Town only'
        return p
      },
    ],
    ['scope', /Outside review/, () => mixed([{ ...recurring(), postcode: '2000' }])],
    ['missing unit', invalidRow, () => mixed([{ ...strategy(), checks: ['meter'] }])],
    ['standing class', invalidRow, () => mixed([{ ...timer(), basis: 'solar-sharer' }])],
    [
      'unknown zone',
      /Outside Victorian review/,
      () =>
        mixed([{ ...timer(), basis: 'midday-power-saver', offerType: 'STANDING', clock: 'AEST' }]),
    ],
    ['source', /Invalid revision/, () => mixed([{ ...recurring(), sha256: '0'.repeat(64) }])],
    ['duplicate', /Invalid notice or duplicate key/, () => mixed([recurring(), recurring()])],
    [
      'chronology',
      /Outside review/,
      () => mixed([{ ...strategy(), reviewedAt: '2026-12-29T00:00:00Z' }]),
    ],
    [
      'withdrawal',
      /Invalid notice or duplicate key/,
      () => ({
        ...mixed(),
        notices: [{ postcode: '2113', reason: 'withdrawn' as const, key: timer().key }],
      }),
    ],
  ] as const)
    it(
      'rejects ' + name + ' even with fresh digests',
      async () => await assert.rejects(build(change()), error),
    )
})
