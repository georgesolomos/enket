import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { assertNear, decimalNumber } from '../../helpers/assertions.ts'
import { onlyVersion, seasonal } from '../../helpers/comparison.ts'
import { aud, kWh } from '../../../src/home/day.ts'
import { eveningSale } from '../../../src/home/sales.ts'
import { compareHome, type HomeRequest } from '../../../src/engine.ts'
import { buildCatalogue } from '../../../src/ingest/catalogue.ts'
import { flowVersions } from '../../fixtures/offers/flow.ts'
import { at, createHome, createRequest } from '../../fixtures/home.ts'
import { createCatalogue, input } from '../../fixtures/catalogue.ts'
import { versions, anytime, createCorrection } from '../../fixtures/pilot.ts'
import { zerohero } from '../../fixtures/offers/zerohero.ts'
import { four4free } from '../../fixtures/offers/four4free.ts'

describe('FOUR4FREE', () => {
  it('at 4.4 kW on-time payment reverses the Balanced choice against ZEROHERO', () => {
    const c = createCatalogue(four4free(), zerohero())
    const q = { at, home: createHome({ solarKW: 4.4, usableKWh: 32 }) }
    // 1,025.33 summer kWh per kW. Subtract direct use, losses and the
    // home's 12 kWh before offering half. Free winter refills cover the rest.
    const sold = ((1025.33 * 4.4 - 4 * 182) * 0.95 ** 2 - 12 * 182) / 2
    for (const [payOnTime, directDebit, percent, cost] of [
      [true, true, 3, '639.4907285'],
      [true, false, 2, '646.7177285'],
      [false, true, 0, '661.1717285'],
      [false, false, 0, '661.1717285'],
    ] as const) {
      const result = compareHome(c, { ...q, payment: { payOnTime, directDebit } })
      const four = seasonal(result.versions[c.versions[0]!.key]!)
      const hero = result.versions[c.versions[1]!.key]!
      assertNear(cost, 365 * 1.98 * (1 - percent / 100) - 0.1 * sold)
      assert.deepEqual(result.assumptions.payment, { payOnTime, directDebit })
      assert.equal(four.paymentDiscountPercent, percent)
      assert.equal(four.annualAUD.status, 'indicative')
      assert.equal(hero.annualAUD.status, 'indicative')
      assert.equal(hero.annualAUD.value, '648.3356057')
      assert.equal(four.annualAUD.value, cost)
      assert.equal(
        decimalNumber(four.annualAUD.value) < decimalNumber(hero.annualAUD.value),
        payOnTime,
      )
      if (percent === 3) assert.deepEqual(result, compareHome(c, q))
    }
  })

  it('all four homes keep the earlier ten rows and Free 4 suggestions across strategies and payment edits', () => {
    const ten = [
      ...versions(),
      anytime(),
      ...flowVersions(),
      zerohero(),
      zerohero({ controlledLoad: true }),
    ]
    const before = buildCatalogue(at, ten.map(input), [createCorrection()])
    const c = buildCatalogue(
      at,
      [...ten, four4free(), four4free({ controlledLoad: true })].map(input),
      [createCorrection()],
    )
    for (const solar of [false, true])
      for (const battery of [false, true])
        for (const strategy of ['set-and-forget', 'balanced', 'maximise-earnings'] as const) {
          const q = { at, home: createHome({ solar, battery }), strategy }
          const original = compareHome(before, q)
          const r = compareHome(c, { ...q, payment: { payOnTime: false } })
          assert.equal(Object.keys(r.versions).length, 12)
          assert.deepEqual(r.free4, original.free4)
          for (const [key, prior] of Object.entries(original.versions))
            assert.deepEqual(r.versions[key], prior)
          for (const v of c.versions.slice(10)) {
            const item = seasonal(r.versions[v.key]!)
            assert.equal(item.eligibility, 'needs-confirmation')
            assert.equal(item.discountEligibility, 'unknown')
            assert.equal(item.gridPermission, 'unknown')
            assert.equal(item.storedExportPermission, 'unknown')
            assert.equal(item.paymentDiscountPercent, 0)
            assert.equal(item.winter.paymentDiscountAUD, '0')
            assert.equal(item.winter.netAUD.status, 'indicative')
            if (v.controlledLoad)
              assert.deepEqual(item.annualAUD, { status: 'held', reasons: ['controlled-load'] })
            else assert.equal(item.annualAUD.status, 'indicative')
          }
        }
  })

  it('both circuits discount the same gross charges before their different summer credits', () => {
    for (const controlled of [false, true]) {
      const v = four4free({ controlledLoad: controlled })
      const r = onlyVersion(compareHome(createCatalogue(v), createRequest()))
      assert.equal(r.facts.family, 'four4free')
      assert.equal(r.facts.planId, controlled ? 'GLO1221671MRE1@EME' : 'GLO1221670MRE1@EME')
      assert.deepEqual(r.facts.payment, {
        basis: 'gross-supply-and-usage',
        onTimePercent: 2,
        additionalOnTimeDebitPercent: 1,
      })
      assert.deepEqual(r.facts.freeWindow, {
        from: '11:00',
        until: '15:00',
        listedDailyKWh: 30,
        excessAUDPerKWh: '0.20',
      })
      assert.equal(r.facts.retailer.listedPeriod, 'P1Y')
      assert.deepEqual(r.directSolarRate, {
        price: '0.00',
        assumption: 'all-other-hours-from-wording',
        reason: null,
      })
      assert.deepEqual(r.facts.retailer.listedOutside, {
        from: '23:00',
        until: '24:00',
        audPerKWh: '0.00',
      })
      assert.deepEqual(r.facts.retailer.evening, {
        from: '16:00',
        until: '23:00',
        firstKWh: 30,
        firstAUDPerKWh: controlled ? '0.08' : '0.10',
        tailAUDPerKWh: controlled ? '0.05' : '0.06',
        dailyOrder: 'volume-first',
      })
      assert.ok(r.checks.includes('discount-stacking') && r.checks.includes('daytime-export-gap'))
      assert.equal(r.summer.storedSolarKWh, '8.25')
      assert.equal(r.summer.creditAUD, controlled ? '0.66' : '0.825')
      for (const payOnTime of [true, false])
        for (const directDebit of [true, false]) {
          const { summer } = onlyVersion(
            compareHome(
              createCatalogue(v),
              createRequest({ strategy: 'maximise-earnings', payment: { payOnTime, directDebit } }),
            ),
          )
          const pct = payOnTime ? (directDebit ? 3 : 2) : 0
          assert.equal(summer.storedSolarKWh, '16.5')
          assert.equal(summer.supplyAUD, '1.98')
          assertNear(summer.paymentDiscountAUD, (1.98 * pct) / 100)
          assert.equal(summer.netAUD.status, 'indicative')
          assertNear(summer.netAUD.value, 1.98 * (1 - pct / 100) - 16.5 * (controlled ? 0.08 : 0.1))
        }
      // The pilot inverter cannot reach 30 kWh in the example sale hours.
      // Stress the actual projected tiers independently at the first excess Wh.
      for (const wh of [29999n, 30000n, 30001n]) {
        const sale = eveningSale((wh * kWh) / 1000n, r.facts.retailer.evening)
        assert.ok('credit' in sale)
        const n = Number(wh) / 1000
        assertNear(
          aud(sale.credit),
          Math.min(n, 30) * (controlled ? 0.08 : 0.1) +
            Math.max(n - 30, 0) * (controlled ? 0.05 : 0.06),
        )
      }
    }
  })

  it('winter heating shares the free window and the discount includes paid refills, even without solar', () => {
    const catalogue = createCatalogue(four4free())

    const q = { home: createHome({ solar: false }) }
    const { winter } = onlyVersion(compareHome(catalogue, createRequest(q)))
    assert.equal(winter.freeHouseKWh, '18.8')
    assert.equal(winter.freeChargeKWh, '5.2')
    const paid = 8 / 0.95 ** 2 - 5.2
    assertNear(winter.paidChargeKWh, paid)
    const purchases = (4 + paid) * 0.33 * 1.1
    assertNear(winter.purchasesAUD, purchases)
    assertNear(winter.paymentDiscountAUD, (1.98 + purchases) * 0.03)
    assert.equal(winter.netAUD.status, 'indicative')
    assertNear(winter.netAUD.value, (1.98 + purchases) * 0.97)
    const veto = onlyVersion(
      compareHome(catalogue, createRequest({ ...q, gridCharging: 'decline' })),
    ).winter
    assert.equal(veto.freeHouseKWh, '18.8')
    assert.equal(veto.freeChargeKWh, '0')
    assert.equal(veto.paidChargeKWh, '0')
    assertNear(veto.purchasesAUD, (4 * 0.33 + 8 * 0.58) * 1.1)
    assert.deepEqual(
      onlyVersion(
        compareHome(catalogue, createRequest({ ...q, home: { ...q.home, battery: false } })),
      ).winter,
      veto,
    )
    assert.equal(
      onlyVersion(compareHome(catalogue, createRequest({ storedSales: 'decline' }))).summer
        .creditAUD,
      '0',
    )
  })

  it('4 kW still favours FOUR4FREE by about $58 on Balanced, and Set and forget forgoes sales', () => {
    const catalogue = createCatalogue(zerohero())

    const q = { home: createHome({ solarKW: 4 }) }
    const balanced = onlyVersion(compareHome(createCatalogue(four4free()), createRequest(q)))
    const simple = onlyVersion(
      compareHome(
        createCatalogue(four4free()),
        createRequest({ ...q, strategy: 'set-and-forget' }),
      ),
    )
    assert.deepEqual(balanced.annualAUD, { status: 'indicative', value: '660.82361775' })
    const hero = onlyVersion(compareHome(catalogue, createRequest(q)))
    assert.equal(hero.annualAUD.status, 'indicative')
    assert.equal(hero.annualAUD.value, '719.27073225')
    assert.equal(simple.annualAUD.status, 'indicative')
    assert.equal(Math.round(decimalNumber(simple.annualAUD.value)), 704)
    assert.equal(simple.summer.storedSolarKWh, '0')
    assert.deepEqual(simple.winter, balanced.winter)
  })

  it('at 10 kW the same discount narrows the Maximise earnings gap without reversing the choice', () => {
    const catalogue = createCatalogue(zerohero())

    const q = { strategy: 'maximise-earnings' } as const
    const hero = onlyVersion(compareHome(catalogue, createRequest(q))).annualAUD
    assert.equal(hero.status, 'indicative')
    for (const [payment, difference] of [
      [{}, 180],
      [{ directDebit: false }, 189],
      [{ payOnTime: false }, 206],
    ] as const) {
      const annual = onlyVersion(
        compareHome(createCatalogue(four4free()), createRequest({ ...q, payment })),
      ).annualAUD
      assert.equal(annual.status, 'indicative')
      assert.equal(Math.round(decimalNumber(annual.value) - decimalNumber(hero.value)), difference)
    }
  })

  it('a synthetic sign-up note changes only its exact revision and never changes amounts or suggestions', () => {
    const home = createHome()

    const general = four4free()
    const build = () =>
      buildCatalogue(
        at,
        [...versions(), general, four4free({ controlledLoad: true }), zerohero()].map(input),
        [createCorrection()],
      )
    const c = build()
    const before = compareHome(c, { at, home })
    const note = { aud: '200', afterDays: 90, treatment: 'excluded' } as const
    general.selection.signupNote = note
    const noted = build()
    assert.notEqual(noted.catalogueId, c.catalogueId)
    const after = compareHome(noted, { at, home })
    const key = c.versions[4]!.key
    const v = before.versions[key]!.facts
    assert.equal(v.family, 'four4free')
    assert.equal(v.signupNote, null)
    v.signupNote = note
    assert.deepEqual(after, { ...before, catalogueId: noted.catalogueId })
    const hero = zerohero()
    hero.selection.signupNote = note
    assert.throws(() => buildCatalogue(at, [input(hero)], []), /Unexpected sign-up/)
  })

  it('missing or conflicting payment conditions hold only requested deductions, never supply or sales', () => {
    const standard = createRequest()

    for (const edit of [
      'missing',
      'duplicate',
      'rate',
      'type',
      'method',
      'basis',
      'timing',
      'description',
    ]) {
      const v = four4free()
      const terms = v.electricityContract.discounts
      const debit = terms[0]!
      if (edit === 'missing') terms.shift()
      if (edit === 'duplicate') terms.push(debit)
      if (edit === 'rate') debit.percentOfBill.rate = '0.03'
      if (edit === 'type') debit.type = 'GUARANTEED'
      if (edit === 'method') debit.methodUType = 'percentOfUse'
      if (edit === 'basis') debit.description = debit.description.replace('usage & supply', 'usage')
      if (edit === 'timing') debit.description = debit.description.replace('on-time ', '')
      if (edit === 'description') Reflect.deleteProperty(debit, 'description')
      const r = onlyVersion(compareHome(createCatalogue(v), standard))
      assert.equal(r.paymentDiscountPercent, null, edit)
      assert.equal(r.summer.supplyAUD, '1.98')
      assert.equal(r.summer.paymentDiscountAUD, null)
      assert.equal(r.summer.creditAUD, '0.825')
      assert.deepEqual(r.annualAUD, { status: 'held', reasons: ['payment-terms'] })
      assert.equal(
        onlyVersion(
          compareHome(createCatalogue(v), createRequest({ payment: { directDebit: false } })),
        ).paymentDiscountPercent,
        2,
      )
    }
    const v = four4free()
    v.electricityContract.discounts.pop()
    assert.equal(
      onlyVersion(compareHome(createCatalogue(v), standard)).paymentDiscountPercent,
      null,
    )
    Reflect.deleteProperty(v.electricityContract, 'discounts')
    assert.equal(
      onlyVersion(
        compareHome(createCatalogue(v), createRequest({ payment: { directDebit: false } })),
      ).annualAUD.status,
      'held',
    )
    assert.equal(
      onlyVersion(compareHome(createCatalogue(v), createRequest({ payment: { payOnTime: false } })))
        .annualAUD.status,
      'indicative',
    )
  })

  it('a missing allowance holds only used days, while a clock or schedule gap prevents fixed purchases', () => {
    const catalogue = createCatalogue(four4free())
    const standard = createRequest()

    const v = four4free()
    const c = v.electricityContract
    const midday = c.tariffPeriod[0]!.timeOfUseRates[1]!
    Reflect.deleteProperty(midday.rates[0]!, 'volume')
    const missing = onlyVersion(compareHome(createCatalogue(v), standard))
    assert.equal(missing.summer.netAUD.status, 'indicative')
    assert.deepEqual(missing.winter.netAUD, { status: 'held', reasons: ['daily-tier-unconfirmed'] })
    assert.equal(missing.winter.paymentDiscountAUD, null)
    assert.equal(
      missing.winter.creditAUD,
      onlyVersion(compareHome(catalogue, standard)).winter.creditAUD,
    )
    midday.timeOfUse[0]!.startTime = '11:01'
    const gap = onlyVersion(compareHome(createCatalogue(v), standard))
    assert.equal(gap.summer.purchasesAUD, null)
    assert.equal(gap.summer.creditAUD, '0.825')
    assert.equal(gap.summer.supplyAUD, '1.98')
    assert.deepEqual(gap.annualAUD, { status: 'held', reasons: ['import-terms'] })
    c.timeZone = 'AEST'
    assert.equal(onlyVersion(compareHome(createCatalogue(v), standard)).summer.creditAUD, null)
  })

  it('the 23:00 zero alone cannot price daytime solar and yearly periods alone cannot support a daily reset', () => {
    for (const edit of [
      'outside',
      'wording',
      'first',
      'tail',
      'order',
      'duplicate',
      'gap',
      'period',
      'estimate',
      'volume',
      'missing',
    ]) {
      const v = four4free()
      const feed = v.electricityContract.solarFeedInTariff
      const [first, tail, outside] = feed
      const off = outside!.timeVaryingTariffs[0]!
      if (edit === 'outside') off.rates[0]!.unitPrice = '0.01'
      if (edit === 'wording') outside!.description = 'Only within this hour.'
      if (edit === 'first') first!.description = first!.description.replace('day', 'year')
      if (edit === 'tail') tail!.description = tail!.description.replace('30', '15')
      if (edit === 'order') v.selection.eveningOrder = null
      if (edit === 'duplicate') feed.push(tail!)
      if (edit === 'gap') off.timeVariations[0]!.endTime = '23:58'
      if (edit === 'period') off.period = 'P1D'
      if (edit === 'estimate') first!.description = 'Export estimate'
      if (edit === 'volume') first!.timeVaryingTariffs[0]!.rates[0]!.volume = 15
      if (edit === 'missing') feed.pop()
      const r = onlyVersion(compareHome(createCatalogue(v), createRequest()))
      assert.equal(r.facts.family, 'four4free')
      assert.equal(r.summer.availableStoredSolarKWh, '16.5')
      assert.equal(r.summer.creditAUD, null, edit)
      assert.equal(r.summer.paymentDiscountAUD, '0.0594')
      assert.equal(r.annualAUD.status, 'held')
      assert.equal(
        onlyVersion(compareHome(createCatalogue(v), createRequest({ home: { solar: false } })))
          .annualAUD.status,
        'indicative',
      )
      if (edit === 'wording') {
        assert.equal(r.facts.retailer.listedOutside?.audPerKWh, '0.00')
        assert.equal(r.directSolarRate.price, null)
        assert.equal(
          onlyVersion(compareHome(createCatalogue(v), createRequest({ home: { battery: false } })))
            .annualAUD.status,
          'held',
        )
      }
      if (['first', 'tail', 'order'].includes(edit)) {
        assert.equal(r.facts.retailer.evening?.firstAUDPerKWh, '0.10')
        assert.equal(r.facts.retailer.evening?.dailyOrder, null)
        assert.deepEqual(r.summer.netAUD, { status: 'held', reasons: ['evening-tiers'] })
        assert.equal(
          onlyVersion(compareHome(createCatalogue(v), createRequest({ storedSales: 'decline' })))
            .annualAUD.status,
          'indicative',
        )
      }
    }
  })

  it('missing first and excess prices remain distinct from zero and order is independent of array order', () => {
    const catalogue = createCatalogue(four4free())
    const standard = createRequest()

    const v = four4free()
    const c = v.electricityContract
    const [first, tail] = c.solarFeedInTariff.map((s) => s.timeVaryingTariffs[0]!.rates[0]!)
    c.solarFeedInTariff.reverse()
    c.discounts.reverse()
    assert.deepEqual(
      onlyVersion(compareHome(createCatalogue(v), standard)).summer,
      onlyVersion(compareHome(catalogue, standard)).summer,
    )
    Reflect.deleteProperty(tail!, 'unitPrice')
    const r = onlyVersion(compareHome(createCatalogue(v), standard))
    assert.equal(r.summer.creditAUD, '0.825')
    assert.equal(r.facts.family, 'four4free')
    const tiers = r.facts.retailer.evening
    const exact = eveningSale(30n * kWh, tiers)
    assert.ok('credit' in exact)
    assert.equal(aud(exact.credit), '3')
    assert.deepEqual(eveningSale(30n * kWh + kWh / 1000n, tiers), { hold: 'tail-price' })
    Reflect.deleteProperty(first!, 'unitPrice')
    assert.deepEqual(onlyVersion(compareHome(createCatalogue(v), standard)).summer.netAUD, {
      status: 'held',
      reasons: ['first-price'],
    })
    first!.unitPrice = '0.00'
    assert.equal(onlyVersion(compareHome(createCatalogue(v), standard)).summer.storedSolarKWh, '0')
    assert.equal(onlyVersion(compareHome(createCatalogue(v), standard)).summer.creditAUD, '0')
  })

  it('family, revision, equipment and circuit checks bind the terms to the two reviewed selections', () => {
    for (const edit of [
      'brand',
      'id',
      'revision',
      'meter',
      'requirements',
      'vpp',
      'circuit',
      'limit',
    ]) {
      const v = four4free()
      const s = v.selection
      if (edit === 'brand') s.scope.endpoint = 'another'
      if (edit === 'id') s.scope.planId = 'GLO1221671MRE1@EME'
      if (edit === 'revision') s.scope.lastUpdated = at
      if (edit === 'meter') v.electricityContract.meterTypes = ['Type 6']
      if (edit === 'requirements')
        Object.assign(v.electricityContract, { eligibility: [{ type: 'EXISTING_SOLAR' }] })
      if (edit === 'vpp') v.displayName += ' VPP'
      if (edit === 'circuit') s.controlledLoad = true
      if (edit === 'limit') s.fairUseExampleKWh = 24
      assert.throws(() => createCatalogue(v), /Unreviewed|Unexpected/, edit)
    }
  })

  it('the local API accepts payment examples only, never a caller-supplied rate, sign-up credit or permission', () => {
    const home = createHome()

    const c = buildCatalogue(at, [input(four4free())], [])
    assert.doesNotMatch(
      JSON.stringify(c),
      /description|when you pay|GloBird feed-in|electricityContract/,
    )
    for (const payment of [
      { payOnTime: 'yes' },
      { directDebit: 1 },
      { percent: 10 },
      { signupNote: 'credit' },
      { authorised: true },
    ]) {
      assert.throws(() => compareHome(c, { at, home, payment } as HomeRequest))
    }
    assert.throws(() =>
      compareHome({ ...c, schema: 'home-3' } as unknown as typeof c, { at, home }),
    )
    const v = c.versions[0]!
    assert.equal(v.family, 'four4free')
    v.retailer.listedOutside = null
    assert.throws(() => compareHome(c, { at, home }))
  })
})
