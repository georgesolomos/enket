import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { assertNear, decimalNumber } from '../../helpers/assertions.ts'
import { onlyVersion, seasonal } from '../../helpers/comparison.ts'
import { compareHome } from '../../../src/engine.ts'
import { buildCatalogue } from '../../../src/ingest/catalogue.ts'
import { at, createHome, createRequest } from '../../fixtures/home.ts'
import { createCatalogue, input } from '../../fixtures/catalogue.ts'
import { pilot, createCorrection, versions, anytime } from '../../fixtures/pilot.ts'
import { fourFree, flowVersions, flowEV } from '../../fixtures/offers/flow.ts'

describe('Flow Power', () => {
  it('4Free keeps the possible evening credit without pricing adjusted purchases', () => {
    const maximise = createRequest({
      home: { solarKW: 10, usableKWh: 32 },
      strategy: 'maximise-earnings',
    })
    const catalogue = createCatalogue(fourFree())

    const r = onlyVersion(compareHome(catalogue, maximise))

    // Even the least sunny summer month has 46.6 kWh. After 4 kWh of direct
    // use, storage above reserve limits delivery to (32 - 2) × .95 minus 12.
    // The first 15 kWh earn $3 and the remaining 1.5 kWh earn 7.5 cents.
    assert.equal(r.summer.storedSolarKWh, '16.5')
    assert.equal(r.summer.eveningCreditAUD?.status, 'indicative')
    assert.equal(r.summer.eveningCreditAUD.value, '3.075')
    assert.equal(r.summer.creditAUD, '3.075')
    assert.equal(r.summer.purchasesAUD, null)
    assert.deepEqual(r.summer.netAUD, { status: 'held', reasons: ['adjusted-imports'] })
    assert.equal(r.annualAUD.status, 'held')
  })

  it('solar after losses, reserve and the shared inverter bound the sale independently of grid charging', () => {
    const home = createHome()
    const maximise = createRequest({ strategy: 'maximise-earnings' })
    const catalogue = createCatalogue(fourFree())

    const max = onlyVersion(compareHome(catalogue, maximise))
    const balanced = onlyVersion(compareHome(catalogue, { at, home }))
    assert.equal(balanced.summer.storedSolarKWh, '8.25')
    assert.equal(balanced.summer.creditAUD, '1.65')
    assert.equal(balanced.summer.availableStoredSolarKWh, '16.5')
    assert.equal(balanced.summer.deliveredKWh, '12')
    const summer = (31 * 49.5 + 30 * 56.9 + 31 * 64.1 + 31 * 63.1 + 28 * 58 + 31 * 46.6) / 182
    assertNear(max.summer.directSolarKWh, summer - 4 - (12 + 16.5) / 0.95 ** 2)
    assertNear(balanced.summer.directSolarKWh, summer - 4 - (12 + 8.25) / 0.95 ** 2)
    const large = onlyVersion(
      compareHome(catalogue, { ...maximise, home: createHome({ solarKW: 100, usableKWh: 100 }) }),
    )
    assert.equal(large.summer.storedSolarKWh, '26') // 8 + 8 + 10
    const small = onlyVersion(
      compareHome(catalogue, { ...maximise, home: createHome({ usableKWh: 2 }) }),
    )
    assert.equal(small.summer.storedSolarKWh, '0')
    const cloudy = onlyVersion(
      compareHome(catalogue, { ...maximise, home: createHome({ solarKW: 0.01 }) }),
    )
    assert.equal(cloudy.summer.storedSolarKWh, '0')
    assert.equal(cloudy.winter.storedSolarKWh, '0')
    assert.ok(decimalNumber(cloudy.winter.freeChargeKWh) > 0)
    assert.deepEqual(
      onlyVersion(compareHome(catalogue, { ...maximise, gridCharging: 'decline' })).summer,
      max.summer,
    )
    assert.equal(
      onlyVersion(compareHome(catalogue, { ...maximise, storedSales: 'allow' }))
        .storedExportPermission,
      'unknown',
    )
    for (const q of [
      { ...maximise, storedSales: 'decline' },
      { ...maximise, strategy: 'set-and-forget' },
    ] as const) {
      const r = onlyVersion(compareHome(catalogue, q))
      assert.equal(r.summer.availableStoredSolarKWh, '16.5')
      assert.equal(r.summer.storedSolarKWh, '0')
      assert.equal(r.summer.creditAUD, '0')
      assertNear(r.summer.directSolarKWh, summer - 4 - 12 / 0.95 ** 2)
      assert.equal(r.winter.freeChargeKWh, max.winter.freeChargeKWh)
    }
  })

  it('winter heating, refill and sales use each monthly day before weighting', () => {
    const maximise = createRequest({ strategy: 'maximise-earnings' })
    const catalogue = createCatalogue(fourFree())

    const w = onlyVersion(compareHome(catalogue, maximise)).winter
    // May and August have surplus PV in the window, so no simultaneous refill.
    // In June and July only the two morning hours have spare PV.
    assertNear(w.freeHouseKWh, (30 * 4 * 0.8 + 31 * 4 * 0.4) / 183)
    assertNear(w.freeChargeKWh, (30 * (12 / 0.95 ** 2 - 3.9) + 31 * (12 / 0.95 ** 2 - 4.3)) / 183)
    const sold = (30 * (14.9 * 0.95 ** 2 - 12) + 30 * (20.5 * 0.95 ** 2 - 12)) / 183
    assertNear(w.storedSolarKWh, sold)
    assertNear(w.creditAUD, sold * 0.2)
    assert.equal(w.paidChargeKWh, null)
    const veto = onlyVersion(
      compareHome(catalogue, { ...maximise, gridCharging: 'decline' }),
    ).winter
    assert.equal(veto.freeHouseKWh, w.freeHouseKWh)
    assert.equal(veto.freeChargeKWh, '0')
    assert.equal(veto.creditAUD, w.creditAUD)
    // At 6 kW only some summer months cross 15. Tiering the mean
    // would overstate the credit. No clipping at this array size.
    const mixed = onlyVersion(
      compareHome(catalogue, { ...maximise, home: createHome({ solarKW: 6 }) }),
    ).summer
    const daily = (sun: number) => {
      const sale = Math.min(16.5, (sun * 6 - 4) * 0.95 ** 2 - 12)
      return sale > 15 ? 3 + (sale - 15) * 0.05 : sale * 0.2
    }
    assertNear(
      mixed.creditAUD,
      (31 * daily(4.95) +
        30 * daily(5.69) +
        31 * daily(6.41) +
        31 * daily(6.31) +
        28 * daily(5.8) +
        31 * daily(4.66)) /
        182,
    )
  })

  it('Flow facts remain visible to excluded homes, without an action or price', () => {
    const catalogue = createCatalogue(fourFree())

    for (const [solar, battery, reasons] of [
      [false, true, ['requires-solar']],
      [true, false, ['requires-battery']],
      [false, false, ['requires-solar', 'requires-battery']],
    ] as const) {
      const r = onlyVersion(compareHome(catalogue, { at, home: createHome({ solar, battery }) }))
      assert.equal(r.eligibility, 'excluded')
      assert.deepEqual(r.exclusions, reasons)
      assert.equal(r.facts.retailer.basis, 'timed')
      assert.equal(r.summer.storedSolarKWh, null)
      assert.equal(r.summer.creditAUD, null)
      assert.equal(r.winter.freeChargeKWh, null)
      assert.equal(r.annualAUD.status, 'held')
    }
  })

  it('mixed catalogue preserves all five earlier rows and compares both Happy Hour tariffs', () => {
    const maximise = createRequest({ strategy: 'maximise-earnings' })

    const c = buildCatalogue(at, [...versions(), anytime(), ...flowVersions()].map(input), [
      createCorrection(),
    ])
    const baseline = compareHome(pilot([createCorrection()]), maximise)
    const r = compareHome(c, maximise)
    assert.equal(Object.keys(r.versions).length, 8)
    assert.deepEqual(r.free4, baseline.free4)
    for (const [k, v] of Object.entries(baseline.versions)) assert.deepEqual(r.versions[k], v)
    for (const [index, v] of c.versions.slice(5).entries()) {
      assert.ok('importBasis' in v)
      const plan = seasonal(r.versions[v.key]!)
      assert.equal(v.usage, index === 2 ? 'SINGLE_RATE' : 'TIME_OF_USE')
      assert.equal(v.purchases, null)
      assert.equal(v.importBasis, 'adjusted')
      assert.equal(v.supplyAUD, index ? '2.275208' : '2.27520775')
      assert.equal(plan.eligibility, 'needs-confirmation')
      assert.ok(plan.checks.includes('smart-meter') && plan.checks.includes('direct-debit'))
      assert.deepEqual(v.requires, ['solar', 'battery', 'smart-meter'])
      assert.ok(!plan.checks.includes('requires-ev'))
      assert.ok(!plan.checks.includes('closed-to-new-customers'))
      assert.equal(plan.gridPermission, 'unknown')
      assert.equal(plan.storedExportPermission, 'unknown')
      assert.equal(plan.summer.storedSolarKWh, '16.5')
      assert.deepEqual(plan.summer.eveningCreditAUD, {
        status: 'indicative',
        value: index ? String(15 * 0.35 + 1.5 * 0.1) : '3.075',
        assumptions: ['eligible-stored-solar', 'daily-tiers'],
      })
      assert.equal(plan.winter.freeChargeKWh, index ? '0' : '3.064373401147')
      assert.deepEqual(plan.annualAUD, {
        status: 'held',
        reasons: ['adjusted-imports', 'offer-end'],
      })
      assert.deepEqual(plan.winter.netAUD, { status: 'held', reasons: ['adjusted-imports'] })
      assert.equal(plan.summer.purchasesAUD, null)
      assert.equal(plan.summer.supplyAUD, index ? '2.5027288' : '2.502728525')
    }
    assert.equal(r.assumptions.storedSales, 'ask')
    assert.doesNotMatch(
      JSON.stringify(c),
      /35581818|monthly PEA|variation|electricityContract|timeVariations|exercise-only/,
    )
    assert.throws(() => compareHome(Object.assign({}, c, { schema: 'home-1' }), maximise))
    assert.throws(() =>
      compareHome(c, Object.assign({ storedExportPermission: 'allow' }, maximise)),
    )
  })

  it('missing or changed import evidence holds a used window independently of evening sales', () => {
    const maximise = createRequest({ strategy: 'maximise-earnings' })
    const catalogue = createCatalogue(fourFree())

    for (const edit of ['hourly', 'total', 'gap', 'tiny', 'basis']) {
      const v = fourFree()
      const c = v.electricityContract
      const b = c.tariffPeriod[0]!.timeOfUseRates[0]!
      if (edit === 'hourly') c.variation = 'Test monthly PEA.'
      if (edit === 'total') Reflect.deleteProperty(b.rates[0]!, 'volume')
      if (edit === 'gap') b.timeOfUse[0]!.startTime = '11:01'
      if (edit === 'tiny') b.rates[0]!.unitPrice = '0.00000001'
      if (edit === 'basis') c.variation = 'Free electricity capped at 8 kWh/hour.'
      const r = onlyVersion(compareHome(createCatalogue(v), maximise))
      assert.equal(r.facts.family, 'flow-4free')
      assert.equal(r.summer.creditAUD, '3.075')
      assert.equal(r.summer.freeChargeKWh, '0')
      assert.equal(r.winter.netAUD.status, 'held')
      if (edit === 'basis') {
        assert.equal(r.facts.importBasis, 'unresolved')
        assert.deepEqual(r.winter.netAUD.reasons, ['import-terms'])
        continue
      }
      assert.equal(r.winter.freeChargeKWh, null)
      assert.equal(r.winter.freeHouseKWh, null)
      assert.equal(
        r.winter.creditAUD,
        onlyVersion(compareHome(catalogue, maximise)).winter.creditAUD,
      )
      if (edit === 'hourly' || edit === 'total') {
        assert.deepEqual(r.facts.freeWindow, {
          from: '11:00',
          until: '15:00',
          hourlyKWh: edit === 'hourly' ? null : 8,
          totalKWh: edit === 'total' ? null : 32,
        })
        assert.deepEqual(r.winter.netAUD.reasons, [
          'adjusted-imports',
          'missing-' + edit + '-limit',
        ])
      } else assert.equal(r.facts.freeWindow, null)
    }
  })

  it('missing prices hold only dependent sales, explicit zero stops unprofitable sales', () => {
    const home = createHome()
    const maximise = createRequest({ strategy: 'maximise-earnings' })
    const catalogue = createCatalogue(fourFree())

    for (const index of [0, 1, 2]) {
      const v = fourFree()
      const price = v.electricityContract.solarFeedInTariff[index]!.timeVaryingTariffs[0]!.rates[0]!
      Reflect.deleteProperty(price, 'unitPrice')
      const r = onlyVersion(compareHome(createCatalogue(v), maximise))
      assert.equal(r.summer.creditAUD, null)
      assert.deepEqual(r.summer.eveningCreditAUD, {
        status: 'held',
        reasons: [['first-price', 'tail-price', 'daytime-price'][index]],
      })
      assert.equal(
        r.winter.freeChargeKWh,
        onlyVersion(compareHome(catalogue, maximise)).winter.freeChargeKWh,
      )
      if (index === 1) {
        assert.equal(
          onlyVersion(compareHome(createCatalogue(v), { at, home })).summer.creditAUD,
          '1.65',
        )
        assert.equal(
          onlyVersion(
            compareHome(createCatalogue(v), { ...maximise, home: createHome({ usableKWh: 30 }) }),
          ).summer.creditAUD,
          '2.92',
        )
      }
      const veto = onlyVersion(
        compareHome(createCatalogue(v), { ...maximise, storedSales: 'decline' }),
      )
      assert.equal(veto.summer.creditAUD, index === 2 ? null : '0')
      assert.equal(veto.summer.storedSolarKWh, '0')
      price.unitPrice = '0.00'
      assert.equal(
        onlyVersion(compareHome(createCatalogue(v), maximise)).summer.creditAUD,
        ['0', '3', '3.075'][index],
      )
      assert.equal(
        onlyVersion(compareHome(createCatalogue(v), maximise)).summer.storedSolarKWh,
        ['0', '15', '16.5'][index],
      )
    }
  })

  it('overlap alone, drift, conflicting schedules and changed clocks cannot authorise a sale', () => {
    const maximise = createRequest({ strategy: 'maximise-earnings' })
    const catalogue = createCatalogue(fourFree())

    for (const edit of [
      'order',
      'duplicate',
      'dates',
      'unit',
      'weekend',
      'clock',
      'minute',
      'estimate',
    ]) {
      const v = fourFree()
      const c = v.electricityContract
      const first = c.solarFeedInTariff[0]!
      const b = first.timeVaryingTariffs[0]!
      if (edit === 'order') delete v.selection.eveningOrder
      if (edit === 'duplicate') c.solarFeedInTariff.push(first)
      if (edit === 'dates') Object.assign(first, { endDate: '2024-01-01' })
      if (edit === 'unit') b.rates[0]!.measureUnit = 'MJ'
      if (edit === 'weekend') b.timeVariations[0]!.days = ['SUN']
      if (edit === 'clock') c.timeZone = 'AEST'
      if (edit === 'minute') b.timeVariations[0]!.endTime = '21:30'
      if (edit === 'estimate') Object.assign(first, { description: 'Export estimate' })
      const r = onlyVersion(compareHome(createCatalogue(v), maximise))
      assert.equal(r.summer.creditAUD, null, edit)
      assert.equal(r.summer.storedSolarKWh, null)
      assert.equal(r.summer.availableStoredSolarKWh, '16.5')
      assert.equal(
        r.winter.freeChargeKWh,
        edit === 'clock'
          ? null
          : onlyVersion(compareHome(catalogue, maximise)).winter.freeChargeKWh,
      )
    }
    const v = fourFree()
    v.electricityContract.solarFeedInTariff.reverse()
    assert.equal(onlyVersion(compareHome(createCatalogue(v), maximise)).summer.creditAUD, '3.075')
    v.electricityContract.eligibility.shift()
    assert.throws(() => createCatalogue(v), /equipment/)
  })

  it('incomplete Happy Hour import evidence cannot establish the absence of a free window', () => {
    const maximise = createRequest({ strategy: 'maximise-earnings' })

    for (const v of flowVersions().slice(1)) {
      Reflect.deleteProperty(v.electricityContract.tariffPeriod[0]!, 'singleRate')
      Reflect.deleteProperty(v.electricityContract.tariffPeriod[0]!, 'timeOfUseRates')
      const c = createCatalogue(v)
      const r = onlyVersion(compareHome(c, maximise))
      assert.equal(r.winter.freeChargeKWh, null)
      assert.equal(r.summer.creditAUD, '5.4')
    }
  })

  it('a one-minute Happy Hour gap holds the refill conclusion even with three positive bands', () => {
    const maximise = createRequest({ strategy: 'maximise-earnings' })

    const [, tou] = flowVersions()
    const bands = tou.electricityContract.tariffPeriod[0]!.timeOfUseRates!
    bands[2]!.timeOfUse[0]!.endTime = '14:58'
    const c = createCatalogue(tou)
    const r = onlyVersion(compareHome(c, maximise))
    assert.deepEqual(r.winter.netAUD, {
      status: 'held',
      reasons: ['adjusted-imports', 'free-window'],
    })
    assert.equal(r.winter.freeChargeKWh, null)
    assert.equal(r.summer.creditAUD, '5.4')
  })
})

describe('Flow access conditions outside the worked selection', () => {
  for (const [kind, id, usage, closed, first, tail] of [
    ['single', 'FP11199061MRE2@EME', 'SINGLE_RATE', true, '0.35', '0.10'],
    ['tou', 'FP11199062MRE2@EME', 'TIME_OF_USE', true, '0.35', '0.10'],
    ['4free', 'FP11199377MRE1@EME', 'TIME_OF_USE', false, '0.20', '0.05'],
  ] as const) {
    it(id + ' keeps EV access separate from estimates, enrolment and sale permissions', () => {
      const catalogue = createCatalogue(flowEV(kind))
      const r = onlyVersion(compareHome(catalogue, createRequest()))
      assert.equal(r.facts.planId, id)
      assert.ok('importBasis' in r.facts)
      assert.equal(r.facts.usage, usage)
      assert.deepEqual(r.facts.requires, [
        'solar',
        'battery',
        'smart-meter',
        'ev',
        ...(closed ? ['existing-customer'] : []),
      ])
      assert.ok(r.checks.includes('requires-ev'))
      assert.equal(r.checks.includes('closed-to-new-customers'), closed)
      assert.ok(r.checks.includes('smart-meter'))
      assert.equal(r.eligibility, 'needs-confirmation')
      assert.equal(r.gridPermission, 'unknown')
      assert.equal(r.storedExportPermission, 'unknown')
      assert.equal(r.summer.purchasesAUD, null)
      assert.deepEqual(r.annualAUD, {
        status: 'held',
        reasons: ['adjusted-imports', 'evening-tiers', 'offer-end'],
      })
      assert.deepEqual(r.facts.retailer.evening, {
        from: '17:30',
        until: '21:30',
        firstKWh: 15,
        firstAUDPerKWh: first,
        tailAUDPerKWh: tail,
        dailyOrder: null,
      })
      assert.equal(r.summer.creditAUD, null)
      assert.deepEqual(
        r.facts.freeWindow,
        kind === '4free' ? { from: '11:00', until: '15:00', hourlyKWh: 8, totalKWh: 32 } : 'none',
      )
      assert.doesNotMatch(
        JSON.stringify(r),
        /Driving distance|Vehicle and estimate|eligibilitySha256/,
      )

      const excluded = onlyVersion(
        compareHome(catalogue, createRequest({ home: { battery: false } })),
      )
      assert.equal(excluded.eligibility, 'excluded')
      assert.deepEqual(excluded.exclusions, ['requires-battery'])
      assert.ok(excluded.checks.includes('requires-ev'))
      assert.equal(excluded.summer.storedSolarKWh, null)
    })
  }

  it('mentioning an EV in an estimate or title does not require one', () => {
    const regular = fourFree()
    regular.displayName = 'EV price example'
    Object.assign(regular.electricityContract.eligibility[3]!, {
      description: 'EV use is an example only.',
    })
    regular.selection.accessReview = {
      eligibilitySha256: 'b3f3e5ee4b711a00deee6fdb113bccbe5d95b8263d5712a6fb207582cc3ee610',
      additionalRequirements: [],
    }

    const r = onlyVersion(compareHome(createCatalogue(regular), createRequest()))
    assert.ok(!r.checks.includes('requires-ev'))
    assert.equal(r.eligibility, 'needs-confirmation')
  })

  it('a fresh capture digest cannot carry a review across changed or unhandled conditions', () => {
    const changed = flowEV('single')
    const other = changed.electricityContract.eligibility[3]!
    Object.assign(other, { information: 'Also requires membership' })
    assert.throws(() => createCatalogue(changed), /Unreviewed access/)

    const extra = fourFree()
    extra.electricityContract.eligibility.push({ type: 'LOYALTY_MEMBER' })
    assert.throws(() => createCatalogue(extra), /equipment/)

    const missing = flowEV('4free')
    delete missing.selection.accessReview
    assert.throws(() => createCatalogue(missing), /Unreviewed access/)
  })

  it('rejects transplanting reviewed EV evidence onto a regular offer even with a matching digest', () => {
    const regular = fourFree()
    const ev = flowEV('4free')
    regular.electricityContract.eligibility = ev.electricityContract.eligibility
    assert.throws(() => createCatalogue(regular), /Unreviewed access/)
    regular.selection.accessReview = ev.selection.accessReview!
    assert.throws(() => createCatalogue(regular), /Invalid input/)

    const flat = anytime()
    flat.selection.accessReview = ev.selection.accessReview!
    assert.throws(() => createCatalogue(flat), /Unexpected access review/)
  })

  it('rechecks access against the exact revision when reading a public catalogue', () => {
    const catalogue = createCatalogue(flowEV('single'))
    const row = catalogue.versions[0]!
    const request = createRequest()
    for (const change of [
      { requires: ['solar', 'battery', 'smart-meter'] },
      { requires: ['solar', 'battery', 'smart-meter', 'ev'] },
      { lastUpdated: '2026-11-25T01:00:32.215Z' },
      { planId: 'FP11199062MRE2@EME' },
      { endpoint: 'other' },
      { family: 'flow-4free', usage: 'TIME_OF_USE', freeWindow: null },
    ]) {
      const altered = { ...catalogue, versions: [Object.assign({}, row, change)] }
      assert.throws(() => compareHome(altered, request), /Invalid input/)
    }
  })
})
