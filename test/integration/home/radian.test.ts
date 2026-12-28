import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { compareHome } from '../../../src/engine.ts'
import { buildCatalogue } from '../../../src/ingest/catalogue.ts'
import { archivedInputs, studyDatedInputs } from '../../fixtures/archived.ts'
import { aglRewards } from '../../fixtures/offers/agl-rewards.ts'
import { createCorrection } from '../../fixtures/pilot.ts'
import { createCatalogue } from '../../fixtures/catalogue.ts'
import { at, createRequest } from '../../fixtures/home.ts'
import { radian } from '../../fixtures/offers/radian.ts'
import { onlyChargingVersion } from '../../helpers/comparison.ts'

const batteryOnly = { solar: false, battery: true, usableKWh: 32 }

for (const controlledLoad of [false, true]) {
  describe(controlledLoad ? 'Radian with separate controlled load' : 'Radian general use', () => {
    it('has no Monday window, while Saturday heating exhausts the tier despite physical room', () => {
      const catalogue = createCatalogue(radian({ controlledLoad }))
      const result = compareHome(catalogue, createRequest({ home: batteryOnly }))
      const row = onlyChargingVersion(result)
      const { monday, saturday } = row.datedExamples
      assert.deepEqual(monday, { date: '2027-06-14', status: 'inapplicable', reason: 'no-window' })
      assert.equal(saturday.date, '2027-06-12')
      assert.equal(saturday.status, 'indicative')
      assert.equal(saturday.middayKW, 4.7)
      assert.equal(saturday.houseKWh, '18.8')
      assert.equal(saturday.physicalInputKWh, '17.2')
      assert.equal(saturday.firstHouseKWh, '15')
      assert.equal(saturday.excessHouseKWh, '3.8')
      assert.equal(saturday.firstChargeKWh, '0')
      assert.equal(saturday.assumption, 'shared-daily-house-first')
    })

    it('leaves 11 kWh for charging after four hours at 1 kW on Saturday', () => {
      const catalogue = createCatalogue(radian({ controlledLoad }))
      const row = onlyChargingVersion(compareHome(catalogue, createRequest({ home: batteryOnly })))
      const { lightSaturday } = row.datedExamples
      assert.equal(lightSaturday.status, 'indicative')
      assert.equal(lightSaturday.date, '2027-06-12')
      assert.equal(lightSaturday.middayKW, 1)
      assert.equal(lightSaturday.firstHouseKWh, '4')
      assert.equal(lightSaturday.firstChargeKWh, '11')
      assert.equal(lightSaturday.deliveredFromChargeKWh, '9.9275')
    })
  })
}

describe('Dated weekend comparisons', () => {
  it('keeps both Type 4 checks open and applies the shared tier to general usage only', () => {
    const catalogue = createCatalogue(radian(), radian({ controlledLoad: true }))
    const result = compareHome(
      catalogue,
      createRequest({ home: batteryOnly, gridCharging: 'allow' }),
    )

    assert.deepEqual(result.free4, { period: 'review', keys: [] })
    assert.equal(Object.keys(result.versions).length, 2)
    for (const v of catalogue.versions) {
      const row = result.versions[v.key]!
      assert.ok('datedExamples' in row)
      assert.equal(row.exampleKind, 'charging')
      const { facts } = row
      const controlled = facts.planId === 'IOR1219570MRE1@EME'
      assert.equal(facts.controlledLoad, controlled)
      assert.equal(row.checks.includes('controlled-load'), controlled)
      assert.deepEqual(facts.meterTypes, ['Type 4'])
      assert.ok(row.checks.includes('type-4-meter'))
      assert.equal(row.eligibility, 'needs-confirmation')
      assert.equal(row.gridPermission, 'unknown')
      assert.equal(row.storedExportPermission, 'unknown')
      assert.deepEqual(facts.freeWindow, {
        clock: 'LOCAL',
        circuit: 'general',
        season: { from: '08-01', through: '07-31' },
        days: ['SAT', 'SUN'],
        from: '10:00',
        until: '16:00',
        period: 'P1D',
        firstAUDPerKWh: '0.00',
        listedDailyKWh: 15,
        excessAUDPerKWh: '0.072727',
        assumption: 'shared-daily-house-first',
      })
      const netAUD = { status: 'held', reasons: ['dated-window-only'] }
      assert.deepEqual(row.summer, { netAUD })
      assert.deepEqual(row.winter, { netAUD })
      assert.deepEqual(row.annualAUD, netAUD)
    }
    assert.doesNotMatch(
      JSON.stringify(result),
      /electricityContract|description|incentives|\/tariffPeriod|sha256/,
    )
  })

  it('uses June solar and battery room from this home', () => {
    const catalogue = createCatalogue(radian())
    const request = createRequest({ home: { solarKW: 10, usableKWh: 32 } })
    const { saturday } = onlyChargingVersion(compareHome(catalogue, request)).datedExamples
    assert.equal(saturday.status, 'indicative')
    assert.equal(saturday.houseKWh, '3.2')
    assert.equal(saturday.solarChargeKWh, '3.9')
    // 12 kWh after losses, less the morning solar charge.
    assert.equal(saturday.firstChargeKWh, '9.396398891967')

    const small = createRequest({ home: { solar: false, usableKWh: 3.9 } })
    const { lightSaturday } = onlyChargingVersion(compareHome(catalogue, small)).datedExamples
    assert.equal(lightSaturday.status, 'indicative')
    assert.equal(lightSaturday.firstChargeKWh, '2')
  })

  it('a grid veto removes charging without losing the house share or physical ceiling', () => {
    const catalogue = createCatalogue(radian({ controlledLoad: true }))
    const request = createRequest({ home: batteryOnly, gridCharging: 'decline' })
    const { lightSaturday } = onlyChargingVersion(compareHome(catalogue, request)).datedExamples
    assert.equal(lightSaturday.status, 'indicative')
    assert.equal(lightSaturday.gridCharging, 'decline')
    assert.equal(lightSaturday.physicalInputKWh, '31.578947368421')
    assert.equal(lightSaturday.firstChargeKWh, '0')
    assert.equal(lightSaturday.firstHouseKWh, '4')
    assert.equal(lightSaturday.unusedKWh, '11')
  })

  it('preserves all nineteen recurring versions, the quote and suggestions in a mixed catalogue', () => {
    const archived = archivedInputs()
    const build = (rows: typeof archived) =>
      buildCatalogue(at, rows, [createCorrection()], aglRewards())
    const q = createRequest()
    const before = compareHome(build(archived), q)
    const dated = studyDatedInputs()
    const mixed = build([...archived, ...dated])
    const after = compareHome(mixed, q)
    assert.equal(mixed.schema, 'home-21')
    assert.equal(mixed.rulesId, 'adelaide-21')
    assert.equal(after.version, 21)
    assert.throws(() => compareHome(Object.assign({}, mixed, { schema: 'home-20' }), q))
    assert.throws(() => compareHome(Object.assign({}, mixed, { rulesId: 'adelaide-20' }), q))
    assert.equal(Object.keys(after.versions).length, archived.length + dated.length)
    for (const [key, prior] of Object.entries(before.versions))
      assert.deepEqual(after.versions[key], prior)
    assert.deepEqual(after.quote, before.quote)
    assert.deepEqual(after.free4, before.free4)
    assert.deepEqual(compareHome(mixed, createRequest({ home: { postcode: '5001' } })).versions, {})
  })
})

describe('Weekend evidence boundaries', () => {
  for (const [missing, expected] of [
    ['volume', 'missing-volume'],
    ['tail', 'missing-excess-price'],
    ['shared usage', 'shared-daily-tier'],
    ['undated benefit', 'shared-daily-tier'],
  ] as const) {
    it('preserves hardware and holds the split without ' + missing, () => {
      const offer = radian()
      const contract = offer.electricityContract
      const rates = contract.tariffPeriod[0]!.timeOfUseRates[3]!.rates
      if (missing === 'volume') Reflect.deleteProperty(rates[0]!, 'volume')
      if (missing === 'tail') rates.pop()
      if (missing === 'shared usage') contract.incentives = []
      if (missing === 'undated benefit')
        Object.assign(contract.incentives[0]!, { endDate: '2027-06-11' })

      const result = compareHome(createCatalogue(offer), createRequest({ home: batteryOnly }))
      const { saturday } = onlyChargingVersion(result).datedExamples
      assert.equal(saturday.status, 'held')
      assert.equal(saturday.reason, expected)
      assert.ok('physicalInputKWh' in saturday)
      assert.equal(saturday.physicalInputKWh, '17.2')
      assert.equal(saturday.houseKWh, '18.8')
      assert.ok(!('firstChargeKWh' in saturday))
    })
  }

  it('requires a complete Adelaide day before reporting even an absent window', () => {
    const c = createCatalogue(radian())
    const request = createRequest({ home: batteryOnly })
    const v = c.versions[0]!
    v.effectiveTo = '2027-06-12T14:30:00Z'
    const full = onlyChargingVersion(compareHome(c, request)).datedExamples
    assert.equal(full.saturday.status, 'indicative')
    assert.deepEqual(full.monday, { date: '2027-06-14', status: 'held', reason: 'revision' })
    v.effectiveTo = '2027-06-12T14:29:59Z'
    const short = onlyChargingVersion(compareHome(c, request)).datedExamples
    assert.deepEqual(short.saturday, { date: '2027-06-12', status: 'held', reason: 'revision' })
  })

  it('rejects a different brand, revision, meter list or circuit despite matching hours', () => {
    const offer = radian()
    const contract = offer.electricityContract
    assert.throws(() => createCatalogue({ ...offer, brand: 'radian' }), /Unreviewed product/)
    assert.throws(
      () =>
        createCatalogue({
          ...offer,
          electricityContract: { ...contract, meterTypes: ['Type 4a'] },
        }),
      /Type 4/,
    )
    const other = radian({ controlledLoad: true })
    other.selection.scope = offer.selection.scope
    assert.throws(() => createCatalogue(other), /Invalid input/)
    offer.selection.scope.lastUpdated = '2026-11-18T04:53:15.979Z'
    assert.throws(() => createCatalogue(offer), /Invalid input/)
  })

  it('rejects changes to the clock, weekend boundary, day coverage or reset', () => {
    const offer = radian()
    const c = offer.electricityContract
    const bands = c.tariffPeriod[0]!.timeOfUseRates
    const weekend = bands[3]!
    const span = weekend.timeOfUse[0]!
    const reject = () => assert.throws(() => createCatalogue(offer), /Unreviewed Radian/)
    c.timeZone = 'AEST'
    reject()
    c.timeZone = 'LOCAL'
    span.endTime = '16:00'
    reject()
    span.endTime = '15:59'
    span.days = ['SAT', 'SAT']
    reject()
    span.days = ['SUN', 'SAT']
    bands[0]!.timeOfUse[0]!.days.push('SAT')
    reject()
    bands[0]!.timeOfUse[0]!.days.pop()
    weekend.period = 'P1Y'
    reject()
  })
})
