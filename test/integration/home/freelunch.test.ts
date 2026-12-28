import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { compareHome } from '../../../src/engine.ts'
import { createCatalogue } from '../../fixtures/catalogue.ts'
import { createRequest } from '../../fixtures/home.ts'
import { dailyFixtures, dailyOffer, freeLunch } from '../../fixtures/offers/daily.ts'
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

  it('rejects MRE2 and crossed classes even when the structured hours agree', () => {
    const older = freeLunch()
    older.selection.scope.planId = 'GLO1176090MRE2@EME'
    older.selection.scope.lastUpdated = '2026-09-30T14:05:50.185Z'
    older.effectiveFrom = '2026-10-01T00:00:00.000Z'
    older.electricityContract.incentives = [{ description: 'First 24 kWh per day 11pm-2pm' }]
    assert.throws(() => createCatalogue(older), /Invalid input/)
    const market = freeLunch()
    market.type = 'STANDING'
    assert.throws(() => createCatalogue(market), /Unexpected hours review/)
    delete market.selection.conflictingHoursSha256
    assert.throws(() => createCatalogue(market), /Invalid input/)
    assert.throws(
      () => createCatalogue({ ...dailyOffer(dailyFixtures.globird), type: 'MARKET' }),
      /Invalid input/,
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
