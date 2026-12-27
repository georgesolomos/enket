import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { assertNear, decimalNumber } from '../../helpers/assertions.ts'
import { compareHome } from '../../../src/engine.ts'
import { buildCatalogue } from '../../../src/ingest/catalogue.ts'
import { aglStanding } from '../../fixtures/offers/agl-standing.ts'
import { archivedInputs } from '../../fixtures/archived.ts'
import { originVersions } from '../../fixtures/offers/origin.ts'
import { solarMax } from '../../fixtures/offers/solarmax.ts'
import { zerohero } from '../../fixtures/offers/zerohero.ts'
import { at, createHome, createRequest } from '../../fixtures/home.ts'
import { input } from '../../fixtures/catalogue.ts'
import { createCorrection } from '../../fixtures/pilot.ts'
import { aglRewards } from '../../fixtures/offers/agl-rewards.ts'

function quoteCatalogue(quote: ReturnType<typeof aglRewards>) {
  return buildCatalogue(at, [input(aglStanding())], [], quote)
}

function quotedOffer(result: ReturnType<typeof compareHome>) {
  assert.ok(result.quote, 'Expected the supplementary quote')
  return result.quote
}

describe('AGL Battery Rewards quote', () => {
  it('midnight–1 am adds 1 kWh to the 8 kWh evening peak at the quoted GST-inclusive rate', () => {
    const batteryOnly = createHome({ solar: false })
    const catalogue = quoteCatalogue(aglRewards())

    const row = quotedOffer(
      compareHome(catalogue, createRequest({ home: batteryOnly, strategy: 'set-and-forget' })),
    )
    for (const [day, heat] of [
      [row.summer, 4],
      [row.winter, 18.8],
    ] as const) {
      assert.equal(day.peakDemandKWh, '9')
      assert.equal(day.peakGridKWh, '9')
      assert.equal(day.paidChargeKWh, '0')
      const purchases = (8 + 1) * 0.48004 + 3 * 0.31207 + heat * 0.22055
      assertNear(day.purchasesAUD, purchases)
      assert.equal(day.supplyAUD, '1.74603')
      assert.equal(day.netAUD.status, 'indicative')
      assertNear(day.netAUD.value, 1.74603 + purchases)
    }
  })

  it('winter uses all five cheap hours after heating, covers peak first and never sells grid energy', () => {
    const batteryOnly = createRequest({ home: { solar: false } })
    const catalogue = quoteCatalogue(aglRewards())

    const row = quotedOffer(compareHome(catalogue, batteryOnly))
    const w = row.winter
    const input = 6 + 4 * (6 - 4.7)
    assertNear(w.middayChargeKWh, input)
    assert.equal(w.overnightChargeKWh, '0')
    assert.equal(w.paidChargeKWh, '11.2')
    assert.equal(w.freeChargeKWh, '0')
    assert.equal(w.freeHouseKWh, '0')
    assert.equal(w.deliveredKWh, '10.108')
    assert.equal(w.peakGridKWh, '0')
    assert.equal(w.storedSolarKWh, '0')
    assert.equal(w.creditAUD, '0')
    assert.equal(w.netAUD.status, 'indicative')
    assertNear(w.netAUD.value, 1.74603 + 30 * 0.22055 + (12 - input * 0.95 ** 2) * 0.31207)
    assertNear(row.summer.paidChargeKWh, 12 / 0.95 ** 2)
    assert.equal(row.summer.deliveredKWh, '12')
    assert.deepEqual(row.annualAUD, { status: 'held', reasons: ['access-without-solar'] })
    assert.ok(row.checks.includes('access-without-solar'))
    assert.deepEqual(
      row,
      quotedOffer(compareHome(catalogue, { ...batteryOnly, strategy: 'maximise-earnings' })),
    )
    assert.deepEqual(
      quotedOffer(compareHome(catalogue, { ...batteryOnly, gridCharging: 'decline' })),
      quotedOffer(compareHome(catalogue, { ...batteryOnly, strategy: 'set-and-forget' })),
    )
  })

  it('4–6 am covers only the remaining worthwhile peak, subject to the inverter and reserve', () => {
    const catalogue = quoteCatalogue(aglRewards())

    // At 2 kW the first hour supplies 2 kWh and the next four supply 1.3 each.
    // Below 1 kW the inverter also limits each hour of midnight demand.
    for (const [kw, cheap, peak] of [
      [0.8, 4, 4],
      [1, 5, 5],
      [2, 7.2, 9],
      [4.77, 9.97, 9],
      [4.78, 9.98, 9],
    ] as const) {
      const w = quotedOffer(
        compareHome(catalogue, createRequest({ home: { solar: false, inverterKW: kw } })),
      ).winter
      const extra = Math.max(0, peak / 0.95 ** 2 - cheap)
      assertNear(w.middayChargeKWh, cheap)
      assertNear(w.overnightChargeKWh, extra)
      assertNear(w.deliveredKWh, (cheap + extra) * 0.95 ** 2)
      assertNear(w.peakGridKWh, 9 - peak)
      const ordinary = 3 - Math.max(0, cheap * 0.95 ** 2 - peak)
      assertNear(
        w.purchasesAUD,
        (18.8 + cheap) * 0.22055 + (9 - peak) * 0.48004 + (ordinary + extra) * 0.31207,
      )
    }
    for (const usableKWh of [1.99, 2, 2.01, 11.47, 11.48]) {
      const w = quotedOffer(
        compareHome(catalogue, createRequest({ home: { solar: false, usableKWh } })),
      ).winter
      const delivered = Math.max(0, usableKWh - 2) * 0.95
      assertNear(w.deliveredKWh, delivered)
      assertNear(w.middayChargeKWh, delivered / 0.95 ** 2)
      assertNear(w.peakGridKWh, Math.max(0, 9 - delivered))
    }
  })

  it('the 26¢ sale replaces 1¢ direct exports and earns less than Origin at 27¢', () => {
    const home = createHome()
    const catalogue = quoteCatalogue(aglRewards())

    const c = buildCatalogue(at, originVersions().map(input), [], aglRewards())
    const generation = (31 * (49.5 + 64.1 + 63.1 + 46.6) + 30 * 56.9 + 28 * 58) / 182
    for (const [strategy, sold] of [
      ['set-and-forget', 0],
      ['balanced', 8.25],
      ['maximise-earnings', 16.5],
    ] as const) {
      const r = compareHome(c, { at, home, strategy })
      const s = quotedOffer(r).summer
      assert.equal(s.availableStoredSolarKWh, '16.5')
      assert.equal(s.storedSolarKWh, String(sold))
      assertNear(s.displacedCreditAUD, (sold / 0.95 ** 2) * 0.01)
      const direct = generation - 4 - (12 + sold) / 0.95 ** 2
      assertNear(s.directSolarKWh, direct)
      assertNear(s.daytimeCreditAUD, direct * 0.01)
      assert.equal(s.eveningCreditAUD?.status, 'indicative')
      assertNear(s.eveningCreditAUD.value, sold * 0.26)
      assert.deepEqual(s.eveningCreditAUD.assumptions, [
        'eligible-stored-solar',
        'single-per-window',
      ])
      assert.equal(s.netAUD.status, 'indicative')
      assertNear(s.netAUD.value, 1.74603 - direct * 0.01 - sold * 0.26)
      for (const origin of Object.values(r.versions)) {
        assert.ok(!('datedExamples' in origin))
        assert.equal(origin.summer.peakDemandKWh, '6')
        const credit = origin.summer.eveningCreditAUD
        assert.equal(credit?.status, 'indicative')
        assertNear(credit.value, sold * 0.27)
      }
    }
    assert.deepEqual(
      quotedOffer(compareHome(catalogue, createRequest({ storedSales: 'decline' }))).summer,
      quotedOffer(compareHome(catalogue, createRequest({ strategy: 'set-and-forget' }))).summer,
    )
  })

  it('monthly winter solar leaves no 10 am grid room and the weighted year uses unrounded costs', () => {
    const catalogue = quoteCatalogue(aglRewards())

    let winter = 0,
      refill = 0,
      delivered = 0
    for (const [days, pv] of [
      [30, 33.7],
      [31, 24],
      [30, 19.5],
      [31, 21.5],
      [31, 28.5],
      [30, 39.3],
    ] as const) {
      const heating = Math.max(0, 18.8 - pv * 0.8)
      const spare = pv + heating - 18.8
      // 10 am is occupied by solar. If 11–15 has a surplus too, wait until 4 am.
      const cheap = heating > 0 ? Math.max(0, 12 / 0.95 ** 2 - spare) : 0
      const overnight = Math.max(0, 9 / 0.95 ** 2 - spare - cheap)
      const used = Math.min(12, (spare + cheap + overnight) * 0.95 ** 2)
      const direct = Math.max(0, spare - 12 / 0.95 ** 2) / 2
      winter +=
        days *
        (1.74603 +
          (heating + cheap) * 0.22055 +
          (overnight + 12 - used) * 0.31207 -
          direct * 0.01 -
          direct * 0.95 ** 2 * 0.26)
      refill += days * cheap
      delivered += days * used
    }
    const row = quotedOffer(compareHome(catalogue, createRequest()))
    assertNear(row.winter.middayChargeKWh, refill / 183)
    assertNear(row.winter.deliveredKWh, delivered / 183)
    assert.equal(row.winter.netAUD.status, 'indicative')
    assertNear(row.winter.netAUD.value, winter / 183)
    assert.equal(row.summer.netAUD.status, 'indicative')
    assert.equal(row.annualAUD.status, 'indicative')
    assertNear(row.annualAUD.value, winter + 182 * decimalNumber(row.summer.netAUD.value))
    assert.equal(decimalNumber(row.annualAUD.value).toFixed(2), '422.81')
  })

  it('Maximise earnings reverses the annual SolarMax choice by less than two dollars', () => {
    const home = createHome()

    const c = buildCatalogue(at, [solarMax(), zerohero()].map(input), [], aglRewards())
    for (const strategy of ['balanced', 'set-and-forget', 'maximise-earnings'] as const) {
      const r = compareHome(c, { at, home, strategy })
      const [solar, hero] = Object.values(r.versions)
      const quote = quotedOffer(r)
      assert.equal(solar!.annualAUD.status, 'indicative')
      assert.equal(quote.annualAUD.status, 'indicative')
      const margin = decimalNumber(solar!.annualAUD.value) - decimalNumber(quote.annualAUD.value)
      if (strategy !== 'maximise-earnings') {
        assert.ok(margin < 0)
        continue
      }
      assert.equal(margin.toFixed(2), '1.89')
      assert.equal(hero!.annualAUD.status, 'indicative')
      assert.equal(
        Math.round(decimalNumber(hero!.annualAUD.value) - decimalNumber(quote.annualAUD.value)),
        296,
      )
      for (const period of ['summer', 'winter'] as const) {
        const a = quote[period].netAUD,
          b = solar![period].netAUD
        assert.equal(a.status, 'indicative')
        assert.equal(b.status, 'indicative')
        assert.equal(decimalNumber(a.value) < decimalNumber(b.value), period === 'summer')
      }
    }
  })

  it('the quote needs a battery and address checks, with independent VPP, control and permissions', () => {
    const catalogue = quoteCatalogue(aglRewards())

    const row = quotedOffer(
      compareHome(
        catalogue,
        createRequest({ vpp: 'decline', retailerControl: 'decline', solarMaxClock: 'AEST' }),
      ),
    )
    assert.deepEqual(row, quotedOffer(compareHome(catalogue, createRequest())))
    assert.equal(row.eligibility, 'needs-confirmation')
    assert.equal(row.assumedClock, 'LOCAL')
    assert.equal(row.gridPermission, 'unknown')
    assert.equal(row.storedExportPermission, 'unknown')
    assert.equal(row.facts.inverterOrExportLimitKVAPerPhase, 10)
    assert.deepEqual(row.facts.vpp, { enrolment: 'separate', selfScheduling: true })
    for (const check of [
      'quote-at-address',
      'digital-meter',
      'solar-battery',
      'no-government-feed-in',
      'inverter-or-export-limit-per-phase',
      'stored-solar-rights',
      'network-tariff',
    ])
      assert.ok(row.checks.includes(check))
    assert.ok(!row.checks.includes('access-without-solar'))
    for (const solar of [true, false]) {
      const excluded = quotedOffer(
        compareHome(catalogue, createRequest({ home: { solar, battery: false } })),
      )
      assert.equal(excluded.eligibility, 'excluded')
      assert.deepEqual(excluded.exclusions, ['requires-battery'])
      assert.equal(excluded.winter.paidChargeKWh, null)
      assert.equal(excluded.summer.storedSolarKWh, null)
      assert.equal(excluded.annualAUD.status, 'held')
      assert.equal(excluded.facts.retailer.evening?.audPerKWh, '0.26')
    }
  })

  it('missing rates retain independent evidence and never create free electricity or a sale', () => {
    const batteryOnly = createHome({ solar: false })
    const catalogue = quoteCatalogue(aglRewards())
    const batteryRequest = createRequest({ home: batteryOnly })
    const standard = createRequest()

    const q = aglRewards()
    const full = quotedOffer(compareHome(catalogue, standard))
    const noImports = quotedOffer(compareHome(quoteCatalogue({ ...q, purchases: null }), standard))
    assert.deepEqual(noImports.winter.netAUD, { status: 'held', reasons: ['import-terms'] })
    assert.equal(noImports.winter.middayChargeKWh, null)
    assert.equal(noImports.winter.purchasesAUD, null)
    assert.equal(noImports.summer.creditAUD, full.summer.creditAUD)
    assert.equal(noImports.summer.peakDemandKWh, null)
    assert.equal(noImports.summer.peakGridKWh, '0')
    assert.equal(noImports.summer.purchasesAUD, '0')
    assert.deepEqual(noImports.summer.netAUD, full.summer.netAUD)
    assert.deepEqual(noImports.annualAUD, noImports.winter.netAUD)
    const noSupply = quotedOffer(compareHome(quoteCatalogue({ ...q, supplyAUD: null }), standard))
    assert.equal(noSupply.winter.purchasesAUD, full.winter.purchasesAUD)
    assert.deepEqual(noSupply.annualAUD, { status: 'held', reasons: ['missing-supply'] })
    for (const [change, reason] of [
      [{ evening: null }, 'evening-price'],
      [{ evening: { ...q.retailer.evening!, audPerKWh: null } }, 'evening-price'],
      [{ outsideAUDPerKWh: null }, 'daytime-price'],
    ] as const) {
      const partial = { ...q, retailer: { ...q.retailer, ...change } }
      const row = quotedOffer(compareHome(quoteCatalogue(partial), standard))
      assert.deepEqual(row.summer.netAUD, { status: 'held', reasons: [reason] })
      assert.equal(row.summer.storedSolarKWh, null)
      assert.equal(row.summer.availableStoredSolarKWh, '16.5')
      assert.equal(row.winter.purchasesAUD, full.winter.purchasesAUD)
      assert.deepEqual(
        quotedOffer(compareHome(quoteCatalogue(partial), batteryRequest)).winter,
        quotedOffer(compareHome(catalogue, batteryRequest)).winter,
      )
      const direct = quotedOffer(
        compareHome(quoteCatalogue(partial), createRequest({ storedSales: 'decline' })),
      ).summer
      assert.equal(direct.storedSolarKWh, '0')
      assert.equal(direct.netAUD.status, reason === 'evening-price' ? 'indicative' : 'held')
    }
  })

  it('the 5000 quote stands alone, carries no AER fields, and cannot change scope or tax basis', () => {
    const home = createHome()

    const q = aglRewards()
    const c = buildCatalogue(at, [], [], q)
    assert.throws(() => buildCatalogue(at, [], []), /Empty catalogue/)
    const r = compareHome(c, { at, home })
    assert.deepEqual(r.versions, {})
    assert.deepEqual(r.quote?.facts, q)
    assert.equal(r.assumptions.archivedPurchaseUpliftPercent, 10)
    assert.equal(r.quote?.facts.purchaseGST, 'included')
    assert.doesNotMatch(
      JSON.stringify(c.quote),
      /planId|lastUpdated|endpoint|effective|address|controlledLoad|sha256/i,
    )
    assert.equal(compareHome(c, { at, home: { ...home, postcode: '5001' } }).quote, null)
    for (const edit of [
      { postcode: '5001' },
      { distributor: 'Other' },
      { address: 'private' },
      { controlledLoad: false },
      { source: 'listed' },
      { planId: 'AGL15385SRE34@EME' },
      { effectiveFrom: at },
      { key: 'agl' },
      { purchaseGST: 'excluded' },
      { inverterOrExportLimitKVAPerPhase: 11 },
      { purchases: { ...q.purchases, peakWindow: { from: '15:00', until: '00:00' } } },
      { purchases: { ...q.purchases, refillWindow: { from: '10:00', until: '16:00' } } },
      { purchases: { ...q.purchases, midday: '0' } },
      { retailer: { ...q.retailer, evening: { ...q.retailer.evening, audPerKWh: '0.27' } } },
      { retailer: { ...q.retailer, evening: { ...q.retailer.evening, from: '18:00' } } },
    ]) {
      const changed = Object.assign({}, q, edit)
      assert.throws(() => buildCatalogue(at, [], [], changed))
      assert.throws(() => compareHome({ ...c, quote: changed }, { at, home }))
    }
  })

  it('adding and withdrawing the quote preserves all nineteen archived rows and Free 4 suggestions', () => {
    const archived = archivedInputs()
    for (const active of [[], [createCorrection()]]) {
      const old = buildCatalogue(at, archived, active)
      const current = buildCatalogue(at, archived, active, aglRewards())
      assert.notEqual(current.catalogueId, old.catalogueId)
      assert.deepEqual(current.versions, old.versions)
      assert.deepEqual(buildCatalogue(at, archived, active, null), old)
      assert.equal(current.schema, 'home-11')
      for (const solar of [true, false])
        for (const battery of [true, false])
          for (const strategy of ['set-and-forget', 'balanced', 'maximise-earnings'] as const)
            for (const solarMaxClock of ['AEST', 'LOCAL'] as const) {
              const q = { at, home: createHome({ solar, battery }), strategy, solarMaxClock }
              const before = compareHome(old, q),
                after = compareHome(current, q)
              assert.equal(before.quote, null)
              assert.equal(after.quote?.facts.key, 'agl-battery-rewards-5000')
              assert.equal(Object.keys(after.versions).length, 19)
              assert.equal(
                Object.values(after.versions).filter((r) => r.facts.endpoint === 'agl').length,
                1,
              )
              assert.deepEqual(after.versions, before.versions)
              assert.deepEqual(after.assumptions, before.assumptions)
              assert.deepEqual(after.free4, before.free4)
            }
    }
  })
})
