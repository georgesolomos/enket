import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createHash } from 'node:crypto'
import { population } from '../../../audit/discovery/population.ts'
import { regionalCoverage } from '../../../audit/sapn/regional.ts'
import { studies } from '../../../audit/sapn/windows.ts'
import { anytime, versions } from '../../fixtures/pilot.ts'
import { area } from '../../fixtures/tariff.ts'
import { input } from '../../fixtures/catalogue.ts'
import { dodo } from '../../fixtures/offers/dodo.ts'
import { datedInputs } from '../../fixtures/archived.ts'
import { solarMax } from '../../fixtures/offers/solarmax.ts'
import { zerohero } from '../../fixtures/offers/zerohero.ts'

const solar = input(solarMax()).capture
const four = input(versions()[2]).capture
const hero = input(zerohero()).capture
const noon = input(dodo()).capture
const flat = input(anytime()).capture
const targets = [solar, four, hero, noon, flat].map(({ endpoint, listing, sha256 }, i) => ({
  pin: { endpoint, planId: listing.planId, lastUpdated: listing.lastUpdated, sha256 },
  family: (['solarmax', 'free4', 'zerohero', 'dodo', 'anytime'] as const)[i]!,
}))
const questions = studies.map((s, i) => ({ ...s, ...targets[i]!.pin }))

describe('Adelaide discovery sample', () => {
  it('count captures once across multiple clocks, sales, charges and price bands', () => {
    const report = regionalCoverage(population([flat, hero, four, noon, solar]), questions, targets)
    assert.deepEqual(report.discovery, { captures: 5, free: 4, timed: 2, both: 2, either: 4 })
    assert.deepEqual(report.region, {
      ...report.discovery,
      studies: 3,
      hardware: 3,
      conditionalBlocks: 2,
      householdExamples: 5,
      datedExamples: 0,
      indicativeSummer: 4,
      indicativeWinter: 4,
      indicativeAnnual: 2,
      confirmedPermissions: 0,
      pricedBills: 0,
    })
    assert.deepEqual(report.withWindows, {
      ...report.region,
      captures: 4,
      householdExamples: 4,
      indicativeSummer: 3,
      indicativeWinter: 3,
    })
    assert.deepEqual(report.unstudied, { 'daily-24kWh': 1 })
    const [control, zero, ovo, d, sm] = report.results
    assert.equal(control!.household!.family, 'anytime')
    assert.equal(sm!.windows.length, 4)
    assert.equal(sm!.exportBands.length, 3)
    assert.equal(sm!.household!.annualAUD.status, 'indicative')
    assert.equal(d!.study, null)
    assert.deepEqual(d!.household!.annualAUD, { status: 'held', reasons: ['retailer-end'] })
    assert.deepEqual(ovo!.household!.summer.netAUD, {
      status: 'held',
      reasons: ['retailer-applicability'],
    })
    assert.deepEqual(
      ovo!.windows.map((w) => [w.hardware?.wh, w.fairUse, w.block]),
      [[9200, 'at', null]],
    )
    assert.deepEqual(
      zero!.windows.map((w) => [w.kind, w.hardware?.wh, w.block?.dailyWh]),
      [
        ['charge', 6900, undefined],
        ['inclusive-export', 9425, 15000],
      ],
    )
    assert.ok(report.results.every((r) => r.windows.every((w) => w.action.permission === null)))
    assert.doesNotMatch(
      JSON.stringify(report),
      /"(electricityContract|displayName|raw|description|reviewId|quote)":|supplementary-quote/,
    )
  })

  it('counts dated versions separately from recurring comparisons and priced results', () => {
    const offers = datedInputs()
    const pins = offers.map(({ capture, selection }) => {
      const { family, controlledLoad, scope, primaryLoadSha256, solarSharerSha256 } = selection
      assert.ok(family === 'radian' || family === 'daily-24kWh' || family === 'evmax')
      return {
        pin: { ...scope, sha256: capture.sha256 },
        family,
        controlledLoad,
        ...(solarSharerSha256 === capture.sha256 && { reviewedSolarSharer: true as const }),
        ...(primaryLoadSha256 && { primaryLoadSha256 }),
      }
    })
    const report = regionalCoverage(
      population([noon, ...offers.map((o) => o.capture)]),
      [],
      [...targets, ...pins],
    )
    assert.equal(report.withWindows.captures, 10)
    assert.equal(report.withWindows.datedExamples, 9)
    assert.equal(report.withWindows.householdExamples, 1)
    assert.equal(report.withWindows.indicativeWinter, 1)
    assert.equal(report.withWindows.confirmedPermissions, 0)
    assert.equal(report.withWindows.pricedBills, 0)
    for (const row of report.results.slice(1)) {
      assert.equal(row.household, null)
      const dated = row.dated!
      if (dated.exampleKind === 'surplus') {
        assert.equal(row.planId, 'COV1117615MRE3@EME')
        assert.equal(dated.datedExamples.january.status, 'indicative')
        assert.equal(dated.datedExamples.june.status, 'indicative')
        continue
      }
      assert.equal(dated.exampleKind, 'charging')
      const saturday = dated.datedExamples.saturday
      assert.equal(saturday.status, 'indicative')
      assert.equal(saturday.firstChargeKWh, '9.396398891967')
    }
  })

  it('recompute identities from bytes and keep changed or ambiguous captures as evidence only', () => {
    const raw = Buffer.concat([solar.raw, Buffer.from('\n')])
    const expected = createHash('sha256').update(raw).digest('hex')
    assert.notEqual(expected, solar.sha256)
    const changed = population([{ ...solar, raw }])
    const report = regionalCoverage(changed, questions, targets)
    assert.equal(report.results[0]!.sha256, expected)
    assert.equal(report.region.both, 1)
    assert.equal(report.region.studies, 0)
    assert.equal(report.region.householdExamples, 0)
    assert.equal(report.results[0]!.household, null)
    assert.deepEqual(report.results[0]!.windows, [])
    assert.deepEqual(report.unstudied, { other: 1 })
    const ambiguous = regionalCoverage(
      population([solar]),
      [...questions, ...questions],
      [...targets, ...targets],
    )
    assert.deepEqual(ambiguous.region, report.region)
    assert.throws(() => population([solar, { ...solar, raw }]), /Duplicate discovery capture/)
    assert.throws(() => population([{ ...solar, listing: flat.listing }]), /Detail mismatch/)
    const alternate = regionalCoverage(
      population([solar, { ...solar, endpoint: 'other' }]),
      questions,
      targets,
    )
    assert.equal(alternate.region.both, 2)
    assert.equal(alternate.region.studies, 1)
    assert.equal(alternate.region.householdExamples, 1)
    assert.equal(alternate.results[1]!.household, null)
  })

  function geography(id: string, fields: object) {
    const listing = { ...noon.listing, planId: id }
    const data = {
      ...JSON.parse(noon.raw.toString()).data,
      planId: id,
      geography: {
        includedPostcodes: ['5000'],
        distributors: [area.distributor],
        ...fields,
      },
    }
    return { ...noon, listing, raw: Buffer.from(JSON.stringify({ data })) }
  }

  it('geography uses explicit inclusion, exclusion and distributor before any eligibility filter', () => {
    const report = regionalCoverage(
      population([
        geography('outside', { includedPostcodes: ['5001'] }),
        geography('excluded', { excludedPostcodes: ['5000'] }),
        geography('unknown', { excludedPostcodes: null }),
        geography('network', { distributors: ['Other'] }),
        geography('missing', { distributors: undefined }),
        geography('here', { excludedPostcodes: ['5001'] }),
        geography('also-here', {}),
      ]),
    )
    assert.equal(report.discovery.either, 7)
    assert.equal(report.region.either, 2)
    assert.deepEqual(
      report.results.map((r) => r.planId),
      ['here', 'also-here'],
    )
    assert.equal(report.region.householdExamples, 0)
    assert.deepEqual(report.unstudied, { 'daily-24kWh': 2 })
  })

  it('weekend shape needs both weekend days and an explicit daily kWh tier', () => {
    const variants = [
      { days: ['SUN', 'SAT'] },
      { days: ['SAT'] },
      { days: ['SUN', 'MON'] },
      { volume: undefined },
      { period: 'P1Y' },
      { endTime: '16:00' },
      { measureUnit: undefined },
      { unitPrice: '0.00000001' },
    ]
    const captures = variants.map((change, i) => {
      const { data } = JSON.parse(noon.raw.toString())
      const listing = { ...noon.listing, planId: 'weekend-' + i }
      data.planId = listing.planId
      const block = data.electricityContract.tariffPeriod[0].timeOfUseRates[1]
      block.period = 'period' in change ? change.period : 'P1D'
      block.timeOfUse = [
        {
          days: change.days ?? ['SAT', 'SUN'],
          startTime: '10:00',
          endTime: change.endTime ?? '15:59',
        },
      ]
      block.rates[0] = { volume: 15, unitPrice: '0.00', measureUnit: 'KWH', ...change }
      return { ...noon, listing, raw: Buffer.from(JSON.stringify({ data })) }
    })
    const report = regionalCoverage(population(captures))
    assert.deepEqual(report.unstudied, { 'weekend-15kWh': 1, other: 6 })
    assert.equal(report.region.free, 7)
    assert.equal(report.region.hardware, 0)
    assert.equal(report.region.conditionalBlocks, 0)
    assert.equal(report.results[3]!.freeImport[0]!.volume, null)
    assert.equal(report.results[0]!.importBands[0]!.rates[1]!.unitPrice, '0.178756')
  })

  it('timed exports survive without any import window and an excluded listing stays in scope', () => {
    const { data } = JSON.parse(solar.raw.toString())
    data.electricityContract.tariffPeriod = anytime().electricityContract.tariffPeriod
    data.electricityContract.meterTypes = ['Type 6']
    const report = regionalCoverage(
      population([{ ...solar, raw: Buffer.from(JSON.stringify({ data })) }]),
    )
    assert.equal(report.region.captures, 1)
    assert.equal(report.region.free, 0)
    assert.equal(report.region.timed, 1)
    assert.equal(report.region.both, 0)
    assert.equal(report.region.either, 1)
    assert.deepEqual(report.unstudied, { 'timed-export-only': 1 })
    const row = report.results[0]!
    assert.equal(row.screen, 'excluded')
    assert.equal(row.exportBands[0]!.endDate, '2030-06-30')
    assert.equal(row.household, null)
    assert.deepEqual(row.trace, { status: 'excluded', code: 'missing-terms' })
  })

  it('a study held at the source path adds no hardware or conditional coverage', () => {
    const held = {
      ...questions[0]!,
      questions: [{ kind: 'charge', path: '/missing', allowance: 'daily' } as const],
    }
    const report = regionalCoverage(
      population([solar, input(dodo({ controlledLoad: true })).capture]),
      [held],
    )
    assert.equal(report.region.captures, 2)
    assert.equal(report.region.studies, 1)
    assert.equal(report.results[0]!.windows[0]!.status, 'held')
    assert.equal(report.region.hardware, 0)
    assert.equal(report.region.conditionalBlocks, 0)
    assert.equal(report.region.householdExamples, 0)
    const circuit = report.results[1]!
    assert.equal(circuit.controlledLoadBlocks, 1)
    assert.equal(circuit.freeImport[0]!.volume, null)
    assert.equal(circuit.unstudied, 'other')
  })

  it('the flat control and an empty region do not create window coverage', () => {
    const report = regionalCoverage(population([flat]), questions, targets)
    assert.equal(report.region.captures, 1)
    assert.equal(report.region.indicativeSummer, 1)
    assert.equal(report.region.indicativeAnnual, 0)
    assert.deepEqual(report.withWindows, regionalCoverage([]).region)
    assert.ok(Object.values(report.withWindows).every((n) => n === 0))
    assert.deepEqual(report.unstudied, {})
  })
})
