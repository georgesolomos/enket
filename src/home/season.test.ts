import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createCatalogue } from '../../test/fixtures/catalogue.ts'
import { dodo } from '../../test/fixtures/offers/dodo.ts'
import { adelaideTerms } from './terms.ts'
import { createRequest } from '../../test/fixtures/home.ts'
import { freeWindow } from '../../test/fixtures/recurring.ts'
import { aud, example, household, request, type HomeRequest } from './day.ts'
import type { Four4freeVersion } from './catalogue.ts'
import { recurringCosts } from './season.ts'

function year(solar: boolean, payment?: HomeRequest['payment']) {
  const q = request.parse(
    createRequest({ at: '2027-01-01T00:00:00Z', home: { solar, battery: false }, payment }),
  )
  const settings = example(q)
  const samples = Array.from({ length: 12 }, (_, month) => household(settings, month))
  return { request: q, settings, samples, date: '2027-01-01', at: Date.parse(q.at) }
}

describe('Annual costs and the evidence needed to compare a full year', () => {
  it('includes the last day at the exact offer cutoff even without a price for unused exports', () => {
    // Every day buys 12 kWh at 40c plus $1 supply, then 10% uplift.
    const offer = freeWindow({ effectiveTo: '2028-01-01T00:00:00Z' })
    const r = recurringCosts(offer, year(false), [], [])
    assert.equal(aud(r.summer.total!), '1161.16')
    assert.equal(aud(r.winter.total!), '1167.54')
    assert.equal(aud(r.annual!), '2328.7')
    assert.equal(r.credit.reason, 'missing-retailer')
  })

  it('holds only the annual cost one millisecond short of 365 days', () => {
    const offer = freeWindow({ effectiveTo: '2027-12-31T23:59:59.999Z' })
    const r = recurringCosts(offer, year(false), [], [])
    assert.deepEqual([...r.holds], ['offer-end'])
    assert.equal(r.annual, null)
    assert.equal(aud(r.winter.total!), '1167.54')
  })

  for (const [through, held] of [
    ['2027-12-30', true],
    ['2027-12-31', false],
  ] as const) {
    it(`checks the inclusive credit end ${through} only when exporting`, () => {
      const retailer = {
        basis: 'listed',
        audPerKWh: '0',
        applies: { from: '2027-01-01', through },
      } as const
      const offer = freeWindow({ retailer })
      const exporting = recurringCosts(offer, year(true), [], [])
      assert.ok(exporting.summer.direct > 0n)
      assert.equal(exporting.summer.exports, 0n)
      assert.deepEqual([...exporting.holds], held ? ['retailer-end'] : [])
      assert.equal(exporting.annual === null, held)
      assert.equal(aud(recurringCosts(offer, year(false), [], []).annual!), '2328.7')
    })
  }

  it('retains purchases while missing supply, unpriced solar and a circuit hold coexist', () => {
    const r = recurringCosts(
      freeWindow({ supplyAUD: null, controlledLoad: true }),
      year(true),
      [],
      ['controlled-load'],
    )
    assert.equal(r.annual, null)
    assert.equal(aud(r.summer.purchases!), '960.96')
    assert.equal(r.summer.supply, null)
    assert.equal(r.summer.exports, null)
    assert.deepEqual([...r.holds], ['missing-supply', 'missing-retailer', 'controlled-load'])
  })

  it('keeps a solar-only credit when the cost of buying electricity is unknown', () => {
    const offer = freeWindow({
      purchases: null,
      retailer: {
        basis: 'listed',
        audPerKWh: '0.01',
        applies: { from: '2027-01-01', through: '2027-12-31' },
      },
    })
    const { summer, annual, holds } = recurringCosts(offer, year(true), [], [])

    // October–March generation of 10,253.3 kWh less 182 days of 4 kWh home use.
    assert.equal(aud(summer.exports!), '95.253')
    assert.equal(summer.purchases, null)
    assert.equal(summer.total, null)
    assert.equal(annual, null)
    assert.deepEqual([...holds], ['import-terms'])
  })
})

describe('Payment deductions on gross charges', () => {
  // One synthetic tariff with the same 40c price for all paid hours.
  // Every day costs (12 × $0.40 + $1) × 1.1 before any deduction.
  const terms: Four4freeVersion = {
    ...freeWindow(),
    family: 'four4free',
    fairUseExampleKWh: null,
    government: [],
    freeWindow: { from: '11:00', until: '15:00', listedDailyKWh: 30, excessAUDPerKWh: '0.40' },
    payment: { basis: 'gross-supply-and-usage', onTimePercent: 2, additionalOnTimeDebitPercent: 1 },
    signupNote: null,
    retailer: {
      basis: 'timed',
      listedPeriod: null,
      listedOutside: null,
      outsideAUDPerKWh: null,
      evening: null,
    },
  }

  for (const [payOnTime, directDebit, annual] of [
    [false, true, '2328.7'],
    [true, false, '2282.126'],
    [true, true, '2258.839'],
  ] as const) {
    it(`costs $${annual} with on-time payment ${payOnTime} and direct debit ${directDebit}`, () => {
      const context = year(false, { payOnTime, directDebit })
      const r = recurringCosts(terms, context, [], [])
      assert.equal(aud(r.annual!), annual)
    })
  }

  it('a missing debit percentage holds only a requested deduction', () => {
    const offer = { ...terms, payment: { ...terms.payment, additionalOnTimeDebitPercent: null } }
    const context = year(false, { payOnTime: true, directDebit: true })
    const missing = recurringCosts(offer, context, [], [])
    assert.equal(missing.annual, null)
    assert.equal(missing.summer.discount, null)
    assert.deepEqual([...missing.holds], ['payment-terms'])
    const onTime = year(false, { payOnTime: true, directDebit: false })
    assert.equal(aud(recurringCosts(offer, onTime, [], []).annual!), '2282.126')
  })
})

it('holds a year depending on a temporary uplift only for a smaller regional Dodo tier', () => {
  const pilot = createCatalogue(dodo())
  const v = pilot.versions[0]!
  assert.equal(v.family, 'dodo')
  const run = () => recurringCosts(v, year(false), [], [])
  const full = run()
  assert.ok(full.annual)
  assert.equal(v.freeWindow!.listedDailyKWh, 24)
  v.freeWindow!.listedDailyKWh = 2
  assert.ok(adelaideTerms.safeParse(pilot).success)
  const raised = run()
  assert.equal(raised.winter.total, full.winter.total)
  assert.equal(raised.annual, null)
  assert.deepEqual([...raised.holds], ['solar-sharer-end'])
  const first = year(false)
  first.date = '2026-07-01'
  first.at = Date.parse('2026-07-01T00:00:00Z')
  assert.equal(recurringCosts(v, first, [], []).annual, full.annual)
  first.date = '2026-07-02'
  first.at += 86400000
  assert.equal(recurringCosts(v, first, [], []).annual, null)
  v.freeWindow!.listedDailyKWh = 20
  assert.equal(run().annual, full.annual)
})
