import { it } from 'node:test'
import assert from 'node:assert/strict'
import { classify, exclusions, homes, queueFor } from '../../../audit/market/classify.ts'
import { diagnosticRow } from '../../../audit/market/scope.ts'
import { measures } from '../../../audit/market/outcomes.ts'
import { buildRegionalRelease } from '../../../src/national/build.ts'
import { openRegion } from '../../../src/national/compare.ts'
import { at, coast, dates, mixed, network, recurring, strategy } from '../../fixtures/national.ts'

const base = recurring()
const source = { endpoint: base.endpoint, observedAt: base.observedAt, sha256: base.sha256 }
const detail = {
  brand: 'example',
  planId: base.planId,
  lastUpdated: '2026-12-01T00:00:00Z',
  displayName: 'Test',
  type: 'MARKET',
  effectiveFrom: base.effectiveFrom,
  customerType: 'RESIDENTIAL',
  fuelType: 'ELECTRICITY',
  geography: { includedPostcodes: [coast.postcode, '2114'], distributors: [coast.distributor] },
  electricityContract: {
    pricingModel: 'TIME_OF_USE',
    timeZone: 'LOCAL',
    eligibility: [{ type: 'EXISTING_SOLAR', description: 'Must have solar' }],
    tariffPeriod: [
      {
        startDate: '07-01',
        endDate: '06-30',
        rateBlockUType: 'timeOfUseRates',
        timeOfUseRates: [
          {
            rates: [{ unitPrice: '0.2', measureUnit: 'KWH' }],
            timeOfUse: [
              {
                days: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
                startTime: '00:00',
                endTime: '23:59',
              },
            ],
          },
        ],
      },
    ],
  },
}

it('separates an executable purchase track from a solar eligibility check and an absent unit', () => {
  const mapped = classify(detail)
  assert.equal(mapped.shape, 'timed')
  assert.equal(queueFor(mapped), 'timed')
  assert.deepEqual(exclusions(mapped.offer, mixed().sites[0]!, coast.distributor, at), [
    [],
    ['solar'],
    [],
    ['solar'],
  ])
  const missing = structuredClone(detail)
  Reflect.deleteProperty(
    missing.electricityContract.tariffPeriod[0]!.timeOfUseRates[0]!.rates[0]!,
    'measureUnit',
  )
  assert.equal(queueFor(classify(missing)), 'unit')
  const separate = {
    ...missing,
    electricityContract: { ...missing.electricityContract, controlledLoad: [{}] },
  }
  const { flags } = classify(separate)
  assert.ok(flags.units && flags.controlled)
  assert.equal(queueFor(classify(separate)), 'circuit')
})

it('cannot transfer an exact price to new evidence or a neighbouring postcode', () => {
  assert.equal(diagnosticRow(detail, source, coast, at, base), base)
  assert.throws(
    () => diagnosticRow(detail, source, { ...coast, postcode: '2114' }, at, base),
    /scope changed/,
  )
  assert.throws(
    () => diagnosticRow(detail, { ...source, sha256: '1'.repeat(64) }, coast, at, base),
    /scope changed/,
  )
})

it('retains a failed projection beside a daily action and an unreviewed candidate for every home', async () => {
  const held = diagnosticRow(detail, source, coast, dates.generatedAt)
  const selected = recurring(coast, 'reviewed')
  selected.requires = ['solar']
  const daily = strategy()
  daily.rates = {
    dailyAUD: '1',
    middayAUDPerKWh: '0.30',
    nightAUDPerKWh: '0.30',
    eveningAUDPerKWh: '0.30',
  }
  daily.checks = ['meter']
  const p = mixed([held, selected, daily])
  p.sites[0]!.solarYield = Array(12).fill(3)
  const { files, manifest } = await buildRegionalRelease({
    ...dates,
    locations: [{ postcode: coast.postcode, networks: [coast.distributor] }],
    networks: [network(p)],
  })
  const compare = await openRegion(manifest, files[coast.distributor]!)
  for (const home of homes) {
    const model = compare({ at, home: { ...home, postcode: coast.postcode } }).comparison
    assert.equal(model.versions[held.key]!.switching, 'inspect-only')
    const n = Number(home.solar)
    assert.deepEqual(measures(model, 4), {
      annual: n,
      retailers: n,
      seasons: n,
      partial: 1,
      access: n,
      equipment: 1 - n,
      missing: 3 - n,
    })
  }
})
