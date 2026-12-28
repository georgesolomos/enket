import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { compareHome } from '../../../src/engine.ts'
import { createCatalogue } from '../../fixtures/catalogue.ts'
import { createRequest } from '../../fixtures/home.ts'
import { dailyFixtures, dailyOffer, freeLunch, lunchFixtures } from '../../fixtures/offers/daily.ts'
import { onlyChargingVersion } from '../../helpers/comparison.ts'

const batteryOnly = { solar: false, battery: true, usableKWh: 32 }

describe('FREELUNCH on SA Power Networks', () => {
  it('shows room under the listed hours without recommending either timer or allocating the tier', () => {
    const catalogue = createCatalogue(freeLunch())
    const request = createRequest({ home: batteryOnly, gridCharging: 'allow' })
    const result = compareHome(catalogue, request)
    const row = onlyChargingVersion(result)
    const { facts, datedExamples } = row
    assert.equal(facts.family, 'daily-24kWh')
    assert.equal(facts.planId, 'GLO1176090MRE3@EME')
    assert.equal(facts.offerType, 'MARKET')
    assert.equal(facts.controlledLoadBlocks, 1)
    const w = facts.freeWindow
    assert.equal(w.circuit, 'general')
    assert.equal(w.clock, 'LOCAL')
    assert.deepEqual(w.hoursHold, {
      reason: 'conflicting-hours',
      incentiveFrom: '11:00',
      incentiveUntil: '14:00',
    })
    assert.equal(w.firstAUDPerKWh, '0.00')
    assert.equal(w.listedDailyKWh, 24)
    assert.equal(w.excessAUDPerKWh, '0.178756')
    assert.equal(w.assumption, null)
    for (const check of [
      'free-window-hours',
      'daily-reset',
      'general-use',
      'controlled-load',
      'grid-charging',
    ])
      assert.ok(row.checks.includes(check), check)
    assert.equal(row.gridPermission, 'unknown')
    assert.equal(row.eligibility, 'needs-confirmation')
    assert.deepEqual(row.annualAUD, { status: 'held', reasons: ['dated-window-only'] })
    assert.deepEqual(result.free4.keys, [])
    assert.doesNotMatch(
      JSON.stringify([catalogue, result]),
      /General use 11am|conflictingHoursSha256|incentives"/,
    )

    for (const sample of Object.values(datedExamples)) {
      assert.equal(sample.status, 'held')
      assert.equal(sample.reason, 'conflicting-hours')
      assert.equal(sample.hoursBasis, 'listed-only')
      assert.equal(sample.from, '12:00')
      assert.equal(sample.until, '15:00')
      assert.equal(sample.permission, 'unknown')
      assert.equal(sample.assumedDailyKWh, null)
      for (const key of [
        'timer',
        'firstHouseKWh',
        'excessHouseKWh',
        'firstChargeKWh',
        'deliveredFromChargeKWh',
        'unusedKWh',
      ])
        assert.ok(!(key in sample), key)
    }
    for (const heating of [datedExamples.monday, datedExamples.saturday]) {
      assert.ok('physicalInputKWh' in heating)
      assert.equal(heating.houseKWh, '14.1')
      assert.equal(heating.outsideHouseKWh, '4.7')
      assert.equal(heating.physicalInputKWh, '3.9')
    }
    assert.ok('physicalInputKWh' in datedExamples.lightSaturday)
    assert.equal(datedExamples.lightSaturday.physicalInputKWh, '15')
  })

  it('keeps a vetoed standing refill of zero distinct from a disputed market refill', () => {
    const catalogue = createCatalogue(freeLunch(), dailyOffer(dailyFixtures.globird))
    const result = compareHome(
      catalogue,
      createRequest({ home: batteryOnly, gridCharging: 'decline' }),
    )
    assert.equal(Object.keys(result.versions).length, 2)
    for (const row of Object.values(result.versions)) {
      assert.ok('datedExamples' in row && row.exampleKind === 'charging')
      assert.equal(row.facts.family, 'daily-24kWh')
      const { monday } = row.datedExamples
      assert.ok('physicalInputKWh' in monday)
      assert.equal(monday.physicalInputKWh, '3.9')
      assert.equal(monday.usefulInputKWh, '0')
      if (row.facts.planId === 'GLO1128317SRE2@EME') {
        assert.equal(row.facts.offerType, 'STANDING')
        assert.equal(monday.status, 'indicative')
        assert.equal(monday.firstChargeKWh, '0')
      } else {
        assert.equal(monday.status, 'held')
        assert.equal(monday.reason, 'conflicting-hours')
        assert.ok(!('firstChargeKWh' in monday))
      }
    }
  })

  for (const change of [
    'missing incentive',
    '11pm-2pm',
    '12pm-3pm',
    'new restriction',
    'missing review',
  ]) {
    it('withholds both the old claim and the split after a change to ' + change, () => {
      const offer = freeLunch()
      if (change === 'missing review') delete offer.selection.conflictingHoursSha256
      else if (change === 'missing incentive') offer.electricityContract.incentives = undefined
      else if (change === 'new restriction')
        offer.electricityContract.incentives![0]!.description += ' Excludes batteries.'
      else
        offer.electricityContract.incentives = [
          { description: 'General use ' + change + ', first 24 kWh per day.' },
        ]
      const result = compareHome(createCatalogue(offer), createRequest())
      const row = onlyChargingVersion(result)
      assert.equal(row.facts.family, 'daily-24kWh')
      assert.deepEqual(row.facts.freeWindow.hoursHold, { reason: 'unverified-hours' })
      const { saturday } = row.datedExamples
      assert.equal(saturday.status, 'held')
      assert.equal(saturday.reason, 'unverified-hours')
      assert.equal(saturday.physicalInputKWh, '15.6')
      assert.ok(!('firstChargeKWh' in saturday))
    })
  }

  it('retains separate questions about the allowance and excess price during an hours dispute', () => {
    const offer = freeLunch()
    const noon = offer.electricityContract.tariffPeriod[0]!.timeOfUseRates[0]!
    noon.rates.pop()
    Reflect.deleteProperty(noon.rates[0]!, 'volume')
    const row = onlyChargingVersion(compareHome(createCatalogue(offer), createRequest()))
    assert.equal(row.facts.freeWindow.listedDailyKWh, null)
    assert.equal(row.facts.freeWindow.excessAUDPerKWh, null)
    assert.ok(row.checks.includes('missing-volume'))
    assert.ok(row.checks.includes('missing-excess-price'))
    const { monday } = row.datedExamples
    assert.equal(monday.status, 'held')
    assert.equal(monday.reason, 'conflicting-hours')
  })

  it('preserves the October 11 pm and December 11 am conflicts across both circuits', () => {
    const catalogue = createCatalogue(...lunchFixtures.map(freeLunch))
    const october = compareHome(catalogue, createRequest({ at: '2026-10-01T00:00:00Z' }))
    assert.deepEqual(
      Object.values(october.versions)
        .map((r) => r.facts.planId)
        .sort(),
      ['GLO1176090MRE2@EME', 'GLO1176091MRE2@EME'],
    )
    const result = compareHome(catalogue, createRequest({ home: batteryOnly }))
    const rows = Object.values(result.versions)
    assert.equal(rows.length, 4)
    for (const [id, blocks, start] of [
      ['GLO1176090MRE2@EME', 1, '23:00'],
      ['GLO1176091MRE2@EME', 0, '23:00'],
      ['GLO1176090MRE3@EME', 1, '11:00'],
      ['GLO1176091MRE3@EME', 0, '11:00'],
    ] as const) {
      const row = rows.find((r) => r.facts.planId === id)
      assert.ok(row && 'datedExamples' in row && row.exampleKind === 'charging', id)
      assert.equal(row.facts.family, 'daily-24kWh')
      assert.equal(row.facts.controlledLoadBlocks, blocks)
      assert.equal(row.checks.includes('controlled-load'), blocks === 1)
      assert.deepEqual(row.facts.freeWindow.hoursHold, {
        reason: 'conflicting-hours',
        incentiveFrom: start,
        incentiveUntil: '14:00',
      })
      const day = row.datedExamples.saturday
      assert.equal(day.status, 'held')
      assert.equal(day.reason, 'conflicting-hours')
      assert.equal(day.assumedDailyKWh, null)
      assert.ok(!('firstChargeKWh' in day))
    }
  })

  it('cannot use a December incentive review for October or release a split by removing it', () => {
    const older = freeLunch(lunchFixtures[2])
    older.selection.conflictingHoursSha256 = lunchFixtures[0].pin
    const row = onlyChargingVersion(compareHome(createCatalogue(older), createRequest()))
    assert.equal(row.datedExamples.saturday.status, 'held')
    assert.equal(row.datedExamples.saturday.reason, 'unverified-hours')
    const original = createCatalogue(freeLunch(lunchFixtures[2]))
    const v = original.versions[0]!
    assert.equal(v.family, 'daily-24kWh')
    for (const hoursHold of [
      null,
      { reason: 'conflicting-hours', incentiveFrom: '11:00', incentiveUntil: '14:00' },
    ] as const)
      assert.throws(
        () =>
          compareHome(
            { ...original, versions: [{ ...v, freeWindow: { ...v.freeWindow, hoursHold } }] },
            createRequest(),
          ),
        /Invalid input/,
      )
  })

  it('rejects crossed classes even when the structured hours agree', () => {
    const market = freeLunch()
    market.type = 'STANDING'
    assert.throws(() => createCatalogue(market), /Unreviewed product/)
    assert.throws(
      () => createCatalogue({ ...dailyOffer(dailyFixtures.globird), type: 'MARKET' }),
      /Unreviewed product/,
    )
  })

  it('rejects an edited release that grants a split, swaps class or changes the disputed hours', () => {
    const catalogue = createCatalogue(freeLunch())
    const v = catalogue.versions[0]!
    assert.equal(v.family, 'daily-24kWh')
    const w = v.freeWindow
    const reject = (change: object) =>
      assert.throws(
        () => compareHome({ ...catalogue, versions: [{ ...v, ...change }] }, createRequest()),
        /Invalid input/,
      )
    reject({ freeWindow: { ...w, hoursHold: null } })
    reject({ freeWindow: { ...w, assumption: 'shared-daily-house-first' } })
    reject({ freeWindow: { ...w, hoursHold: null, assumption: 'shared-daily-house-first' } })
    reject({ offerType: 'STANDING', freeWindow: { ...w, hoursHold: null } })
    reject({
      freeWindow: {
        ...w,
        hoursHold: { reason: 'conflicting-hours', incentiveFrom: '23:00', incentiveUntil: '14:00' },
      },
    })
  })
})
