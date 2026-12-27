import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { assertNear, decimalNumber } from './helpers/assertions.ts'
import { versionFor, onlyVersion } from './helpers/comparison.ts'
import { compareHome } from '../src/engine.ts'
import { sharedWindow } from '../src/home/day.ts'
import { at, createRequest } from './fixtures/home.ts'
import { createCorrection, pilot, versions } from './fixtures/pilot.ts'
import { createCatalogue } from './fixtures/catalogue.ts'

function pilotOffers(r: ReturnType<typeof compareHome>) {
  return {
    r,
    one: versionFor(r, 'OVO704473MRE26@EME'),
    timed: versionFor(r, 'OVO704475MRE26@EME'),
    flat: versionFor(r, 'FXP1125552SRE1@EME'),
    circuits: [versionFor(r, 'OVO704474MRE26@EME'), versionFor(r, 'OVO704476MRE26@EME')],
  }
}
function value(a: ReturnType<typeof pilotOffers>['one']['annualAUD']) {
  assert.equal(a.status, 'indicative')
  return a.value
}

describe('Free 4 and Future X', () => {
  it('solar only: the credit unlocks the comparison, purchases account for the entire difference', () => {
    const solar = createRequest({ home: { battery: false } })
    const corrected = pilot([createCorrection()])
    const raw = pilot()

    const before = pilotOffers(compareHome(raw, solar))
    assert.deepEqual(before.r.free4, { period: 'review', keys: [] })
    for (const row of [before.one, before.timed, ...before.circuits]) {
      assert.deepEqual(row.summer.netAUD, { status: 'held', reasons: ['retailer-applicability'] })
      assert.equal(row.annualAUD.status, 'held')
      assert.equal(row.winter.creditAUD, null)
      assert.ok(row.winter.purchasesAUD)
    }
    const { r, one, timed, flat, circuits } = pilotOffers(compareHome(corrected, solar))
    assert.deepEqual(flat, before.flat)
    assert.equal(flat.directSolarRate.price, '0.03')
    assert.deepEqual(flat.annualAUD, { status: 'held', reasons: ['offer-end'] })
    assert.deepEqual(r.free4, { period: 'annual', keys: [one.facts.key] })
    assert.equal(r.assumptions.solarKW, 10)
    assert.equal(r.assumptions.strategy, null)
    // Independent seasonal sums from the city series, after daytime self-use.
    const summer = 31 * 49.5 + 30 * 56.9 + 31 * 64.1 + 31 * 63.1 + 28 * 58 + 31 * 46.6 - 182 * 4
    // May to July: keep the 20% morning generation, serve at most 18.8 midday.
    const winter =
      30 * (33.7 - 18.8) +
      31 * (24 - 18.8) +
      30 * 3.9 +
      31 * 4.3 +
      31 * (28.5 - 18.8) +
      30 * (39.3 - 18.8)
    const credit = (summer + winter) * 0.01
    assertNear(one.summer.directSolarKWh, summer / 182)
    assertNear(timed.winter.directSolarKWh, winter / 183)
    assertNear(value(one.annualAUD), 365 * 1.1 * (1.8823 + 12 * 0.381) - credit)
    assertNear(value(timed.annualAUD), 365 * 1.1 * (1.8823 + 4 * 0.2959 + 8 * 0.5111) - credit)
    assertNear(value(timed.annualAUD), decimalNumber(value(one.annualAUD)) + 281.2106)
    for (const row of [one, timed, ...circuits]) {
      assert.deepEqual(row.directSolarRate, { price: '0.01', reason: null })
      assert.equal(row.winter.creditAUD, one.winter.creditAUD)
      assert.equal(row.summer.creditAUD, one.summer.creditAUD)
      assert.equal(row.eligibility, 'needs-confirmation')
      assert.equal(row.storedExportPermission, 'unknown')
      assert.ok(
        row.checks.includes('government-eligibility') && row.checks.includes('scheme-combination'),
      )
      assert.doesNotMatch(JSON.stringify(row), /retailer-applicability/)
    }
    for (const row of circuits)
      assert.deepEqual(row.annualAUD, { status: 'held', reasons: ['controlled-load'] })
    assert.deepEqual(compareHome(pilot([]), solar), before.r)
  })

  it('battery only: a shoulder refill replaces the last 7.307 kWh of winter purchases', () => {
    const battery = createRequest({ home: { solar: false } })
    const corrected = pilot([createCorrection()])
    const raw = pilot()

    for (const c of [raw, corrected]) {
      const balanced = pilotOffers(compareHome(c, battery))
      const simple = pilotOffers(compareHome(c, { ...battery, strategy: 'set-and-forget' }))
      assert.deepEqual(balanced.r.free4, { period: 'annual', keys: [balanced.timed.facts.key] })
      assert.deepEqual(simple.r.free4, { period: 'annual', keys: [simple.one.facts.key] })
      assert.equal(balanced.r.assumptions.usableKWh, 32)
      assert.equal(balanced.r.assumptions.gridCharging, 'ask')
      assert.equal(balanced.timed.gridPermission, 'unknown')
      const free = 24 - 4 * 4.7
      const remaining = 12 - free * 0.95 ** 2
      for (const { one, timed, circuits } of [balanced, simple]) {
        for (const row of [one, timed, ...circuits]) {
          assert.equal(row.winter.freeHouseKWh, '18.8')
          assert.equal(row.winter.freeChargeKWh, '5.2')
          assert.equal(row.winter.creditAUD, '0')
          assert.equal(row.summer.purchasesAUD, '0')
        }
        assertNear(value(one.winter.netAUD), (1.8823 + remaining * 0.381) * 1.1)
        assertNear(value(circuits[0]!.winter.netAUD), (1.882 + remaining * 0.381) * 1.1)
        assertNear(
          value(circuits[1]!.winter.netAUD),
          decimalNumber(value(timed.winter.netAUD)) - (1.8823 - 1.8817) * 1.1,
        )
        assert.equal(one.winter.paidChargeKWh, '0')
        assert.equal(one.winter.deliveredKWh, '4.693')
        for (const row of circuits) assert.equal(row.annualAUD.status, 'held')
      }
      assertNear(balanced.timed.winter.paidChargeKWh, remaining / 0.95 ** 2)
      assertNear(
        value(balanced.timed.winter.netAUD),
        (1.8823 + (remaining / 0.95 ** 2) * 0.1549) * 1.1,
      )
      assert.equal(balanced.timed.winter.deliveredKWh, '12')
      assert.equal(simple.timed.winter.paidChargeKWh, '0')
      assertNear(
        value(simple.timed.winter.netAUD),
        (1.8823 + 4 * 0.2959 + (remaining - 4) * 0.5111) * 1.1,
      )
      assert.equal(simple.one.annualAUD.status, 'indicative')
    }
  })

  it('veto, protected reserve and no equipment leave direct household free use intact', () => {
    const battery = createRequest({ home: { solar: false } })
    const neither = createRequest({ home: { solar: false, battery: false } })
    const raw = pilot()

    const base = pilotOffers(compareHome(raw, neither))
    assert.equal(base.one.summer.freeHouseKWh, '4')
    assert.equal(base.one.winter.freeHouseKWh, '18.8')
    assertNear(value(base.flat.winter.netAUD), (1.63682909 + 30.8 * 0.38100273) * 1.1)
    for (const q of [
      { ...battery, strategy: 'maximise-earnings', gridCharging: 'decline' },
      { ...battery, home: { ...battery.home, usableKWh: 1.99 } },
      { ...battery, home: { ...battery.home, usableKWh: 2 } },
    ] as const) {
      const { r, timed, one } = pilotOffers(compareHome(raw, q))
      assert.deepEqual(timed.winter, base.timed.winter)
      assert.deepEqual(r.free4.keys, [one.facts.key])
    }
    const small = pilotOffers(
      compareHome(raw, { ...battery, home: { ...battery.home, usableKWh: 2.01 } }),
    )
    assert.equal(small.one.winter.deliveredKWh, '0.0095')
    const circuit = pilotOffers(compareHome(raw, { ...battery, circuit: 'yes' }))
    assert.deepEqual(circuit.r.free4, { period: 'winter', keys: [circuit.circuits[1]!.facts.key] })
  })

  it('a missing credit holds exporting days only, and explicit zero is usable', () => {
    const solar = createRequest({ home: { battery: false } })
    const battery = createRequest({ home: { solar: false } })
    const raw = pilot()

    const q = { at, home: { ...solar.home, battery: true, solarKW: 4 } }
    const { one, r } = pilotOffers(compareHome(raw, q))
    assert.equal(one.summer.netAUD.status, 'held')
    assert.equal(one.winter.creditAUD, '0')
    assert.equal(decimalNumber(value(one.winter.netAUD)).toFixed(2), '2.09')
    assert.equal(r.free4.period, 'winter')
    const correction = createCorrection()
    const zero = pilot([{ ...correction, value: { ...correction.value, audPerKWh: '0.00' } }])
    assertNear(
      value(pilotOffers(compareHome(zero, solar)).one.annualAUD),
      365 * 1.1 * (1.8823 + 12 * 0.381),
    )
    const missing = pilot([createCorrection()])
    missing.versions[0]!.retailer = { basis: 'unresolved', reason: 'ambiguous-retailer' }
    assert.deepEqual(pilotOffers(compareHome(missing, solar)).one.annualAUD, {
      status: 'held',
      reasons: ['ambiguous-retailer'],
    })
    assert.equal(pilotOffers(compareHome(missing, battery)).one.annualAUD.status, 'indicative')
  })

  it('missing supply, allowance and schedule retain independent exports and priced days', () => {
    const solar = createRequest({ home: { battery: false } })
    const battery = createRequest({ home: { solar: false } })

    const c = pilot([createCorrection()])
    c.versions[0]!.fairUseExampleKWh = null
    c.versions[2]!.purchases = null
    c.versions[4]!.supplyAUD = null
    const { one, timed, flat } = pilotOffers(compareHome(c, solar))
    assert.equal(one.summer.netAUD.status, 'indicative')
    assert.deepEqual(one.winter.netAUD, { status: 'held', reasons: ['missing-fair-use'] })
    assert.equal(one.winter.freeHouseKWh, null)
    assert.deepEqual(timed.winter.netAUD, { status: 'held', reasons: ['import-terms'] })
    assert.equal(timed.summer.purchasesAUD, null)
    assert.equal(timed.winter.creditAUD, one.winter.creditAUD)
    assert.ok(timed.winter.creditAUD)
    assert.deepEqual(flat.summer.netAUD, { status: 'held', reasons: ['missing-supply'] })
    assert.ok(flat.summer.purchasesAUD)
    assert.equal(pilotOffers(compareHome(c, battery)).one.winter.freeChargeKWh, null)
  })

  it('a paid top-up must beat losses, including one price unit on either side', () => {
    const battery = createRequest({ home: { solar: false } })

    for (const [price, charges] of [
      ['0.361000000000000001', false],
      ['0.361', false],
      ['0.360999999999999999', true],
    ] as const) {
      const c = pilot()
      const p = c.versions[0]!.purchases!
      p.midnightTo6 = p.peak = '0.4'
      p.shoulder = price
      const { one } = pilotOffers(compareHome(c, battery))
      assert.equal(one.winter.paidChargeKWh !== '0', charges)
    }
    const c = pilot()
    c.versions[0]!.supplyAUD = '1.882300000000000001'
    c.versions[2]!.purchases = c.versions[0]!.purchases
    const { r, one, timed } = pilotOffers(compareHome(c, battery))
    assert.deepEqual(one.annualAUD, timed.annualAUD)
    assert.deepEqual(r.free4.keys, [timed.facts.key])
    c.versions[0]!.supplyAUD = '1.8823'
    assert.deepEqual(pilotOffers(compareHome(c, battery)).r.free4.keys, [
      one.facts.key,
      timed.facts.key,
    ])
  })

  it('listed dates are absolute Adelaide dates, with inclusive final day and no annual recurrence', () => {
    const solar = createRequest({ home: { battery: false } })

    const v = versions()[0]
    const slot = v.electricityContract.solarFeedInTariff[0]!
    slot.startDate = slot.endDate = '2026-12-26'
    const current = (when: string) => {
      const c = createCatalogue(v)
      return onlyVersion(compareHome(c, { ...solar, at: when }))
    }
    assert.equal(current('2026-12-25T13:29:59Z').directSolarRate.price, null)
    assert.equal(current('2026-12-25T13:30:00Z').directSolarRate.price, '0.01')
    assert.equal(current('2026-12-26T13:29:59Z').directSolarRate.price, '0.01')
    assert.equal(current('2026-12-26T13:30:00Z').directSolarRate.price, null)
    assert.equal(current('2027-12-26T00:00:00Z').directSolarRate.price, null)
    assert.deepEqual(current(at).annualAUD, { status: 'held', reasons: ['retailer-end'] })
    Reflect.deleteProperty(slot.singleTariff.rates[0]!, 'unitPrice')
    assert.equal(current(at).directSolarRate.reason, 'missing-price')
  })

  it('reject incompatible releases or edits, never mix dates, postcodes or private fields', () => {
    const solar = createRequest({ home: { battery: false } })
    const corrected = pilot([createCorrection()])
    const raw = pilot()

    const count = (when: string) =>
      Object.keys(compareHome(corrected, { ...solar, at: when }).versions).length
    assert.equal(count('2026-09-30T23:59:59Z'), 1)
    assert.equal(count('2026-10-01T00:00:00Z'), 5)
    assert.equal(count('2027-06-30T00:00:00Z'), 4)
    const outside = compareHome(raw, { at, home: { ...solar.home, postcode: '0800' } })
    assert.equal(outside.coverage, 'unsupported')
    assert.deepEqual(outside.versions, {})
    assert.throws(() => compareHome(raw, { at, home: { ...solar.home, solarKW: 0 } }))
    assert.throws(() => compareHome(raw, { at, home: { ...solar.home, postcode: '800' } }))
    assert.throws(() => compareHome(raw, Object.assign({ correction: createCorrection() }, solar)))
    assert.throws(() => compareHome(Object.assign({ author: 'private' }, raw), solar))
    assert.throws(() => compareHome(Object.assign({ ...raw }, { rulesId: 'later' }), solar))
  })

  it('one Wh either side of the shared example limit, with no assumed excess price', () => {
    for (const charge of [5199n, 5200n, 5201n]) {
      assert.deepEqual(sharedWindow(true, 24000n, 18800n, charge), {
        freeHouse: 18800n,
        freeCharge: charge > 5200n ? 5200n : charge,
      })
    }
    assert.deepEqual(sharedWindow(true, 24000n, 24000n, 1n), { freeHouse: 24000n, freeCharge: 0n })
    assert.deepEqual(sharedWindow(true, 24000n, 24001n, 0n), { hold: 'unknown-excess' })
    assert.deepEqual(sharedWindow(true, null, 0n, 1n), { hold: 'missing-fair-use' })
  })
})
