import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { compareHome } from '../../../src/engine.ts'
import { buildCatalogue } from '../../../src/ingest/catalogue.ts'
import { studyAt, studyDatedInputs } from '../../fixtures/archived.ts'
import { createCatalogue } from '../../fixtures/catalogue.ts'
import { createRequest } from '../../fixtures/home.ts'
import { dailyFixtures, dailyOffer } from '../../fixtures/offers/daily.ts'
import { solarSharer } from '../../fixtures/offers/solar-sharer.ts'
import { onlyChargingVersion } from '../../helpers/comparison.ts'

const heating = createRequest({ home: { solar: false, battery: true, usableKWh: 32 } })

describe('Reviewed standing allowances in the SA dated selection', () => {
  it('keeps the exact references, meter checks, circuits and credits with the right offer', () => {
    const catalogue = buildCatalogue(studyAt, studyDatedInputs(), [])
    const result = compareHome(catalogue, heating)
    const rows = Object.values(result.versions)
    assert.equal(rows.length, 41)
    const pairs = rows.filter((r) => 'consecutiveDays' in r)
    assert.equal(pairs.length, 22)
    const redCredit = {
      basis: 'listed',
      audPerKWh: '0.02',
      applies: { from: '2025-07-01', through: '9999-12-31' },
    }
    const ovoDates = { from: '2023-07-01', through: '2024-06-30' }
    const circuit2026 = { from: '2026-01-01', through: '2026-12-31' }
    const missing = { basis: 'unresolved', reason: 'missing-retailer' }
    // The dated P1D zero credit is outside the flat P1Y credit model.
    const unsupported = { basis: 'unresolved', reason: 'unsupported-retailer' }
    const listed = (audPerKWh: string) => ({ basis: 'listed', audPerKWh, applies: null })
    const meters: Record<string, string[]> = {
      amber: ['Type 0'],
      'flow-power': ['Type 4'],
      diamond: ['Type 4', 'Type 5', 'Type 4a'],
      energyaustralia: ['Type 4', 'Type 4a', 'Type 5'],
      'ovo-energy': ['Type 5', 'Type 4', 'Type 4a'],
    }
    for (const [id, blocks, endpoint, credit, dates] of [
      ['FP11199353SRE1@EME', 0, 'flow-power', missing],
      ['TAN1128312SRE2@EME', 0, 'tango', unsupported],
      ['TAN1128313SRE2@EME', 1, 'tango', unsupported, circuit2026],
      ['SUM1125533SRE3@EME', 0, 'sumo-power', unsupported],
      ['SUM1125536SRE4@EME', 3, 'sumo-power', unsupported, circuit2026],
      ['RED1116698SRE3@EME', 0, 'red-energy', redCredit],
      ['RED1116701SRE3@EME', 0, 'red-energy', redCredit],
      [
        'RED1116700SRE3@EME',
        1,
        'red-energy',
        redCredit,
        { from: '2024-10-31', through: '9999-12-31' },
      ],
      [
        'RED1116699SRE3@EME',
        3,
        'red-energy',
        redCredit,
        { from: '2024-07-01', through: '9999-12-31' },
      ],
      ['ENE1147744SRE3@EME', 0, 'energyaustralia', listed('0.03')],
      ['ENE1147745SRE3@EME', 3, 'energyaustralia', listed('0.03')],
      ['DIA1122061SRE2@EME', 0, 'diamond', missing],
      ['DIA1122062SRE2@EME', 1, 'diamond', missing],
      ['COV1165753SRE1@EME', 3, 'covau', unsupported, circuit2026],
      ['COV1117999SRE1@EME', 0, 'covau', missing],
      ['AMB1127898SRE1@EME', 0, 'amber', listed('0.00')],
      ['AGL1123054SRE3@EME', 0, 'agl', listed('0.00')],
      ['AGL1175154SRE3@EME', 1, 'agl', missing],
      ['AGL1175153SRE3@EME', 3, 'agl', missing],
      ['OVO1110158SRE3@EME', 0, 'ovo-energy', missing],
      ['OVO1110157SRE3@EME', 1, 'ovo-energy', missing, ovoDates],
      ['ORI1139976SRE4@EME', 0, 'origin', listed('0.02')],
    ] as const) {
      const row = pairs.find((r) => r.facts.planId === id)
      assert.ok(row && 'consecutiveDays' in row, id)
      const { facts, checks } = row
      assert.equal(facts.family, 'daily-24kWh')
      assert.equal(facts.endpoint, endpoint)
      assert.equal(facts.controlledLoadBlocks, blocks)
      assert.deepEqual(facts.meterTypes, meters[endpoint] ?? ['Type 4', 'Type 4a'])
      assert.ok(checks.includes('smart-meter'))
      assert.ok(checks.includes('solar-sharer-opt-in'))
      assert.equal(
        checks.includes('network-tariff'),
        [
          'agl',
          'amber',
          'diamond',
          'energyaustralia',
          'flow-power',
          'red-energy',
          'sumo-power',
          'tango',
        ].includes(endpoint),
      )
      assert.equal(
        checks.includes('reasonable-use'),
        endpoint === 'agl' || endpoint === 'red-energy',
      )
      assert.equal(checks.includes('controlled-load'), blocks > 0)
      assert.equal(
        checks.includes('controlled-load-dates'),
        [
          'OVO1110157SRE3@EME',
          'COV1165753SRE1@EME',
          'SUM1125536SRE4@EME',
          'TAN1128313SRE2@EME',
        ].includes(id),
      )
      assert.deepEqual(facts.controlledLoadDates, dates)
      assert.deepEqual(facts.retailer, credit)
      assert.equal(row.consecutiveDays?.status, 'indicative')
      assert.equal(
        row.consecutiveDays.solarSharer.retailerBatteryCharging,
        endpoint === 'red-energy' || endpoint === 'flow-power'
          ? 'included-in-primary-load'
          : undefined,
      )
      assert.equal(row.eligibility, 'needs-confirmation')
      assert.equal(row.gridPermission, 'unknown')
      assert.equal(row.storedExportPermission, 'unknown')
      assert.deepEqual(row.annualAUD, { status: 'held', reasons: ['dated-window-only'] })
    }
    assert.deepEqual(result.free4.keys, [])
    assert.doesNotMatch(
      JSON.stringify([catalogue, result]),
      /sha256|incentives|electricityContract|description|additionalFeeInformation|accessReview/i,
    )
  })

  for (const [name, period, block, tail] of [
    ['agl', 'P1Y', 24, '0.178756'],
    ['ovoSingle', 'P1D', undefined, null],
  ] as const) {
    it(name + ' preserves the source tier while Sunday starts with a fresh 24 kWh', () => {
      const catalogue = createCatalogue(solarSharer(name))
      const row = onlyChargingVersion(compareHome(catalogue, heating))
      const { facts, consecutiveDays: pair } = row
      assert.equal(facts.family, 'daily-24kWh')
      const w = facts.freeWindow
      assert.equal(w.period, period)
      assert.equal(w.listedBlockKWh, block)
      assert.equal(w.listedDailyKWh, null)
      assert.equal(w.excessAUDPerKWh, tail)
      assert.equal(w.assumption, null)
      assert.equal(w.reviewedSolarSharer, true)
      assert.equal(row.checks.includes('missing-volume'), false)
      assert.equal(row.checks.includes('missing-excess-price'), tail === null)
      assert.ok(pair && pair.status === 'indicative')
      assert.deepEqual(pair.dates, ['2027-06-12', '2027-06-13'])
      assert.deepEqual(pair.solarSharer, {
        basis: 'solar-sharer-2026-27',
        clock: 'LOCAL',
        from: '12:00',
        until: '15:00',
        minimumDailyKWh: 24,
        retailerDailyKWh: 24,
        dailyKWh: 24,
      })
      for (const day of [pair.first, pair.second]) {
        assert.equal(day.firstHouseKWh, '14.1')
        assert.equal(day.firstChargeKWh, '3.9')
        assert.equal(day.unusedKWh, '6')
      }
      assert.equal(pair.totalChargeKWh, '7.8')
      assert.equal(pair.totalDeliveredKWh, '7.0395')
      const { monday } = row.datedExamples
      assert.equal(monday.status, 'indicative')
      assert.deepEqual(monday.solarSharer, pair.solarSharer)
      assert.equal(monday.firstChargeKWh, '3.9')
    })
  }

  it('uses the example date even when inspecting the archive after the determination', () => {
    const catalogue = createCatalogue(solarSharer('ovo'))
    const request = createRequest({
      at: '2027-07-01T00:00:00Z',
      home: { solarKW: 10, usableKWh: 32 },
    })
    const row = onlyChargingVersion(compareHome(catalogue, request))
    const pair = row.consecutiveDays
    assert.ok(pair && pair.status === 'indicative')
    assert.equal(pair.solarChargeKWh, '3.9')
    assert.equal(pair.first.firstHouseKWh, '2.4')
    assert.equal(pair.second.firstChargeKWh, '9.396398891967')
    assert.equal(pair.totalDeliveredKWh, '16.9605')
  })

  it('retains both days of household use under a grid veto', () => {
    const catalogue = createCatalogue(solarSharer('aglTimed'))
    const row = onlyChargingVersion(compareHome(catalogue, { ...heating, gridCharging: 'decline' }))
    const pair = row.consecutiveDays
    assert.ok(pair && pair.status === 'indicative')
    assert.equal(pair.physicalInputKWh, '3.9')
    assert.equal(pair.totalChargeKWh, '0')
    assert.equal(pair.second.firstHouseKWh, '14.1')
    assert.equal(pair.second.unusedKWh, '9.9')
  })
})

describe('Solar Sharer review boundaries', () => {
  for (const [name, reason] of [
    ['agl', 'unverified-reset'],
    ['ovoSingle', 'missing-volume'],
  ] as const) {
    for (const change of ['withdrawn', 'borrowed', 'changed terms']) {
      it(name + ' keeps only physical limits with review ' + change, () => {
        const offer = solarSharer(name)
        if (change === 'withdrawn') delete offer.selection.solarSharerSha256
        if (change === 'borrowed')
          offer.selection.solarSharerSha256 = solarSharer('aglSingle').selection.solarSharerSha256!
        if (change === 'changed terms')
          offer.electricityContract.incentives = [{ description: 'Battery charging excluded' }]
        const row = onlyChargingVersion(compareHome(createCatalogue(offer), heating))
        assert.ok(row.checks.includes('solar-sharer-review'))
        const { saturday } = row.datedExamples
        assert.equal(saturday.status, 'held')
        assert.equal(saturday.reason, reason)
        assert.ok('physicalInputKWh' in saturday)
        assert.equal(saturday.physicalInputKWh, '3.9')
        assert.equal(saturday.assumedDailyKWh, null)
        assert.ok(!('firstChargeKWh' in saturday))
        const pair = row.consecutiveDays
        assert.ok(pair && pair.status === 'held')
        assert.equal(pair.reason, reason)
        assert.ok(!('second' in pair))
      })
    }
  }

  it('rejects a review on a listed tier even with the same hours and volume', () => {
    const offer = dailyOffer(dailyFixtures.firstEnergyGeneral)
    offer.selection.solarSharerSha256 = solarSharer('agl').selection.solarSharerSha256!
    assert.throws(() => createCatalogue(offer), /Unexpected Solar Sharer review/)
  })

  it('keeps a market lookalike and a changed import period outside the reviewed set', () => {
    const offer = solarSharer('agl')
    assert.throws(() => createCatalogue({ ...offer, type: 'MARKET' }), /Unreviewed product/)
    for (const band of offer.electricityContract.tariffPeriod[0]!.timeOfUseRates)
      band.period = 'P1D'
    assert.throws(() => createCatalogue(offer), /Unreviewed daily/)
  })

  it('checks each private block date before publishing one common interval', () => {
    const offer = dailyOffer(dailyFixtures.lumoTUCL)
    offer.electricityContract.controlledLoad![1]!.endDate = '2024-12-31'
    assert.throws(() => createCatalogue(offer), /Invalid input/)
  })

  it('rejects invented public allowances, missing dates and a copied shoulder price', () => {
    const catalogue = createCatalogue(solarSharer('ovoSingle'))
    const row = catalogue.versions[0]!
    assert.equal(row.family, 'daily-24kWh')
    const reject = (changes: Partial<typeof row>) =>
      assert.throws(
        () => compareHome({ ...catalogue, versions: [{ ...row, ...changes }] }, heating),
        /Invalid input/,
      )
    reject({ controlledLoadDates: undefined })
    reject({ freeWindow: { ...row.freeWindow, listedDailyKWh: 24 } })
    reject({ freeWindow: { ...row.freeWindow, excessAUDPerKWh: '0.178756' } })
    reject({ freeWindow: { ...row.freeWindow, reviewedSolarSharer: undefined } })
    const plain = createCatalogue(dailyOffer(dailyFixtures.firstEnergyGeneral))
    const v = plain.versions[0]!
    assert.equal(v.family, 'daily-24kWh')
    v.freeWindow.reviewedSolarSharer = true
    assert.throws(() => compareHome(plain, heating), /Invalid input/)
  })
})
