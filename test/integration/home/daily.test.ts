import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { compareHome } from '../../../src/engine.ts'
import { localWindow } from '../../../src/home/calendar.ts'
import { createDailyLookup } from '../../../src/home/daily.ts'
import { buildCatalogue } from '../../../src/ingest/catalogue.ts'
import { observe } from '../../../src/ingest/credits.ts'
import { dailyTerms } from '../../../src/ingest/daily.ts'
import { createCatalogue, input } from '../../fixtures/catalogue.ts'
import { at, createRequest } from '../../fixtures/home.ts'
import { type DailyFixture, dailyFixtures, dailyOffer } from '../../fixtures/offers/daily.ts'
import { fourFree } from '../../fixtures/offers/flow.ts'
import { area } from '../../fixtures/tariff.ts'
import { onlyChargingVersion } from '../../helpers/comparison.ts'

const batteryOnly = { solar: false, battery: true, usableKWh: 32 }

for (const fixture of Object.values(dailyFixtures)) {
  const { endpoint, planId } = fixture
  describe(planId + ' daily general-use window', () => {
    for (const [day, date] of [
      ['monday', '2027-06-14'],
      ['saturday', '2027-06-12'],
    ] as const) {
      it(day + ' heating leaves 3.9 kWh for charging despite 6 kWh of unused tier', () => {
        const catalogue = createCatalogue(dailyOffer(fixture))
        const result = compareHome(catalogue, createRequest({ home: batteryOnly }))
        const row = onlyChargingVersion(result)
        const example = row.datedExamples[day]
        const aest = ['covau', 'sumo-power', 'tango'].includes(endpoint)

        assert.equal(example.date, date)
        assert.equal(example.status, 'indicative')
        assert.equal(row.facts.freeWindow.clock, aest ? 'AEST' : 'LOCAL')
        assert.equal(result.assumptions.localHours, !aest)
        assert.equal(example.from, '12:00')
        assert.equal(example.until, '15:00')
        assert.equal(example.middayKW, 4.7)
        assert.equal(example.assumption, 'shared-daily-house-first')
        assert.equal(example.assumedDailyKWh, 24)
        assert.equal(example.houseKWh, '14.1')
        assert.equal(example.outsideHouseKWh, '4.7')
        assert.equal(example.physicalInputKWh, '3.9')
        assert.equal(example.firstHouseKWh, '14.1')
        assert.equal(example.firstChargeKWh, '3.9')
        assert.equal(example.deliveredFromChargeKWh, '3.51975')
        assert.equal(example.unusedKWh, '6')
      })
    }
  })
}

describe('Two daily revisions at one endpoint', () => {
  const general = {
    ...dailyFixtures.globird,
    planId: 'TEST1@EME',
    lastUpdated: '2026-07-01T01:00:00Z',
    start: '2026-07-01',
    end: '2027-06-12',
    blocks: 0,
  }
  const controlled = {
    ...dailyFixtures.globird,
    planId: 'TEST2@EME',
    lastUpdated: '2026-07-02T01:00:00Z',
    start: '2026-07-02',
    end: '2027-06-30',
    blocks: 1,
  }
  // Project the reduced evidence without adding these identities to the catalogue.
  function facts(fixture: DailyFixture) {
    const { capture, selection } = input(dailyOffer(fixture))
    const observation = observe(capture, area)
    return {
      ...observation.scope,
      ...observation.availability,
      ...dailyTerms(observation, selection.controlledLoad),
    }
  }
  const first = {
    offerType: 'STANDING',
    endpoint: 'globird',
    planId: 'TEST1@EME',
    lastUpdated: '2026-07-01T01:00:00Z',
    effectiveFrom: '2026-07-01T00:00:00.000Z',
    effectiveTo: '2027-06-12T00:00:00.000Z',
    controlledLoadTypes: [],
    meterTypes: ['Type 4'],
    clock: 'LOCAL',
    season: { from: '07-01', through: '06-30' },
    tail: '0.178756',
    checks: ['type-4-meter'],
  } as const
  const second = {
    ...first,
    planId: 'TEST2@EME',
    lastUpdated: '2026-07-02T01:00:00Z',
    effectiveFrom: '2026-07-02T00:00:00.000Z',
    effectiveTo: '2027-06-30T00:00:00.000Z',
    controlledLoadTypes: ['singleRate'],
    checks: ['network-tariff', 'offer-end'],
  } as const

  for (const order of [
    [first, second],
    [second, first],
  ] as const) {
    it('keeps each circuit’s dates and checks with ' + order[0].planId + ' first', () => {
      const lookup = createDailyLookup(order)
      assert.deepEqual(lookup(facts(general))?.checks, ['type-4-meter'])
      assert.deepEqual(lookup(facts(controlled))?.checks, ['network-tariff', 'offer-end'])
      assert.equal(lookup(facts({ ...general, end: controlled.end })), undefined)
      assert.equal(lookup(facts({ ...controlled, blocks: 0 })), undefined)
    })
  }

  it('distinguishes two updates of the same full plan ID', () => {
    const revised = { ...second, planId: first.planId }
    const lookup = createDailyLookup([first, revised])
    assert.deepEqual(lookup(facts(general))?.checks, ['type-4-meter'])
    assert.deepEqual(lookup(facts({ ...controlled, planId: first.planId }))?.checks, [
      'network-tariff',
      'offer-end',
    ])
  })

  it('requires the endpoint, full ID and update even when all terms match', () => {
    const lookup = createDailyLookup([first, second])
    const v = facts(general)
    assert.equal(lookup({ ...v, endpoint: 'alinta' }), undefined)
    assert.equal(lookup({ ...v, planId: second.planId }), undefined)
    assert.equal(lookup({ ...v, lastUpdated: second.lastUpdated }), undefined)
    assert.equal(lookup({ ...v, controlledLoad: true }), undefined)
  })

  it('rejects duplicate identity before a circuit difference can break the tie', () => {
    const lookup = createDailyLookup([first, { ...first, controlledLoadTypes: ['singleRate'] }])
    assert.equal(lookup(facts(general)), undefined)
  })

  it('keeps both synthetic revisions outside the shipped catalogue', () => {
    for (const fixture of [general, controlled])
      assert.throws(() => createCatalogue(dailyOffer(fixture)), /Invalid input/)
  })
})

describe('Lumo primary-load reviews', () => {
  const tu = dailyFixtures.lumo
  const sr = dailyFixtures.lumoSR

  for (const [target, source] of [
    [dailyFixtures.lumoSRCL, sr],
    [dailyFixtures.lumoTUCL, dailyFixtures.lumoSRCL],
  ] as const) {
    it('holds only ' + target.planId + ' with a borrowed review for identical wording', () => {
      const crossed = dailyOffer(target)
      crossed.selection.primaryLoadSha256 = source.primaryLoadSha256
      const request = createRequest({ home: batteryOnly })
      const neighbours = [tu, sr, dailyFixtures.lumoSRCL, dailyFixtures.lumoTUCL]
        .filter((fixture) => fixture !== target)
        .map(dailyOffer)
      const before = compareHome(createCatalogue(...neighbours), request)
      const result = compareHome(createCatalogue(crossed, ...neighbours), request)

      for (const [key, row] of Object.entries(before.versions))
        assert.deepEqual(result.versions[key], row)
      const row = Object.values(result.versions).find((r) => r.facts.planId === target.planId)
      assert.ok(row && 'datedExamples' in row && row.exampleKind === 'charging')
      assert.ok(row.checks.includes('controlled-load'))
      const { monday } = row.datedExamples
      assert.equal(monday.status, 'held')
      assert.equal(monday.reason, 'shared-daily-tier')
      assert.ok('physicalInputKWh' in monday)
      assert.equal(monday.physicalInputKWh, '3.9')
      assert.ok(!('firstChargeKWh' in monday))
    })
  }

  it('rejects a published TUCL row with the single-rate block count', () => {
    const catalogue = createCatalogue(dailyOffer(dailyFixtures.lumoTUCL))
    const row = catalogue.versions[0]!
    assert.equal(row.family, 'daily-24kWh')
    row.controlledLoadBlocks = 1
    assert.throws(() => compareHome(catalogue, createRequest()), /Invalid input/)
  })

  it('keeps the reviewed split across an unrelated change to the capture', () => {
    const offer = dailyOffer(tu)
    offer.displayName = 'Renamed example'
    const result = compareHome(createCatalogue(offer), createRequest({ home: batteryOnly }))
    const { monday } = onlyChargingVersion(result).datedExamples
    assert.equal(monday.status, 'indicative')
    assert.equal(monday.firstChargeKWh, '3.9')
  })

  it('rejects a primary load review attached to a different product', () => {
    const offer = dailyOffer(dailyFixtures.covau)
    offer.selection.primaryLoadSha256 = tu.primaryLoadSha256
    assert.throws(() => createCatalogue(offer), /Unexpected primary load review/)
  })

  for (const [first, second] of [
    [tu, sr],
    [sr, tu],
  ] as const) {
    it('isolates a missing SR incentive with ' + first.planId + ' first', () => {
      const original = dailyOffer(tu)
      const missing = dailyOffer(sr)
      missing.electricityContract.incentives = []
      const offers = first === tu ? [original, missing] : [missing, original]
      const request = createRequest({ home: batteryOnly })

      const result = compareHome(createCatalogue(...offers), request)
      const prior = onlyChargingVersion(compareHome(createCatalogue(original), request))
      assert.equal(prior.facts.planId, 'LUM1116702SRE3@EME')
      assert.equal(prior.facts.lastUpdated, '2026-12-14T14:05:26.023Z')
      assert.equal(prior.datedExamples.monday.status, 'indicative')
      assert.deepEqual(result.versions[prior.facts.key], prior)

      const other = Object.values(result.versions).find(
        (r) => r.facts.planId === 'LUM1116704SRE3@EME',
      )
      assert.ok(other && 'datedExamples' in other && other.exampleKind === 'charging')
      assert.equal(other.facts.lastUpdated, '2026-12-14T14:05:26.573Z')
      assert.notEqual(other.facts.key, prior.facts.key)
      const { monday } = other.datedExamples
      assert.equal(monday.status, 'held')
      assert.equal(monday.reason, 'shared-daily-tier')
    })

    it('rejects ' + first.planId + ' with the other reference’s update', () => {
      const crossed = dailyOffer({ ...first, lastUpdated: second.lastUpdated })
      assert.throws(() => createCatalogue(crossed), /Invalid input/)
    })
  }
})

for (const { general, controlled, plainId, controlledId, plainUpdate, controlledUpdate } of [
  {
    general: dailyFixtures.firstEnergyGeneral,
    controlled: dailyFixtures.firstEnergyControlled,
    plainId: '1ST1123336SRE1@EME',
    controlledId: '1ST1166240SRE1@EME',
    plainUpdate: '2026-06-30T14:06:55.093Z',
    controlledUpdate: '2026-09-08T05:03:22.533Z',
  },
  {
    general: dailyFixtures.alintaGeneral,
    controlled: dailyFixtures.alinta,
    plainId: 'ALI1138360SRE2@EME',
    controlledId: 'ALI1138361SRE2@EME',
    plainUpdate: '2026-07-09T05:07:16.348Z',
    controlledUpdate: '2026-07-09T05:07:16.178Z',
  },
  {
    general: dailyFixtures.covau,
    controlled: dailyFixtures.covauControlled,
    plainId: 'COV1117999SRE1@EME',
    controlledId: 'COV1165753SRE1@EME',
    plainUpdate: '2026-06-30T14:06:51.067Z',
    controlledUpdate: '2026-09-08T14:05:21.644Z',
  },
  {
    general: dailyFixtures.diamondGeneral,
    controlled: dailyFixtures.diamondControlled,
    plainId: 'DIA1122061SRE2@EME',
    controlledId: 'DIA1122062SRE2@EME',
    plainUpdate: '2026-08-07T03:51:07.057Z',
    controlledUpdate: '2026-08-07T03:51:07.082Z',
  },
  {
    general: dailyFixtures.energyAustraliaGeneral,
    controlled: dailyFixtures.energyAustraliaControlled,
    plainId: 'ENE1147744SRE3@EME',
    controlledId: 'ENE1147745SRE3@EME',
    plainUpdate: '2026-09-30T14:07:41.315Z',
    controlledUpdate: '2026-09-30T14:07:40.874Z',
  },
  {
    general: dailyFixtures.globirdGeneral,
    controlled: dailyFixtures.globird,
    plainId: 'GLO1128316SRE2@EME',
    controlledId: 'GLO1128317SRE2@EME',
    plainUpdate: '2026-07-03T07:56:30.474Z',
    controlledUpdate: '2026-07-03T07:56:30.462Z',
  },
  {
    general: dailyFixtures.lumoSR,
    controlled: dailyFixtures.lumoSRCL,
    plainId: 'LUM1116704SRE3@EME',
    controlledId: 'LUM1116703SRE3@EME',
    plainUpdate: '2026-12-14T14:05:26.573Z',
    controlledUpdate: '2026-12-14T14:05:25.554Z',
  },
  {
    general: dailyFixtures.lumo,
    controlled: dailyFixtures.lumoTUCL,
    plainId: 'LUM1116702SRE3@EME',
    controlledId: 'LUM1116705SRE3@EME',
    plainUpdate: '2026-12-14T14:05:26.023Z',
    controlledUpdate: '2026-12-14T14:05:25.806Z',
  },
  {
    general: dailyFixtures.powershopGeneral,
    controlled: dailyFixtures.powershop,
    plainId: 'PSH1221614SRE1@EME',
    controlledId: 'PSH1221650SRE1@EME',
    plainUpdate: '2026-12-09T14:05:24.322Z',
    controlledUpdate: '2026-12-09T14:05:25.109Z',
  },
  {
    general: dailyFixtures.redSR,
    controlled: dailyFixtures.redSRCL,
    plainId: 'RED1116698SRE3@EME',
    controlledId: 'RED1116700SRE3@EME',
    plainUpdate: '2026-12-14T14:05:46.845Z',
    controlledUpdate: '2026-12-14T14:05:46.864Z',
  },
  {
    general: dailyFixtures.redTU,
    controlled: dailyFixtures.redTUCL,
    plainId: 'RED1116701SRE3@EME',
    controlledId: 'RED1116699SRE3@EME',
    plainUpdate: '2026-12-14T14:05:46.874Z',
    controlledUpdate: '2026-12-14T14:05:46.819Z',
  },
  {
    general: dailyFixtures.sumoGeneral,
    controlled: dailyFixtures.sumoControlled,
    plainId: 'SUM1125533SRE3@EME',
    controlledId: 'SUM1125536SRE4@EME',
    plainUpdate: '2026-11-18T06:07:50.206Z',
    controlledUpdate: '2026-11-18T06:07:50.540Z',
  },
  {
    general: dailyFixtures.tangoGeneral,
    controlled: dailyFixtures.tangoControlled,
    plainId: 'TAN1128312SRE2@EME',
    controlledId: 'TAN1128313SRE2@EME',
    plainUpdate: '2026-09-30T14:06:49.659Z',
    controlledUpdate: '2026-09-30T14:06:48.548Z',
  },
]) {
  describe(plainId + ' and ' + controlledId + ' circuit checks', () => {
    for (const [first, second] of [
      [general, controlled],
      [controlled, general],
    ] as const) {
      it('shares the refill but isolates the circuit check with ' + first.planId + ' first', () => {
        const catalogue = createCatalogue(dailyOffer(first), dailyOffer(second))
        const result = compareHome(catalogue, createRequest({ home: batteryOnly }))
        const rows = Object.values(result.versions)
        const plain = rows.find((r) => r.facts.planId === plainId)
        const ctl = rows.find((r) => r.facts.planId === controlledId)

        assert.ok(plain && 'datedExamples' in plain && plain.exampleKind === 'charging')
        assert.ok(ctl && 'datedExamples' in ctl && ctl.exampleKind === 'charging')
        assert.equal(plain.facts.lastUpdated, plainUpdate)
        assert.equal(ctl.facts.lastUpdated, controlledUpdate)
        assert.equal(plain.checks.includes('controlled-load'), false)
        assert.equal(ctl.checks.includes('controlled-load'), true)
        assert.deepEqual(plain.datedExamples, ctl.datedExamples)
      })

      it('rejects ' + first.planId + ' with the other version’s circuit', () => {
        const crossed = dailyOffer({ ...first, blocks: second.blocks })
        assert.throws(() => createCatalogue(crossed), /Invalid input/)
      })
    }
  })
}

describe('CovaU standing clock', () => {
  const general = dailyFixtures.covau
  const controlled = dailyFixtures.covauControlled

  it('admits the timed version from September and keeps June general use after its circuit dates end', () => {
    const catalogue = createCatalogue(dailyOffer(controlled))
    const compareAt = (at: string) =>
      compareHome(catalogue, createRequest({ at, home: { solarKW: 10, usableKWh: 32 } }))
    assert.deepEqual(compareAt('2026-09-08T23:59:59.999Z').versions, {})
    assert.equal(
      onlyChargingVersion(compareAt('2026-09-09T00:00:00Z')).facts.planId,
      'COV1165753SRE1@EME',
    )
    const row = onlyChargingVersion(compareAt('2027-06-12T00:00:00Z'))
    assert.ok(row.checks.includes('controlled-load-dates'))
    assert.equal(row.datedExamples.saturday.status, 'indicative')
    assert.equal(row.datedExamples.saturday.firstChargeKWh, '9.396398891967')
  })

  it('rejects a single extended circuit block even if the other two end in 2026', () => {
    const offer = dailyOffer(controlled)
    offer.electricityContract.controlledLoad![1]!.endDate = '2027-12-31'
    assert.throws(() => createCatalogue(offer), /Invalid input/)
  })

  it('requires an existing smart meter on the timed version', () => {
    const offer = dailyOffer(controlled)
    offer.electricityContract.eligibility = undefined
    assert.throws(() => createCatalogue(offer), /Unreviewed daily requirements/)
  })

  it('cannot borrow the general-use review for the timed circuit', () => {
    const offer = dailyOffer(controlled)
    offer.selection.solarSharerSha256 = general.solarSharerSha256
    const row = onlyChargingVersion(compareHome(createCatalogue(offer), createRequest()))
    const { monday } = row.datedExamples
    assert.equal(monday.status, 'held')
    assert.equal(monday.reason, 'unverified-hours')
    assert.ok(!('firstChargeKWh' in monday))
    assert.ok(row.checks.includes('controlled-load-dates'))
  })

  it('keeps the AEST listing but uses regulated local noon on both June days', () => {
    const offer = dailyOffer(general)
    const row = onlyChargingVersion(
      compareHome(createCatalogue(offer), createRequest({ home: batteryOnly })),
    )
    const { facts, consecutiveDays: pair } = row
    assert.equal(facts.family, 'daily-24kWh')
    assert.equal(facts.freeWindow.clock, 'AEST')
    assert.equal(facts.freeWindow.listedBlockKWh, 24)
    assert.equal(facts.freeWindow.assumption, null)
    assert.equal(facts.freeWindow.reviewedSolarSharer, true)
    assert.ok(pair && pair.status === 'indicative')
    assert.equal(pair.solarSharer.clock, 'LOCAL')
    assert.equal(pair.solarSharer.from, '12:00')
    assert.equal(pair.solarSharer.until, '15:00')
    assert.equal(pair.solarSharer.dailyKWh, 24)
    assert.equal(pair.totalDeliveredKWh, '7.0395')
  })

  for (const change of [
    'withdrawn review',
    'changed terms',
    'missing volume',
    'missing excess price',
  ]) {
    it('retains only the listed physical window after ' + change, () => {
      const offer = dailyOffer(general)
      if (change === 'withdrawn review') delete offer.selection.solarSharerSha256
      if (change === 'changed terms')
        offer.electricityContract.incentives = [{ description: 'Appliances only' }]
      if (change === 'missing volume')
        Reflect.deleteProperty(
          offer.electricityContract.tariffPeriod[0]!.timeOfUseRates[0]!.rates[0]!,
          'volume',
        )
      if (change === 'missing excess price')
        offer.electricityContract.tariffPeriod[0]!.timeOfUseRates[0]!.rates.pop()
      const row = onlyChargingVersion(
        compareHome(createCatalogue(offer), createRequest({ home: batteryOnly })),
      )
      assert.ok(row.checks.includes('solar-sharer-review'))
      assert.equal(row.checks.includes('missing-volume'), change === 'missing volume')
      assert.equal(row.checks.includes('missing-excess-price'), change === 'missing excess price')
      const day = row.datedExamples.saturday
      assert.equal(day.status, 'held')
      assert.equal(day.reason, 'unverified-hours')
      assert.ok('physicalInputKWh' in day)
      assert.equal(day.hoursBasis, 'listed-only')
      assert.equal(day.from, '11:30')
      assert.equal(day.until, '14:30')
      assert.equal(day.physicalInputKWh, '3.9')
      assert.equal(day.assumedDailyKWh, null)
      assert.ok(!('firstChargeKWh' in day))
      assert.equal(row.consecutiveDays?.status, 'held')
    })
  }
})

describe('Sumo standing clock', () => {
  const general = dailyFixtures.sumoGeneral
  const controlled = dailyFixtures.sumoControlled

  it('opens both revisions in November and keeps general use after the separate rates end', () => {
    const catalogue = createCatalogue(dailyOffer(general), dailyOffer(controlled))
    const count = (at: string) =>
      Object.keys(compareHome(catalogue, createRequest({ at })).versions).length
    assert.equal(count('2026-11-17T23:59:59.999Z'), 0)
    assert.equal(count('2026-11-18T00:00:00Z'), 2)
    assert.equal(count('2027-06-12T00:00:00Z'), 2)
  })

  it('keeps local noon as the listed AEST window moves across the April clock change', () => {
    const catalogue = createCatalogue(dailyOffer(controlled))
    const row = onlyChargingVersion(compareHome(catalogue, createRequest({ home: batteryOnly })))
    const { facts, consecutiveDays: pair } = row
    assert.equal(facts.family, 'daily-24kWh')
    assert.equal(facts.freeWindow.listedBlockKWh, 24)
    assert.ok(pair && pair.status === 'indicative')
    assert.equal(pair.solarSharer.clock, 'LOCAL')
    assert.equal(pair.solarSharer.dailyKWh, 24)
    assert.equal(pair.totalDeliveredKWh, '7.0395')
    for (const [date, from, until] of [
      ['2027-04-03', '12:30', '15:30'],
      ['2027-04-04', '11:30', '14:30'],
    ] as const) {
      assert.deepEqual(localWindow(facts, date, facts.freeWindow), { from, until })
      assert.deepEqual(localWindow(facts, date, pair.solarSharer), {
        from: '12:00',
        until: '15:00',
      })
    }
  })

  for (const fixture of [general, controlled]) {
    it('requires the existing smart meter on ' + fixture.planId, () => {
      const offer = dailyOffer(fixture)
      offer.electricityContract.eligibility = undefined
      assert.throws(() => createCatalogue(offer), /Unreviewed daily requirements/)
    })

    it('retains only the AEST physical window without the review for ' + fixture.planId, () => {
      const offer = dailyOffer(fixture)
      if (fixture === general) delete offer.selection.solarSharerSha256
      else offer.selection.solarSharerSha256 = general.solarSharerSha256
      const row = onlyChargingVersion(
        compareHome(createCatalogue(offer), createRequest({ home: batteryOnly })),
      )
      const { saturday } = row.datedExamples
      assert.equal(saturday.status, 'held')
      assert.equal(saturday.reason, 'unverified-hours')
      assert.ok('physicalInputKWh' in saturday)
      assert.equal(saturday.from, '11:30')
      assert.equal(saturday.until, '14:30')
      assert.equal(saturday.assumedDailyKWh, null)
      assert.ok(!('firstChargeKWh' in saturday))
      assert.equal(row.consecutiveDays?.status, 'held')
    })
  }

  it('rejects replacing the source clock with the protected clock', () => {
    const offer = dailyOffer({ ...general, clock: 'LOCAL' })
    assert.throws(() => createCatalogue(offer), /Invalid input/)
  })
})

describe('Tango standing access and local adjustment', () => {
  const general = dailyFixtures.tangoGeneral
  const controlled = dailyFixtures.tangoControlled

  it('opens both October revisions together and keeps the general offer after the circuit dates', () => {
    const catalogue = createCatalogue(dailyOffer(general), dailyOffer(controlled))
    const count = (at: string) =>
      Object.keys(compareHome(catalogue, createRequest({ at })).versions).length
    assert.equal(count('2026-09-30T23:59:59.999Z'), 0)
    assert.equal(count('2026-10-01T00:00:00Z'), 2)
    assert.equal(count('2027-06-12T00:00:00Z'), 2)
  })

  it('uses local noon for both days without assuming opt-in or a right to charge', () => {
    const catalogue = createCatalogue(dailyOffer(controlled))
    const row = onlyChargingVersion(
      compareHome(catalogue, createRequest({ home: batteryOnly, gridCharging: 'decline' })),
    )
    const { facts, consecutiveDays: pair } = row
    assert.equal(facts.family, 'daily-24kWh')
    assert.equal(facts.freeWindow.clock, 'AEST')
    assert.equal(facts.freeWindow.listedBlockKWh, 24)
    assert.equal(row.eligibility, 'needs-confirmation')
    assert.ok(row.checks.includes('solar-sharer-opt-in'))
    assert.ok(pair && pair.status === 'indicative')
    assert.equal(pair.solarSharer.clock, 'LOCAL')
    assert.equal(pair.solarSharer.from, '12:00')
    assert.equal(pair.solarSharer.until, '15:00')
    assert.equal(pair.solarSharer.dailyKWh, 24)
    assert.equal(pair.second.firstHouseKWh, '14.1')
    assert.equal(pair.totalChargeKWh, '0')
  })

  for (const change of ['changed eligibility', 'missing access review', 'smart meter alone']) {
    it('rejects ' + change + ' even with a matching full-detail digest', () => {
      const offer = dailyOffer(general)
      if (change === 'changed eligibility')
        Object.assign(offer.electricityContract.eligibility![0]!, { information: 'Members only' })
      if (change === 'missing access review') delete offer.selection.accessReview
      if (change === 'smart meter alone')
        offer.electricityContract.eligibility = [{ type: 'EXISTING_SMART_METER' }]
      const entry = input(offer)
      entry.selection.solarSharerSha256 = entry.capture.sha256
      assert.throws(() => buildCatalogue(at, [entry], []), /Unreviewed access conditions/)
    })
  }

  for (const change of ['changed adjustment wording', 'borrowed general review']) {
    it('retains the listed June window without a free split after ' + change, () => {
      const offer = dailyOffer(controlled)
      if (change === 'changed adjustment wording')
        offer.electricityContract.additionalFeeInformation = 'Times stay on AEST all year.'
      else offer.selection.solarSharerSha256 = general.solarSharerSha256
      const row = onlyChargingVersion(
        compareHome(createCatalogue(offer), createRequest({ home: batteryOnly })),
      )
      assert.ok(row.checks.includes('solar-sharer-review'))
      assert.ok(row.checks.includes('controlled-load-dates'))
      const { saturday } = row.datedExamples
      assert.equal(saturday.status, 'held')
      assert.equal(saturday.reason, 'unverified-hours')
      assert.ok('physicalInputKWh' in saturday)
      assert.equal(saturday.from, '11:30')
      assert.equal(saturday.until, '14:30')
      assert.equal(saturday.physicalInputKWh, '3.9')
      assert.equal(saturday.assumedDailyKWh, null)
      assert.ok(!('firstChargeKWh' in saturday))
      assert.equal(row.consecutiveDays?.status, 'held')
    })
  }
})

describe('Flow Power standing offer', () => {
  const standing = dailyFixtures.flowStanding

  it('opens the published timer in October alongside adjusted 4Free purchases', () => {
    const catalogue = createCatalogue(dailyOffer(standing), fourFree())
    const before = compareHome(catalogue, createRequest({ at: '2026-09-30T23:59:59.999Z' }))
    assert.deepEqual(before.versions, {})
    const result = compareHome(catalogue, createRequest({ at: '2026-10-01T00:00:00Z' }))
    const rows = Object.values(result.versions)
    const daily = rows.find((r) => r.facts.planId === 'FP11199353SRE1@EME')
    const market = rows.find((r) => r.facts.planId === 'FP11199378MRE1@EME')
    assert.ok(daily && 'consecutiveDays' in daily)
    assert.equal(daily.consecutiveDays?.status, 'indicative')
    assert.equal(
      daily.consecutiveDays.solarSharer.retailerBatteryCharging,
      'included-in-primary-load',
    )
    assert.equal(daily.gridPermission, 'unknown')
    assert.ok(market && !('datedExamples' in market) && !('status' in market))
    assert.deepEqual(market.summer.netAUD, { status: 'held', reasons: ['adjusted-imports'] })
  })

  it('holds the split and battery statement if the fixed terms change', () => {
    const offer = dailyOffer(standing)
    offer.electricityContract.isFixed = false
    const row = onlyChargingVersion(compareHome(createCatalogue(offer), createRequest()))
    assert.equal(row.datedExamples.saturday.status, 'held')
    assert.equal(row.consecutiveDays?.status, 'held')
    assert.ok(!('solarSharer' in row.consecutiveDays))
  })

  it('rejects moving either Flow class into the other pricing model', () => {
    const adjusted = fourFree()
    adjusted.selection.family = 'daily-24kWh'
    assert.throws(() => createCatalogue(adjusted), /Unreviewed product/)
    const offer = dailyOffer(standing)
    offer.selection.family = 'happy-hour'
    assert.throws(() => createCatalogue(offer), /Unreviewed product/)
  })
})

describe('Diamond standing offers', () => {
  const general = dailyFixtures.diamondGeneral
  const controlled = dailyFixtures.diamondControlled

  it('admits both August revisions up to the exclusive July expiry', () => {
    const catalogue = createCatalogue(dailyOffer(general), dailyOffer(controlled))
    const count = (at: string) =>
      Object.keys(compareHome(catalogue, createRequest({ at })).versions).length
    assert.equal(count('2026-08-06T23:59:59.999Z'), 0)
    assert.equal(count('2026-08-07T00:00:00Z'), 2)
    assert.equal(count('2027-06-30T23:59:59.999Z'), 2)
    assert.equal(count('2027-07-01T00:00:00Z'), 0)
  })

  it('uses the protected SA noon window on both days despite the 11 am rate sheet', () => {
    const catalogue = createCatalogue(dailyOffer(controlled))
    const row = onlyChargingVersion(compareHome(catalogue, createRequest({ home: batteryOnly })))
    const { facts, consecutiveDays: pair } = row
    assert.equal(facts.family, 'daily-24kWh')
    assert.equal(facts.freeWindow.listedBlockKWh, 24)
    assert.equal(facts.freeWindow.assumption, null)
    assert.ok(pair && pair.status === 'indicative')
    assert.equal(pair.solarSharer.clock, 'LOCAL')
    assert.equal(pair.solarSharer.from, '12:00')
    assert.equal(pair.solarSharer.until, '15:00')
    assert.equal(pair.solarSharer.retailerDailyKWh, 24)
    assert.equal(pair.totalChargeKWh, '7.8')
  })

  for (const change of ['borrowed review', 'changed terms', 'missing volume']) {
    it('keeps the physical window and explains a held allowance after ' + change, () => {
      const offer = dailyOffer(controlled)
      if (change === 'borrowed review')
        offer.selection.solarSharerSha256 = general.solarSharerSha256
      if (change === 'changed terms')
        offer.electricityContract.incentives = [{ description: 'Appliances only' }]
      if (change === 'missing volume')
        Reflect.deleteProperty(
          offer.electricityContract.tariffPeriod[0]!.timeOfUseRates[0]!.rates[0]!,
          'volume',
        )
      const row = onlyChargingVersion(
        compareHome(createCatalogue(offer), createRequest({ home: batteryOnly })),
      )
      assert.ok(row.checks.includes('solar-sharer-review'))
      const { saturday } = row.datedExamples
      assert.equal(saturday.status, 'held')
      assert.equal(
        saturday.reason,
        change === 'missing volume' ? 'missing-volume' : 'unverified-allowance',
      )
      assert.ok('physicalInputKWh' in saturday)
      assert.equal(saturday.physicalInputKWh, '3.9')
      assert.ok(!('firstChargeKWh' in saturday))
      assert.equal(row.consecutiveDays?.status, 'held')
    })
  }

  it('rejects a different meter order in a published revision', () => {
    const catalogue = createCatalogue(dailyOffer(general))
    const row = catalogue.versions[0]!
    assert.equal(row.family, 'daily-24kWh')
    row.meterTypes = ['Type 4', 'Type 4a', 'Type 5']
    assert.throws(() => compareHome(catalogue, createRequest()), /Invalid input/)
  })

  it('keeps a Diamond market offer outside the standing review', () => {
    const offer = dailyOffer(general)
    offer.type = 'MARKET'
    assert.throws(() => createCatalogue(offer), /Unreviewed product/)
  })
})

describe('EnergyAustralia standing offers', () => {
  const general = dailyFixtures.energyAustraliaGeneral
  const controlled = dailyFixtures.energyAustraliaControlled

  it('opens both offers at the October boundary', () => {
    const catalogue = createCatalogue(dailyOffer(general), dailyOffer(controlled))
    const before = compareHome(catalogue, createRequest({ at: '2026-09-30T23:59:59.999Z' }))
    const start = compareHome(catalogue, createRequest({ at: '2026-10-01T00:00:00Z' }))
    assert.deepEqual(before.versions, {})
    assert.equal(Object.keys(start.versions).length, 2)
  })

  it('rejects loss of the smart-meter condition even with the same meter list', () => {
    const changed = dailyOffer(general)
    changed.electricityContract.eligibility = undefined
    assert.throws(() => createCatalogue(changed), /Unreviewed daily requirements/)
  })

  it('keeps the bill average separate from the daily guarantee without joining a VPP', () => {
    const catalogue = createCatalogue(dailyOffer(controlled))
    const request = createRequest({
      home: batteryOnly,
      vpp: 'decline',
      retailerControl: 'decline',
    })
    const row = onlyChargingVersion(compareHome(catalogue, request))
    const { saturday } = row.datedExamples
    const pair = row.consecutiveDays
    assert.equal(saturday.status, 'indicative')
    assert.ok(pair && pair.status === 'indicative')
    assert.deepEqual(saturday.solarSharer, {
      basis: 'solar-sharer-2026-27',
      clock: 'LOCAL',
      from: '12:00',
      until: '15:00',
      minimumDailyKWh: 24,
      retailerDailyKWh: null,
      billingPeriodAverageKWhPerDay: 24,
      dailyKWh: 24,
    })
    assert.deepEqual(pair.solarSharer, saturday.solarSharer)
    assert.equal(pair.first.unusedKWh, '6')
    assert.equal(pair.second.unusedKWh, '6')
    assert.equal(pair.totalChargeKWh, '7.8')
    assert.equal(row.gridPermission, 'unknown')
    assert.deepEqual(row.exclusions, [])
  })

  for (const change of ['removed incentive', 'new restriction', 'borrowed review']) {
    it('withholds the split and averaging benefit after ' + change, () => {
      const offer = dailyOffer(general)
      if (change === 'removed incentive') offer.electricityContract.incentives = undefined
      if (change === 'new restriction')
        offer.electricityContract.incentives![0]!.description += ' No battery charging.'
      if (change === 'borrowed review')
        offer.selection.solarSharerSha256 = controlled.solarSharerSha256

      const row = onlyChargingVersion(
        compareHome(createCatalogue(offer), createRequest({ home: batteryOnly })),
      )
      assert.ok(row.checks.includes('solar-sharer-review'))
      const { saturday } = row.datedExamples
      assert.equal(saturday.status, 'held')
      assert.equal(saturday.reason, 'unverified-allowance')
      assert.ok('physicalInputKWh' in saturday)
      assert.equal(saturday.physicalInputKWh, '3.9')
      assert.ok(!('solarSharer' in saturday))
      assert.ok(!('firstChargeKWh' in saturday))
      assert.equal(row.consecutiveDays?.status, 'held')
    })
  }
})

describe('Red Energy primary load', () => {
  const { redSR, redTU, redSRCL, redTUCL } = dailyFixtures

  it('keeps both general references from 15 December even though the timer is identical', () => {
    const catalogue = createCatalogue(dailyOffer(redSR), dailyOffer(redTU))
    const before = compareHome(catalogue, createRequest({ at: '2026-12-14T23:59:59.999Z' }))
    const start = compareHome(catalogue, createRequest({ at: '2026-12-15T00:00:00Z' }))
    assert.deepEqual(before.versions, {})
    const rows = Object.values(start.versions)
    assert.deepEqual(rows.map((r) => r.facts.planId).sort(), [
      'RED1116698SRE3@EME',
      'RED1116701SRE3@EME',
    ])
    for (const row of rows) {
      assert.ok('datedExamples' in row && row.exampleKind === 'charging')
      const { saturday } = row.datedExamples
      assert.equal(saturday.status, 'indicative')
      assert.equal(saturday.solarSharer?.retailerBatteryCharging, 'included-in-primary-load')
      assert.equal(saturday.firstChargeKWh, '9.396398891967')
      assert.equal(saturday.permission, 'unknown')
    }
  })

  it('keeps the retailer benefit visible when the owner declines charging', () => {
    const catalogue = createCatalogue(dailyOffer(redTUCL))
    const request = createRequest({ home: batteryOnly, gridCharging: 'decline' })
    const row = onlyChargingVersion(compareHome(catalogue, request))
    const pair = row.consecutiveDays
    assert.ok(pair && pair.status === 'indicative')
    assert.equal(pair.solarSharer.retailerBatteryCharging, 'included-in-primary-load')
    assert.equal(pair.totalChargeKWh, '0')
    assert.equal(pair.second.firstHouseKWh, '14.1')
    assert.equal(pair.second.unusedKWh, '9.9')
    assert.equal(row.gridPermission, 'unknown')
    assert.equal(row.storedExportPermission, 'unknown')
  })

  for (const change of ['crossed reviews', 'changed incentive', 'missing review']) {
    it('holds the split and battery statement after ' + change, () => {
      const offer = dailyOffer(redSRCL)
      if (change === 'crossed reviews') offer.selection.solarSharerSha256 = redSR.solarSharerSha256
      if (change === 'changed incentive')
        offer.electricityContract.incentives![0]!.description += ' Batteries excluded.'
      if (change === 'missing review') delete offer.selection.solarSharerSha256
      const row = onlyChargingVersion(
        compareHome(
          createCatalogue(offer),
          createRequest({ home: batteryOnly, gridCharging: 'allow' }),
        ),
      )
      const { monday } = row.datedExamples
      assert.equal(monday.status, 'held')
      assert.equal(monday.reason, 'unverified-allowance')
      assert.ok('physicalInputKWh' in monday)
      assert.equal(monday.physicalInputKWh, '3.9')
      assert.ok(!('firstChargeKWh' in monday))
      assert.ok(!('solarSharer' in monday))
      assert.equal(row.consecutiveDays?.status, 'held')
    })
  }

  it('cannot substitute the Lumo primary-load review', () => {
    const offer = dailyOffer(redSR)
    offer.selection.primaryLoadSha256 = dailyFixtures.lumoSR.primaryLoadSha256
    assert.throws(() => createCatalogue(offer), /Unexpected primary load review/)
  })

  it('rejects the TU update on SR even with identical general-use terms', () => {
    const crossed = dailyOffer({ ...redSR, lastUpdated: redTU.lastUpdated })
    assert.throws(() => createCatalogue(crossed), /Unexpected Solar Sharer review/)
  })

  it('rejects an injected battery benefit on the otherwise similar Lumo schedule', () => {
    const catalogue = createCatalogue(dailyOffer(dailyFixtures.lumoSR))
    const row = catalogue.versions[0]!
    assert.equal(row.family, 'daily-24kWh')
    Object.assign(row.freeWindow, { retailerBatteryCharging: 'included-in-primary-load' })
    assert.throws(
      () => compareHome(catalogue, createRequest()),
      /Unrecognized key.*retailerBatteryCharging/,
    )
  })

  it('rejects one timed block carrying the single-rate start date', () => {
    const offer = dailyOffer(redTUCL)
    offer.electricityContract.controlledLoad![1]!.startDate = '2024-10-31'
    assert.throws(() => createCatalogue(offer), /Invalid input/)
  })
})

describe('1st Energy standing offers', () => {
  const general = dailyFixtures.firstEnergyGeneral
  const controlled = dailyFixtures.firstEnergyControlled

  it('adds the separate circuit in September and keeps its 2026 dates off general use', () => {
    const offer = dailyOffer(controlled)
    const catalogue = createCatalogue(offer, dailyOffer(general))
    const idsAt = (at: string) =>
      Object.values(compareHome(catalogue, createRequest({ at })).versions)
        .map((row) => row.facts.planId)
        .sort()

    assert.deepEqual(idsAt('2026-06-30T23:59:59.999Z'), [])
    assert.deepEqual(idsAt('2026-07-01T00:00:00Z'), ['1ST1123336SRE1@EME'])
    assert.deepEqual(idsAt('2026-09-07T23:59:59.999Z'), ['1ST1123336SRE1@EME'])
    const both = ['1ST1123336SRE1@EME', '1ST1166240SRE1@EME']
    assert.deepEqual(idsAt('2026-09-08T00:00:00Z'), both)
    assert.deepEqual(idsAt('2027-06-12T00:00:00Z'), both)
  })

  it('rejects a new eligibility condition even with a matching meter list', () => {
    const offer = dailyOffer(general)
    offer.electricityContract.eligibility = [{ type: 'EXISTING_SMART_METER' }]
    assert.throws(() => createCatalogue(offer), /Unreviewed daily requirements/)
  })

  it('keeps the refill when two feed-in entries cannot establish a flat credit', () => {
    const offer = dailyOffer(general)
    const credit = (volume: number, unitPrice: string) => ({
      payerType: 'RETAILER',
      scheme: 'OTHER',
      tariffUType: 'singleTariff',
      singleTariff: { period: 'P1Y', rates: [{ measureUnit: 'KWH', volume, unitPrice }] },
    })
    Object.assign(offer.electricityContract, {
      solarFeedInTariff: [credit(5, '0.01'), credit(0, '0.001')],
    })
    const result = compareHome(createCatalogue(offer), createRequest())
    const row = onlyChargingVersion(result)

    assert.deepEqual(row.facts.retailer, { basis: 'unresolved', reason: 'ambiguous-retailer' })
    const { monday } = row.datedExamples
    assert.equal(monday.status, 'indicative')
    assert.equal(monday.firstChargeKWh, '9.396398891967')
  })

  it('retains the physical limit but holds sharing if an incentive appears', () => {
    const offer = dailyOffer(controlled)
    offer.electricityContract.incentives = [{ description: 'Appliances only' }]
    const result = compareHome(createCatalogue(offer), createRequest({ home: batteryOnly }))
    const { saturday } = onlyChargingVersion(result).datedExamples

    assert.equal(saturday.status, 'held')
    assert.equal(saturday.reason, 'shared-daily-tier')
    assert.ok('physicalInputKWh' in saturday)
    assert.equal(saturday.physicalInputKWh, '3.9')
    assert.ok(!('firstChargeKWh' in saturday))
  })
})

describe('Daily access and limits', () => {
  it('keeps meter lists, separate circuits, prices and conditions with their revisions', () => {
    const catalogue = createCatalogue(...Object.values(dailyFixtures).map(dailyOffer))
    const result = compareHome(
      catalogue,
      createRequest({ home: batteryOnly, gridCharging: 'allow' }),
    )
    const meters = ['Type 4', 'Type 4a']
    const withFive = [...meters, 'Type 5']
    const diamondMeters = ['Type 4', 'Type 5', 'Type 4a']
    const diamondChecks = ['smart-meter', 'network-tariff', 'offer-end', 'free-window-hours']
    const energyAustraliaChecks = [
      'smart-meter',
      'network-tariff',
      'billing-period-average',
      'power-response-events',
      'greenpower',
      'feed-in-eligibility',
      'government-eligibility',
      'scheme-combination',
    ]
    const sumoChecks = [
      'smart-meter',
      'fixed-aest',
      'meter-clock',
      'network-tariff',
      'feed-in-dates',
    ]
    const tangoChecks = [
      'smart-meter',
      'area-availability',
      'network-tariff',
      'fixed-aest',
      'meter-clock',
      'local-time-adjustment',
      'rate-units',
      'feed-in-eligibility',
      'government-eligibility',
      'scheme-combination',
    ]
    const redChecks = [
      'smart-meter',
      'meter-clock',
      'network-tariff',
      'primary-load',
      'reasonable-use',
      'market-benefits',
      'feed-in-eligibility',
      'government-eligibility',
      'scheme-combination',
    ]
    const expected = {
      'FP11199353SRE1@EME': [
        ['Type 4'],
        0,
        '0.17875636',
        ['type-4-meter', 'smart-meter', 'network-tariff', 'direct-debit', 'offer-end'],
      ],
      'TAN1128312SRE2@EME': [meters, 0, '0.178756', tangoChecks],
      'TAN1128313SRE2@EME': [meters, 1, '0.178756', [...tangoChecks, 'controlled-load-dates']],
      'SUM1125533SRE3@EME': [meters, 0, '0.1787', sumoChecks],
      'SUM1125536SRE4@EME': [meters, 3, '0.1787', [...sumoChecks, 'controlled-load-dates']],
      'RED1116698SRE3@EME': [meters, 0, '0.17875', redChecks],
      'RED1116701SRE3@EME': [meters, 0, '0.17875', redChecks],
      'RED1116700SRE3@EME': [meters, 1, '0.17875', redChecks],
      'RED1116699SRE3@EME': [meters, 3, '0.17875', redChecks],
      '1ST1123336SRE1@EME': [meters, 0, '0.17875', ['meter']],
      '1ST1166240SRE1@EME': [meters, 1, '0.17875', ['meter', 'controlled-load-dates']],
      'ALI1138360SRE2@EME': [
        withFive,
        0,
        '0.17876',
        ['smart-meter', 'network-tariff', 'contract', 'qualifications'],
      ],
      'ALI1138361SRE2@EME': [
        withFive,
        3,
        '0.17876',
        ['smart-meter', 'network-tariff', 'contract', 'qualifications'],
      ],
      'COV1117999SRE1@EME': [
        meters,
        0,
        '0.1787',
        ['smart-meter', 'fixed-aest', 'meter-clock', 'qualifications'],
      ],
      'COV1165753SRE1@EME': [
        meters,
        3,
        '0.1787',
        ['smart-meter', 'fixed-aest', 'meter-clock', 'qualifications', 'controlled-load-dates'],
      ],
      'DIA1122061SRE2@EME': [diamondMeters, 0, '0.178756', diamondChecks],
      'DIA1122062SRE2@EME': [diamondMeters, 1, '0.178756', diamondChecks],
      'ENE1147744SRE3@EME': [withFive, 0, '0.178756', energyAustraliaChecks],
      'ENE1147745SRE3@EME': [withFive, 3, '0.178756', energyAustraliaChecks],
      'FXP1125577SRE1@EME': [meters, 0, '0.17875636', ['meter', 'offer-end']],
      'GLO1128316SRE2@EME': [['Type 4'], 0, '0.178756', ['type-4-meter', 'offer-end']],
      'GLO1128317SRE2@EME': [['Type 4'], 1, '0.178756', ['type-4-meter', 'offer-end']],
      'LUM1116702SRE3@EME': [
        meters,
        0,
        '0.17875',
        ['meter', 'meter-clock', 'network-tariff', 'primary-load', 'reasonable-use'],
      ],
      'LUM1116703SRE3@EME': [
        meters,
        1,
        '0.17875',
        ['meter', 'meter-clock', 'network-tariff', 'primary-load', 'reasonable-use'],
      ],
      'LUM1116704SRE3@EME': [
        meters,
        0,
        '0.17875',
        ['meter', 'meter-clock', 'network-tariff', 'primary-load', 'reasonable-use'],
      ],
      'LUM1116705SRE3@EME': [
        meters,
        3,
        '0.17875',
        ['meter', 'meter-clock', 'network-tariff', 'primary-load', 'reasonable-use'],
      ],
      'PSH1221614SRE1@EME': [
        withFive,
        0,
        '0.178756',
        ['smart-meter', 'network-tariff', 'qualifications'],
      ],
      'PSH1221650SRE1@EME': [
        withFive,
        1,
        '0.178756',
        ['smart-meter', 'network-tariff', 'qualifications'],
      ],
    } as const
    assert.equal(Object.keys(result.versions).length, Object.keys(expected).length)
    assert.deepEqual(result.free4, { period: 'review', keys: [] })
    for (const [planId, [types, blocks, tail, checks]] of Object.entries(expected)) {
      const version = catalogue.versions.find((v) => v.planId === planId)
      assert.ok(version, planId)
      const row = result.versions[version.key]!
      assert.ok('datedExamples' in row)
      assert.equal(row.exampleKind, 'charging')
      const { facts } = row
      assert.equal(facts.family, 'daily-24kWh')
      assert.equal(facts.planId, planId)
      assert.deepEqual(facts.meterTypes, types)
      assert.equal(facts.controlledLoadBlocks, blocks)
      assert.equal(facts.controlledLoad, blocks > 0)
      const reviewed = [
        'covau',
        'diamond',
        'energyaustralia',
        'flow-power',
        'red-energy',
        'sumo-power',
        'tango',
      ].includes(facts.endpoint)
      assert.deepEqual(row.checks, [
        ...checks,
        'fees',
        'shared-free-window',
        'grid-charging',
        ...(blocks > 0 ? ['controlled-load'] : []),
        ...(reviewed ? ['solar-sharer-opt-in'] : []),
      ])
      const window = facts.freeWindow
      assert.equal(window.reviewedSolarSharer, reviewed ? true : undefined)
      assert.equal(window.circuit, 'general')
      assert.deepEqual(window.days, ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'])
      assert.equal(window.from, '12:00')
      assert.equal(window.until, '15:00')
      assert.equal(window.period, 'P1D')
      assert.equal(window.firstAUDPerKWh, '0.00')
      assert.equal(window.excessAUDPerKWh, tail)
      assert.equal(row.eligibility, 'needs-confirmation')
      assert.equal(row.gridPermission, 'unknown')
      assert.equal(row.storedExportPermission, 'unknown')
      const netAUD = { status: 'held', reasons: ['dated-window-only'] }
      assert.deepEqual(row.summer, { netAUD })
      assert.deepEqual(row.winter, { netAUD })
      assert.deepEqual(row.annualAUD, netAUD)
    }
    assert.doesNotMatch(
      JSON.stringify(result),
      /electricityContract|description|incentives|\/tariffPeriod|sha256|lowImport/,
    )
  })

  it('drops Flow Standing, Future X and both GloBird versions at their exclusive end', () => {
    const catalogue = createCatalogue(...Object.values(dailyFixtures).map(dailyOffer))
    const before = compareHome(catalogue, createRequest({ at: '2027-06-29T23:59:59.999Z' }))
    const end = compareHome(catalogue, createRequest({ at: '2027-06-30T00:00:00Z' }))
    assert.equal(Object.keys(before.versions).length, 28)
    assert.deepEqual(
      Object.values(end.versions)
        .map((r) => r.facts.planId)
        .sort(),
      [
        '1ST1123336SRE1@EME',
        '1ST1166240SRE1@EME',
        'ALI1138360SRE2@EME',
        'ALI1138361SRE2@EME',
        'COV1117999SRE1@EME',
        'COV1165753SRE1@EME',
        'DIA1122061SRE2@EME',
        'DIA1122062SRE2@EME',
        'ENE1147744SRE3@EME',
        'ENE1147745SRE3@EME',
        'LUM1116702SRE3@EME',
        'LUM1116703SRE3@EME',
        'LUM1116704SRE3@EME',
        'LUM1116705SRE3@EME',
        'PSH1221614SRE1@EME',
        'PSH1221650SRE1@EME',
        'RED1116698SRE3@EME',
        'RED1116699SRE3@EME',
        'RED1116700SRE3@EME',
        'RED1116701SRE3@EME',
        'SUM1125533SRE3@EME',
        'SUM1125536SRE4@EME',
        'TAN1128312SRE2@EME',
        'TAN1128313SRE2@EME',
      ],
    )
  })

  it('uses the actual home and respects a grid veto without losing the house share', () => {
    const catalogue = createCatalogue(dailyOffer(dailyFixtures.covau))
    const solar = compareHome(catalogue, createRequest({ home: { solarKW: 10, usableKWh: 32 } }))
    const { monday } = onlyChargingVersion(solar).datedExamples
    assert.equal(monday.status, 'indicative')
    assert.equal(monday.houseKWh, '2.4')
    assert.equal(monday.firstChargeKWh, '9.396398891967')

    const veto = compareHome(
      catalogue,
      createRequest({ home: batteryOnly, gridCharging: 'decline' }),
    )
    const { saturday } = onlyChargingVersion(veto).datedExamples
    assert.equal(saturday.status, 'indicative')
    assert.equal(saturday.firstHouseKWh, '14.1')
    assert.equal(saturday.physicalInputKWh, '3.9')
    assert.equal(saturday.firstChargeKWh, '0')
    assert.equal(saturday.unusedKWh, '9.9')
  })
})

describe('Daily evidence boundaries', () => {
  for (const [fixture, wrongType] of [
    [dailyFixtures.firstEnergyControlled, 'timeOfUseRates'],
    [dailyFixtures.alinta, 'singleRate'],
    [dailyFixtures.covauControlled, 'singleRate'],
    [dailyFixtures.diamondControlled, 'timeOfUseRates'],
    [dailyFixtures.energyAustraliaControlled, 'singleRate'],
    [dailyFixtures.lumoSRCL, 'timeOfUseRates'],
    [dailyFixtures.lumoTUCL, 'singleRate'],
    [dailyFixtures.sumoControlled, 'singleRate'],
    [dailyFixtures.tangoControlled, 'timeOfUseRates'],
  ] as const) {
    it('rejects ' + fixture.planId + ' with a changed block type at the same count', () => {
      const offer = dailyOffer(fixture)
      offer.electricityContract.controlledLoad!.at(-1)!.rateBlockUType = wrongType
      assert.throws(() => createCatalogue(offer), /Invalid input/)
    })
  }

  for (const fixture of [
    dailyFixtures.lumo,
    dailyFixtures.lumoSR,
    dailyFixtures.lumoSRCL,
    dailyFixtures.lumoTUCL,
  ]) {
    it('keeps only the physical refill after a new exclusion on ' + fixture.planId, () => {
      const offer = dailyOffer(fixture)
      offer.electricityContract.incentives![0]!.description += ' Battery charging is excluded.'

      const result = compareHome(createCatalogue(offer), createRequest({ home: batteryOnly }))
      const row = onlyChargingVersion(result)
      const window = row.facts.freeWindow
      assert.equal(window.listedDailyKWh, 24)
      assert.equal(window.excessAUDPerKWh, '0.17875')
      assert.equal(window.assumption, null)
      assert.equal(row.gridPermission, 'unknown')
      for (const example of Object.values(row.datedExamples)) {
        assert.equal(example.status, 'held')
        assert.equal(example.reason, 'shared-daily-tier')
        assert.ok('physicalInputKWh' in example)
        assert.equal(example.from, '12:00')
        assert.equal(example.until, '15:00')
        assert.equal(example.assumedDailyKWh, null)
        assert.ok(!('firstHouseKWh' in example))
        assert.ok(!('firstChargeKWh' in example))
        assert.ok(!('deliveredFromChargeKWh' in example))
      }
      const { monday } = row.datedExamples
      assert.ok('physicalInputKWh' in monday)
      assert.equal(monday.houseKWh, '14.1')
      assert.equal(monday.physicalInputKWh, '3.9')
    })
  }

  const changes: Record<string, (offer: ReturnType<typeof dailyOffer>) => void> = {
    'missing volume': ({ electricityContract: c }) =>
      Reflect.deleteProperty(c.tariffPeriod[0]!.timeOfUseRates[0]!.rates[0]!, 'volume'),
    'missing tail': ({ electricityContract: c }) =>
      c.tariffPeriod[0]!.timeOfUseRates[0]!.rates.pop(),
    'dated incentive': ({ electricityContract: c }) =>
      Object.assign(c.incentives![0]!, { endDate: '2027-06-11' }),
    'missing incentive': ({ electricityContract: c }) => {
      c.incentives = []
    },
    'new field with unchanged wording': ({ electricityContract: c }) =>
      Object.assign(c.incentives![0]!, { displayName: 'Appliances only' }),
    'missing review': ({ selection }) => {
      delete selection.primaryLoadSha256
    },
    'review for the other reference': ({ selection }) => {
      selection.primaryLoadSha256 = dailyFixtures.lumoSR.primaryLoadSha256
    },
  }
  for (const [reason, change] of Object.entries(changes)) {
    it('preserves hardware but holds the split for a ' + reason, () => {
      const offer = dailyOffer(dailyFixtures.lumo)
      change(offer)

      const result = compareHome(createCatalogue(offer), createRequest({ home: batteryOnly }))
      const { monday } = onlyChargingVersion(result).datedExamples
      assert.equal(monday.status, 'held')
      const missing: Record<string, string> = {
        'missing volume': 'missing-volume',
        'missing tail': 'missing-excess-price',
      }
      assert.equal(monday.reason, missing[reason] ?? 'shared-daily-tier')
      assert.ok('physicalInputKWh' in monday)
      assert.equal(monday.physicalInputKWh, '3.9')
      assert.equal(monday.houseKWh, '14.1')
      assert.ok(!('firstChargeKWh' in monday))
    })
  }

  it('rejects a listing that omits the expiry recorded in the detail', () => {
    const source = input(dailyOffer(dailyFixtures['future-x']))
    delete source.capture.listing['effectiveTo']
    assert.throws(() => buildCatalogue(at, [source], []), /Missing listing effectiveTo/)
  })

  it('rejects a different revision, class, eligibility or circuit with the same hours', () => {
    const offer = dailyOffer(dailyFixtures.alinta)
    assert.throws(() => createCatalogue({ ...offer, type: 'MARKET' }), /Unreviewed product/)
    const c = offer.electricityContract
    c.eligibility!.push({ type: 'EXISTING_SOLAR' })
    assert.throws(() => createCatalogue(offer), /Unreviewed daily/)
    c.eligibility!.pop()
    c.controlledLoad!.pop()
    assert.throws(() => createCatalogue(offer), /Invalid input/)
    const other = dailyOffer(dailyFixtures['future-x'])
    other.selection.scope.planId = 'FXP1125552SRE1@EME'
    assert.throws(() => createCatalogue(other), /Invalid input/)
  })

  it('requires an unbroken all-week schedule with daily blocks and no competing clock', () => {
    const offer = dailyOffer(dailyFixtures.covau)
    const period = offer.electricityContract.tariffPeriod[0]!
    const [noon, peak] = period.timeOfUseRates
    const span = noon!.timeOfUse[0]!
    const reject = () => assert.throws(() => createCatalogue(offer), /Unreviewed daily/)
    span.days.pop()
    reject()
    span.days.push('SUN')
    span.endTime = '15:00'
    reject()
    span.endTime = '14:59'
    noon!.period = 'P1Y'
    reject()
    noon!.period = 'P1D'
    peak!.timeOfUse[0]!.endTime = '12:59'
    reject()
    peak!.timeOfUse[0]!.endTime = '09:59'
    Object.assign(period, { timeZone: 'LOCAL' })
    reject()
  })

  it('rejects a duplicate daily identity even with distinct catalogue keys', () => {
    const catalogue = createCatalogue(dailyOffer(dailyFixtures.covau))
    const v = catalogue.versions[0]!
    const duplicate = { ...v, key: 'a'.repeat(64) }
    assert.throws(
      () => compareHome({ ...catalogue, versions: [v, duplicate] }, createRequest()),
      /Duplicate catalogue revision/,
    )
  })

  it('rechecks the update, clock, meter order, dates and tier before comparison', () => {
    const catalogue = createCatalogue(dailyOffer(dailyFixtures.covau))
    const v = catalogue.versions[0]!
    assert.equal(v.family, 'daily-24kWh')
    const w = v.freeWindow
    const reject = (edit: Partial<typeof v>) =>
      assert.throws(
        () => compareHome({ ...catalogue, versions: [{ ...v, ...edit }] }, createRequest()),
        /Invalid input/,
      )
    reject({ lastUpdated: '2026-06-30T14:06:51.068Z' })
    reject({ effectiveTo: '2027-06-30T00:00:00Z' })
    reject({ meterTypes: [...v.meterTypes, 'Type 5'] })
    reject({ meterTypes: v.meterTypes.toReversed() })
    reject({ freeWindow: { ...w, clock: 'LOCAL' } })
    reject({ freeWindow: { ...w, season: { ...w.season, from: '07-01' } } })
    reject({ freeWindow: { ...w, excessAUDPerKWh: '0.17875' } })
    reject({ freeWindow: { ...w, listedDailyKWh: 24 } })
    reject({ freeWindow: { ...w, reviewedSolarSharer: undefined } })
  })
})
