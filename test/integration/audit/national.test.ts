import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { nationalCoverage } from '../../../audit/discovery/national.ts'
import { population } from '../../../audit/discovery/population.ts'
import { band } from '../../fixtures/tariff.ts'
import { input } from '../../fixtures/catalogue.ts'
import { solarMax } from '../../fixtures/offers/solarmax.ts'

const area = (distributors: string[], includedPostcodes = ['2000']) => ({
  distributors,
  includedPostcodes,
})
function listing(planId: string, geography: unknown) {
  return {
    ...input(solarMax()).capture.listing,
    endpoint: 'example',
    planId,
    geography,
  }
}

type Plan = ReturnType<typeof listing>
function detail(p: Plan, electricityContract: object = solarMax().electricityContract) {
  const { endpoint, ...listing } = p
  const raw = Buffer.from(JSON.stringify({ data: { ...listing, electricityContract } }))
  return population([{ endpoint, listing, raw }])[0]!
}

describe('National inventory', () => {
  it('reconcile the nested sample by endpoint and full ID and count each window once', () => {
    const a = listing('a@EME', area(['Ausgrid']))
    const b = { ...a, endpoint: 'second' }
    const c = listing('a@VEC', area(['Powercor'], ['3000']))
    const d = listing('missing', area(['Ergon'], ['4000']))
    const flat = {
      tariffPeriod: [
        { rateBlockUType: 'singleRate', singleRate: { rates: [{ unitPrice: '0.21' }] } },
      ],
    }
    const report = nationalCoverage([a, b, c, d], [c, b], [detail(b, flat), detail(a), detail(c)])
    assert.deepEqual(report.national, {
      listings: 4,
      withoutDetail: 1,
      postcodes: { listed: 3, captured: 2, withWindow: 2 },
      sample: { captures: 2, free: 1, timed: 1, both: 1, either: 1 },
      all: { captures: 3, free: 2, timed: 2, both: 2, either: 2 },
      sampleSourceTimed: 1,
      sourceTimed: 2,
      nearZero: 0,
    })
    assert.equal(report.networks.find((r) => r.network === 'Ausgrid')!.sample.either, 0)
    assert.equal(report.networks.find((r) => r.network === 'Ausgrid')!.all.either, 1)
    assert.equal(report.states.find((r) => r.state === 'VIC')!.counts!.all.either, 1)
    const ergon = report.networks.find((r) => r.network === 'Ergon')!
    assert.deepEqual(ergon.postcodes, { listed: 1, captured: 0, withWindow: 0 })
    assert.equal(ergon.withoutDetail, 1)
    for (const state of ['NT', 'WA'])
      assert.equal(report.states.find((r) => r.state === state)!.counts, null)
    assert.deepEqual(
      nationalCoverage([d, c, b, a], [b, c], [detail(a), detail(c), detail(b, flat)]),
      report,
    )
    assert.doesNotMatch(
      JSON.stringify(report),
      /electricityContract|planId|2000|raw|displayName|sha256/,
    )
  })

  it('keep source schedules, held exports and tiny positive tiers distinct from recognised windows', () => {
    const p = listing('near', area(['Jemena'], ['3000']))
    const contract = {
      ...solarMax().electricityContract,
      tariffPeriod: [
        { rateBlockUType: 'timeOfUseRates', timeOfUseRates: [band('0.000001', '11:00-12:00')] },
      ],
      solarFeedInTariff: solarMax().electricityContract.solarFeedInTariff.map((t) => ({
        ...t,
        description: 'estimate',
      })),
    }
    const { national } = nationalCoverage([p], [p], [detail(p, contract)])
    assert.equal(national.sourceTimed, 1)
    assert.equal(national.sampleSourceTimed, 1)
    assert.equal(national.nearZero, 1)
    assert.deepEqual(national.all, { captures: 1, free: 0, timed: 0, both: 0, either: 0 })
    assert.deepEqual(national.postcodes, { listed: 1, captured: 1, withWindow: 0 })
  })

  it('count distributor combinations once per group and retain explicit postcode exclusions', () => {
    const labels = ['Essential Energy Standard', 'Essential Energy', 'Essential Energy Far West']
    const p = listing('regional', {
      ...area([...labels, labels[0]!], ['2000', '2000', '2001']),
      excludedPostcodes: ['2001'],
    })
    const q = listing('separate', area(['Endeavour'], ['2001']))
    const report = nationalCoverage(
      [p, q],
      [p],
      [
        detail({
          ...p,
          geography: {
            ...area(labels.toReversed(), ['2001', '2000']),
            excludedPostcodes: ['2001'],
          },
        }),
      ],
    )
    assert.equal(report.geography.multipleLabels, 1)
    assert.equal(report.geography.multipleNetworks, 0)
    assert.equal(report.geography.sharedPostcodes, 0)
    assert.deepEqual(report.networks.find((r) => r.network === 'Essential Energy')!.postcodes, {
      listed: 1,
      captured: 1,
      withWindow: 1,
    })
    assert.deepEqual(
      report.labelSets.find((r) => r.labels.startsWith('Essential')),
      {
        labels: 'Essential Energy + Essential Energy Far West + Essential Energy Standard',
        listings: 1,
        sample: 1,
        captures: 1,
      },
    )
    assert.equal(report.states.find((r) => r.state === 'NSW')!.counts!.listings, 2)
  })

  it('different networks overlap within and across state groups without increasing the national total', () => {
    const p = listing('shared', area(['Ausgrid', 'Endeavour', 'Energex']))
    const q = listing('single', area(['Endeavour'], ['2001']))
    const r = listing('overlap', area(['Ausgrid'], ['2001']))
    const report = nationalCoverage([p, q, r], [], [detail(p)])
    assert.equal(report.national.listings, 3)
    assert.equal(report.national.all.either, 1)
    assert.equal(report.geography.multipleNetworks, 1)
    assert.equal(report.geography.sharedPostcodes, 2)
    for (const state of ['QLD', 'NSW'])
      assert.equal(report.states.find((r) => r.state === state)!.counts!.all.either, 1)
    for (const network of ['Ausgrid', 'Endeavour', 'Energex'])
      assert.equal(report.networks.find((r) => r.network === network)!.all.either, 1)
  })

  it('missing or unknown geography stays in the denominator without inventing a location', () => {
    const missing = listing('none', undefined)
    const unknown = listing('unknown', area(['Private label'], ['0800']))
    const partial = listing('partial', area(['Private label', 'Evoenergy'], ['bad']))
    const blank = listing('blank', area([], []))
    const malformed = listing('bad exclusion', {
      ...area(['TasNetworks'], ['7000']),
      excludedPostcodes: null,
    })
    const report = nationalCoverage(
      [missing, unknown, partial, blank, malformed],
      [],
      [detail(missing), detail(unknown), detail(malformed)],
    )
    assert.equal(report.national.listings, 5)
    assert.deepEqual(report.national.postcodes, { listed: 1, captured: 1, withWindow: 1 })
    assert.equal(report.geography.missingDistributors, 2)
    assert.equal(report.geography.unknownDistributor, 2)
    assert.equal(report.geography.noUsablePostcode, 4)
    assert.equal(report.geography.unassigned.listings, 3)
    assert.equal(report.geography.unassigned.all.either, 2)
    assert.equal(report.states.find((r) => r.state === 'ACT')!.counts!.listings, 1)
    assert.doesNotMatch(JSON.stringify(report), /Private label|0800/)
  })

  it('fail on duplicate, orphaned, changed or missing sampled evidence', () => {
    const p = listing('original', area(['Ausgrid']))
    const c = detail(p)
    const revised = { ...p, lastUpdated: '2026-11-01T12:00:00Z' }
    assert.throws(() => nationalCoverage([p, p], [], []), /Duplicate listing/)
    assert.throws(() => nationalCoverage([p], [p, p], [c]), /Duplicate selection/)
    assert.throws(() => nationalCoverage([p], [], [c, c]), /Duplicate capture/)
    assert.throws(() => nationalCoverage([], [], [c]), /Unmatched capture/)
    assert.throws(() => nationalCoverage([revised], [], [c]), /Unmatched capture/)
    assert.throws(() => nationalCoverage([p], [p], []), /Missing sampled/)
    assert.throws(() => nationalCoverage([p], [revised], [c]), /Missing sampled/)
    for (const geography of [
      area(['Energex']),
      area(['Ausgrid'], ['2001']),
      { ...area(['Ausgrid']), excludedPostcodes: ['2000'] },
    ]) {
      assert.throws(() => nationalCoverage([{ ...p, geography }], [], [c]), /geography disagree/)
    }
  })
})
