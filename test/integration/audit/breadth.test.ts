import assert from 'node:assert/strict'
import { it } from 'node:test'
import { annualTotals, reconcileNetwork, reviewQueue } from '../../../audit/market/breadth.ts'
import { buildRegionalRelease } from '../../../src/national/build.ts'
import { openRegion } from '../../../src/national/compare.ts'
import { at, coast, dates, mixed, network, recurring } from '../../fixtures/national.ts'

it('isolates an absent single-rate unit without clearing a tier or changing the source', () => {
  const rates = [{ unitPrice: '0.3' }]
  const detail = {
    brand: 'Test',
    planId: 'single',
    lastUpdated: at,
    displayName: 'Test',
    customerType: 'RESIDENTIAL',
    fuelType: 'ELECTRICITY',
    electricityContract: {
      tariffPeriod: [{ rateBlockUType: 'singleRate', singleRate: { rates } }],
    },
  }
  assert.equal(reviewQueue(detail).singleMissingUnit, true)
  assert.deepEqual(rates, [{ unitPrice: '0.3' }])
  rates.push({ unitPrice: '0.4' })
  assert.equal(reviewQueue(detail).singleMissingUnit, false)
})

const { distributor, postcode } = coast
const row = recurring()
const { endpoint, planId, lastUpdated, sha256, name, observedAt, effectiveFrom } = row
const source = {
  endpoint,
  planId,
  lastUpdated,
  sha256,
  networks: [distributor],
  codes: [postcode, '2114', '2115'],
}
const listing = {
  endpoint,
  planId,
  lastUpdated: lastUpdated!,
  sha256,
  name,
  observedAt,
  effectiveFrom,
  effectiveTo: null,
  offerType: 'MARKET' as const,
  controlledLoad: false,
}

async function sample() {
  const p = mixed([row, recurring({ distributor, postcode: '2114' })])
  p.rows[0]!.requires = ['solar']
  p.rows[1]!.enrolment = 'disputed'
  p.sites = source.codes.map((postcode) => ({
    ...p.sites[0]!,
    postcode,
    solarYield: Array(12).fill(3),
  }))
  p.listings = [{ postcodes: ['2115'], offers: [listing] }]
  const { files, manifest } = await buildRegionalRelease({
    ...dates,
    locations: source.codes.map((postcode) => ({ postcode, networks: [distributor] })),
    networks: [network(p)],
  })
  const run = await openRegion(manifest, files[distributor]!)
  return (s: typeof source) => reconcileNetwork([s], p, run, at)
}

it('distinguishes ranking, an equipment conflict, disputed access, and an unreviewed neighbour', async () => {
  const check = await sample()
  const [s] = check(source)
  assert.deepEqual(s!.listed, ['2115'])
  const [first, second] = s!.rows
  assert.deepEqual(
    first!.homes.map((h) => h.status),
    ['comparable', 'excluded', 'comparable', 'excluded'],
  )
  assert.deepEqual(second!.homes[0], { status: 'unresolved', reasons: ['disputed'] })
  const entries = [{ endpoint, type: 'MARKET', supplies: [s!, s!] }]
  assert.deepEqual(annualTotals(entries, 0), {
    endpoints: 1,
    revisionsByClass: { MARKET: 1 },
    matches: { comparable: 2, excluded: 0, unresolved: 2, listed: 2 },
  })
  assert.deepEqual(annualTotals(entries, 1), {
    endpoints: 0,
    revisionsByClass: {},
    matches: { comparable: 0, excluded: 2, unresolved: 2, listed: 2 },
  })
})

it('rejects changed evidence and missing or extra postcodes even with a price elsewhere', async () => {
  const check = await sample()
  assert.throws(() => check({ ...source, sha256: '0'.repeat(64) }), /Missing supply/)
  assert.throws(() => check({ ...source, codes: [...source.codes, '2116'] }), /Missing supply/)
  assert.throws(() => check({ ...source, codes: [postcode, '2114'] }), /Unexpected listing/)
  assert.throws(() => check({ ...source, codes: ['2114', '2115'] }), /Unexpected review/)
})
