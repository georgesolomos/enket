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
  for (const [name, change] of [
    [
      'missing town confirmation',
      () => {
        const p = mixed()
        p.sites[0]!.confirmArea = 'Town only'
        return p
      },
    ],
    ['scope', () => mixed([{ ...recurring(), postcode: '2000' }])],
    ['missing unit', () => mixed([{ ...strategy(), checks: ['meter'] }])],
    ['standing class', () => mixed([{ ...timer(), basis: 'solar-sharer' }])],
    [
      'unknown zone',
      () =>
        mixed([{ ...timer(), basis: 'midday-power-saver', offerType: 'STANDING', clock: 'AEST' }]),
    ],
    ['source', () => mixed([{ ...recurring(), sha256: '0'.repeat(64) }])],
    ['duplicate', () => mixed([recurring(), recurring()])],
    ['chronology', () => mixed([{ ...strategy(), reviewedAt: '2026-12-29T00:00:00Z' }])],
    [
      'withdrawal',
      () => ({
        ...mixed(),
        notices: [{ postcode: '2113', reason: 'withdrawn' as const, key: timer().key }],
      }),
    ],
  ] as const)
    it(
      'rejects invalid ' + name + ' even with fresh digests',
      async () => await assert.rejects(build(change())),
    )
})
