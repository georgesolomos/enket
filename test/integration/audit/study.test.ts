import { decimalNumber } from '../../helpers/assertions.ts'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { createTempDirectory } from '../../helpers/temp-directory.ts'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { population } from '../../../audit/discovery/population.ts'
import { loadStudy, studyCoverage } from '../../../audit/sapn/study.ts'
import { hash, put } from '../../../src/ingest/store.ts'
import { archivedInputs, studyAt } from '../../fixtures/archived.ts'
import { origin } from '../../fixtures/offers/origin.ts'
import { dodo } from '../../fixtures/offers/dodo.ts'
import { anytime } from '../../fixtures/pilot.ts'
import { area } from '../../fixtures/tariff.ts'
import { input } from '../../fixtures/catalogue.ts'

const inputs = archivedInputs()
const targets = inputs.map(({ selection, capture }) => ({ selection, sha256: capture.sha256 }))
const worked = studyCoverage(studyAt, population(inputs.map((i) => i.capture)), targets)

describe('SA Power Networks study', () => {
  it('seventeen worked window records and two flat controls stay independent of quote and P7 pins', () => {
    assert.deepEqual(worked.inDate, {
      captures: 19,
      free: 12,
      timed: 11,
      both: 6,
      either: 17,
      studies: 0,
      hardware: 0,
      conditionalBlocks: 0,
      householdExamples: 19,
      indicativeSummer: 12,
      indicativeWinter: 12,
      indicativeAnnual: 5,
      confirmedPermissions: 0,
      pricedBills: 0,
    })
    assert.deepEqual(worked.withWindows, {
      ...worked.inDate,
      captures: 17,
      householdExamples: 17,
      indicativeSummer: 10,
      indicativeWinter: 10,
      indicativeAnnual: 4,
    })
    assert.deepEqual(worked.omitted, [])
    assert.equal(worked.withoutHousehold.captures, 0)
    assert.deepEqual(
      worked.results.filter((r) => r.endpoint === 'agl').map((r) => r.household?.family),
      ['agl-standing'],
    )
    assert.deepEqual(
      worked.results
        .filter((r) => r.household?.annualAUD.status === 'indicative')
        .map((r) => r.household?.family)
        .sort(),
      ['agl-standing', 'four4free', 'origin', 'solarmax', 'zerohero'],
    )
    assert.ok(
      worked.results.every(
        (r) =>
          r.household?.eligibility === 'needs-confirmation' &&
          'code' in r.trace &&
          r.trace.code === 'missing-terms',
      ),
    )
    assert.doesNotMatch(
      JSON.stringify(worked),
      /"(electricityContract|displayName|raw|description|reviewId|quote)":|supplementary-quote/,
    )
  })

  it('preserve the source gap alongside the regulated winter example and independent holds', () => {
    const record = worked.results.find((r) => r.planId === 'DOD1212809SRE1@EME')!
    const cl = record.household!
    assert.equal(record.freeImport[0]!.volume, null)
    assert.equal(record.volume, null)
    assert.equal(cl.solarSharer?.minimumDailyKWh, 24)
    assert.equal(cl.solarSharer?.retailerDailyKWh, null)
    assert.equal(cl.summer.netAUD.status, 'indicative')
    assert.deepEqual(cl.winter.netAUD, { status: 'indicative', value: '2.257556981074' })
    assert.deepEqual(cl.annualAUD, {
      status: 'held',
      reasons: ['controlled-load', 'retailer-end'],
    })
    const free = worked.results.filter((r) => r.household?.family === 'free4')
    assert.equal(free.length, 4)
    for (const { household: h } of free) {
      assert.ok(decimalNumber(h!.winter.freeChargeKWh) > 0)
      assert.deepEqual(h!.summer.netAUD, { status: 'held', reasons: ['retailer-applicability'] })
    }
    const single = worked.results.find((r) => r.planId === 'FP11199047MRE2@EME')!
    assert.equal(single.usage, 'single-rate')
    assert.equal(single.freeImport.length, 0)
    assert.ok(single.timedExport.length > 0)
    assert.equal(single.screen, 'excluded')
    assert.deepEqual(single.pilotVetoes, ['Owner declines market exposure'])
    assert.equal(single.household!.summer.eveningCreditAUD?.status, 'indicative')
    assert.deepEqual(single.household!.summer.netAUD, {
      status: 'held',
      reasons: ['adjusted-imports'],
    })
  })

  const { capture: noon, selection } = input(dodo())
  function variant(planId: string, change: object) {
    const listing = { ...noon.listing, planId }
    const data = { ...JSON.parse(noon.raw.toString()).data, planId, ...change }
    return { ...noon, listing, raw: Buffer.from(JSON.stringify({ data })) }
  }

  it('count each unmatched revision once across import, export and combined questions', () => {
    const base = dodo().electricityContract
    const sale = origin().electricityContract.solarFeedInTariff
    const both = variant('both@EME', {
      electricityContract: {
        ...base,
        solarFeedInTariff: sale,
        incentives: [{ description: '24kWh/day 12pm-3pm every day' }],
      },
    })
    const rows = population([noon, input(origin()).capture, both])
    const study = studyCoverage(studyAt, rows, [])
    assert.ok(study.results[2]?.resets?.samples?.heating.conditional)
    assert.equal(study.results[2]?.combined?.reason, 'unreviewed')
    assert.deepEqual(study.unmatchedEvidence, {
      importOnly: 1,
      exportOnly: 1,
      both: 1,
      withoutStudy: 0,
      physicalImports: 2,
      conditionalImports: 2,
      exportComparisons: 0,
    })
    const selected = studyCoverage(studyAt, rows, [{ selection, sha256: noon.sha256 }])
    assert.equal(selected.unmatchedEvidence.importOnly, 0)
    assert.equal(selected.unmatchedEvidence.conditionalImports, 1)
  })

  it('study start includes the first instant and excludes the final instant regardless of local zone', () => {
    const rows = population([
      variant('start', { effectiveFrom: '2026-12-26T15:47:18.132+10:30' }),
      variant('future', { effectiveFrom: '2026-12-26T05:17:18.133Z' }),
      variant('end', { effectiveTo: studyAt }),
      variant('still-open', { effectiveTo: '2026-12-26T05:17:18.133Z' }),
      variant('no-end', { effectiveTo: undefined }),
      variant('missing', { effectiveFrom: undefined }),
      variant('invalid', { effectiveTo: null }),
      variant('reversed', { effectiveFrom: studyAt, effectiveTo: studyAt }),
      variant('outside', {
        geography: {
          distributors: [area.distributor],
          includedPostcodes: ['5000'],
          excludedPostcodes: ['5000'],
        },
      }),
    ])
    const r = studyCoverage(studyAt, rows, targets)
    assert.equal(r.scope.either, 9)
    assert.deepEqual(
      r.results.map((row) => row.planId),
      ['start', 'still-open', 'no-end'],
    )
    assert.equal(r.inDate.either, 3)
    assert.deepEqual(
      r.omitted.map((row) => [row.planId, row.reason]),
      [
        ['future', 'future'],
        ['end', 'expired'],
        ['missing', 'unknown-dates'],
        ['invalid', 'unknown-dates'],
        ['reversed', 'unknown-dates'],
        ['outside', 'geography'],
      ],
    )
    assert.ok(r.omitted.every((row) => row.window))
    assert.deepEqual(r.withoutHousehold, {
      captures: 3,
      free: 3,
      timed: 0,
      both: 0,
      either: 3,
      unstudied: { 'daily-24kWh': 3 },
    })
    assert.equal(r.householdAssumptions, null)
    assert.throws(() => studyCoverage('2026-12-26', rows, targets))
  })

  it('single-rate circuits, missing models and meter exclusions preserve the window evidence', () => {
    const base = dodo({ controlledLoad: true }).electricityContract
    const rows = population(
      ['SINGLE_RATE_CONT_LOAD', undefined].map((pricingModel, i) =>
        variant('flat-' + i, {
          electricityContract: {
            ...base,
            pricingModel,
            meterTypes: ['Type 6'],
            tariffPeriod: anytime().electricityContract.tariffPeriod,
            solarFeedInTariff: origin().electricityContract.solarFeedInTariff,
          },
        }),
      ),
    )
    const r = studyCoverage(studyAt, rows, targets)
    assert.deepEqual(
      r.results.map((row) => row.usage),
      ['single-rate', null],
    )
    assert.equal(r.withoutHousehold.timed, 2)
    for (const row of r.results) {
      assert.equal(row.screen, 'excluded')
      assert.deepEqual(
        row.pilotExclusions.map((reason) => reason.code),
        ['meter'],
      )
      assert.equal(row.household, null)
    }
  })

  it('out-of-date pins and near matches cannot borrow a household result', () => {
    const expired = variant(noon.listing.planId, { effectiveTo: studyAt })
    const skipped = studyCoverage(studyAt, population([expired]), [
      { selection, sha256: hash(expired.raw) },
    ])
    assert.equal(skipped.omitted[0]!.reason, 'expired')
    assert.equal(skipped.inDate.captures, 0)
    const target = { selection, sha256: noon.sha256 }
    const captures = population([noon])
    for (const change of [
      { endpoint: 'other' },
      { planId: 'other' },
      { lastUpdated: studyAt },
      { postcode: '5001' },
      { distributor: 'other' },
    ]) {
      const altered = { ...selection, scope: { ...selection.scope, ...change } }
      assert.equal(
        studyCoverage(studyAt, captures, [{ ...target, selection: altered }]).inDate
          .householdExamples,
        0,
      )
    }
    const changed = population([{ ...noon, raw: Buffer.concat([noon.raw, Buffer.from(' ')]) }])
    assert.equal(studyCoverage(studyAt, changed, [target]).withoutHousehold.either, 1)
    assert.equal(studyCoverage(studyAt, captures, [target, target]).withoutHousehold.either, 1)
  })
})

describe('Offline study verification', () => {
  it('the offline adapter pins accepted pages and response bytes and reconciles the listing', (t) => {
    const { capture: noon, selection } = input(dodo())
    const root = createTempDirectory(t)
    const { electricityContract: _, ...listing } = JSON.parse(noon.raw.toString()).data
    const key = noon.endpoint + '/' + listing.planId
    const ref = { sha256: put(root, noon.raw) }
    const details = { [key]: ref }
    const encode = (v: unknown) => Buffer.from(JSON.stringify(v))
    function make(change: object = {}, responses: object = details) {
      const plans = [
        { ...listing, ...change },
        { ...listing, customerType: 'BUSINESS' },
        { ...listing, fuelType: 'GAS' },
        { ...listing, geography: {} },
      ]
      const sha256 = put(
        root,
        encode({ data: { plans }, meta: { totalRecords: 4, totalPages: 1 } }),
      )
      return encode({
        format: 'private-sa-study',
        started: studyAt,
        network: area.distributor,
        failures: [],
        pages: { 'dodo:1': { sha256 } },
        rejectedPages: { 'dodo:1': { sha256: 'ignored' } },
        details: responses,
      })
    }
    const bytes = make()
    const load = (b: Buffer) => loadStudy(root, b, hash(b), [selection])
    const study = load(bytes)
    assert.equal(study.at, studyAt)
    assert.equal(study.captures.length, 1)
    assert.deepEqual(study.targets, [{ selection, sha256: noon.sha256 }])
    assert.equal(
      studyCoverage(study.at, study.captures, study.targets).withWindows.householdExamples,
      1,
    )
    assert.throws(() => loadStudy(root, bytes, hash('changed'), []), /Changed SA study manifest/)
    assert.throws(() => load(make({}, {})), /Missing study detail/)
    assert.throws(() => load(make({}, { ...details, extra: ref })), /Unmatched study detail/)
    assert.throws(() => load(make({ effectiveTo: studyAt })), /Study mismatch effectiveTo/)
    assert.throws(() => load(make({ lastUpdated: studyAt })), /Detail mismatch/)
    assert.throws(
      () => loadStudy(root, bytes, hash(bytes), [dodo({ controlledLoad: true }).selection]),
      /Missing worked revision/,
    )
    writeFileSync(join(root, 'objects', ref.sha256), 'corrupt')
    assert.throws(() => load(bytes), /Corrupt object/)
  })
})
