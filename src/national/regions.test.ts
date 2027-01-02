import { ZodError } from 'zod'
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { canonical, hash } from '../ingest/store.ts'
import {
  coast,
  identity,
  seasonalTimer,
  dates,
  mixed,
  network,
  recurring,
  strategy,
  timer,
} from '../../test/fixtures/national.ts'
import { buildRegionalRelease } from './build.ts'
import { resolveRegion, verifiedRegion, type Projection, type Site } from './regions.ts'
import type { Dated } from './terms.ts'
const locations = [{ postcode: coast.postcode, networks: [coast.distributor, 'Neighbour'] }]
const build = (p: Projection) =>
  buildRegionalRelease({ ...dates, locations, networks: [network(p)] })
it('rejects a neighbouring household example even when its clock matches', async () => {
  const p = mixed()
  const site = p.sites[0]!
  site.solarCity = 'Sydney'
  site.usageRegion = 'NSW'
  await build(p)
  site.usageRegion = 'ACT'
  await assert.rejects(build(p), /Household region mismatch/)
  delete site.solarCity
  await assert.rejects(build(p), /Household region mismatch/)
})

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

describe('Standing review scope', () => {
  function release(r: Dated, zone: Site['zone']) {
    const { distributor, postcode } = r
    const sites = [{ postcode, zone, solarYield: null }]
    return buildRegionalRelease({
      ...dates,
      locations: [{ postcode, networks: [distributor] }],
      networks: [network({ distributor, rows: [r], sites, notices: [] })],
    })
  }
  const solar: Dated = {
    ...timer({ postcode: '2113', distributor: 'Ausgrid' }),
    basis: 'solar-sharer',
    offerType: 'STANDING',
  }
  it('requires the site and network of the reviewed seasonal schedule', async () => {
    const r = seasonalTimer()
    await release(r, 'Australia/Melbourne')
    await assert.rejects(release(r, 'Australia/Sydney'), /Outside Victorian review/)
    const other = {
      ...r,
      ...identity({ postcode: '3040', distributor: 'Jemena' }, 'OTHER'),
      offerType: 'STANDING' as const,
    }
    await assert.rejects(release(other, 'Australia/Melbourne'), /Outside Victorian review/)
  })
  it('checks the local period, hours and clock scope of Solar Sharer independently', async () => {
    await release(solar, 'Australia/Sydney')
    await assert.rejects(release(solar, 'Australia/Brisbane'), /Outside regulated clock scope/)
    await assert.rejects(
      release({ ...solar, from: '10:00' }, 'Australia/Sydney'),
      /Outside standing review/,
    )
    await assert.rejects(
      release({ ...solar, until: '15:00' }, 'Australia/Sydney'),
      /Outside standing review/,
    )
  })
  it('rejects a successor and an old revision with no day in the reviewed period', async () => {
    for (const row of [solar, seasonalTimer()]) {
      const vic = row.basis === 'midday-power-saver'
      const zone = vic ? 'Australia/Melbourne' : 'Australia/Sydney'
      await assert.rejects(
        release({ ...row, effectiveFrom: '2027-06-30T14:00:00Z' }, zone),
        /Outside regulated period/,
      )
      const effectiveTo = vic ? '2026-09-30T14:00:00Z' : '2026-06-30T14:00:00Z'
      await assert.rejects(
        release({ ...row, effectiveFrom: '2026-01-01T00:00:00Z', effectiveTo }, zone),
        /Outside regulated period/,
      )
    }
  })
})
it('binds new schedules to new review digests and matching version pairs', async () => {
  const legacy = mixed([recurring()])
  const p = mixed([
    {
      ...recurring(),
      imports: null,
      directAUDPerKWh: null,
      schedule: {
        clock: 'LOCAL',
        buy: { default: '0.3', periods: [] },
        sell: { default: null, periods: [] },
      },
    },
  ])
  await assert.rejects(
    buildRegionalRelease({
      ...dates,
      locations,
      networks: [{ ...network(legacy), projection: p }],
    }),
    /Unreviewed/,
  )
  const { manifest, files } = await build(p)
  assert.equal(manifest.schema, 'regional-8')
  assert.equal(manifest.rulesId, 'household-4')
  const raw = files[coast.distributor]!
  await assert.rejects(verifiedRegion({ ...manifest, rulesId: 'household-2' }, raw))
  const old = { schema: 'regional-8', rulesId: 'household-3' }
  const body = canonical({ ...JSON.parse(raw), ...old })
  manifest.files[0]!.sha256 = hash(body)
  await assert.rejects(verifiedRegion({ ...manifest, ...old }, body), ZodError)
})

describe('Listing evidence without a price review', () => {
  const offer = {
    endpoint: 'example',
    planId: 'OTHER',
    name: 'Same name',
    offerType: 'MARKET' as const,
    lastUpdated: dates.generatedAt,
    observedAt: dates.generatedAt,
    effectiveFrom: dates.generatedAt,
    effectiveTo: null,
    sha256: hash('OTHER'),
    controlledLoad: true,
  }
  const group = { postcodes: ['2113'], offers: [offer] }
  it('checks the scope commitment separately from the file digest', async () => {
    const { manifest, files } = await build({ ...mixed(), listings: [group] })
    const changed = files[coast.distributor]!.replace('Same name', 'New name')
    manifest.files[0]!.sha256 = hash(changed)
    await assert.rejects(verifiedRegion(manifest, changed), /Unreviewed/)
  })
  for (const [name, change] of Object.entries({
    'outside supply': { ...group, postcodes: ['2000'] },
    'duplicate offer': { ...group, offers: [offer, offer] },
    'price injection': { ...group, offers: [{ ...offer, supplyAUD: '0' }] },
    'future observation': { ...group, offers: [{ ...offer, observedAt: dates.reviewAfter }] },
    'overlap with reviewed scope': {
      ...group,
      offers: [{ ...offer, planId: 'BUY', lastUpdated: recurring().lastUpdated! }],
    },
  }))
    it('rejects ' + name + ' with new commitments', async () => {
      await assert.rejects(build({ ...mixed(), listings: [change] }))
    })
})

it('requires regional hourly evidence for the three evening import tests', async () => {
  const offer = recurring()
  offer.imports = null
  offer.directAUDPerKWh = null
  offer.reward = { noEveningImportsAUD: '1', examplePercent: 100, hourly: 'under-0.03-local-18-21' }
  offer.schedule = {
    clock: 'LOCAL',
    buy: { default: '0.3', periods: [] },
    sell: { default: '0', periods: [] },
  }
  await assert.rejects(build(mixed([offer])), /Hourly reward needs a regional demand profile/)
})
