import { it } from 'node:test'
import assert from 'node:assert/strict'
import { missingFeedIn, recurring, settings, at } from '../../test/fixtures/national.ts'
import { recurringCosts } from './recurring.ts'
import { aud } from './day.ts'
it('the same daily supply premium loses at zero export and wins with surplus', () => {
  const base = recurring()
  const premium = { ...base, supplyAUD: '1.10', directAUDPerKWh: '0.10' }
  function savings(exportLimitKW: number) {
    const s = settings({ exportLimitKW, solarYieldKWhPerKW: 6, battery: false })
    const cost = (r: typeof base) => recurringCosts(r, s, at.slice(0, 10), Date.parse(at)).annual!
    return aud(cost(base) - cost(premium))
  }
  assert.equal(savings(0), '-40.15')
  // 8 summer hours × 182 days, 6 winter hours × 183 days at 1 kW.
  assert.equal(savings(1), '113.09')
})
it('holds solar-dependent figures without site evidence', () => {
  const costs = recurringCosts(recurring(), settings(), at.slice(0, 10), Date.parse(at))
  assert.equal(costs.annual, null)
  assert.deepEqual(costs.summer.result.netAUD, { status: 'held', reasons: ['missing-solar-yield'] })
})
it('requires an applicable credit only for a home selling solar', () => {
  const r = recurring()
  const cost = (exportLimitKW: number) =>
    recurringCosts(
      r,
      settings({ solarYieldKWhPerKW: 6, exportLimitKW }),
      '2026-12-29',
      Date.parse(at),
    )
  r.creditDates = null
  assert.ok(cost(10).holds.has('export-price'))
  assert.equal(cost(0).summer.result.creditAUD, '0')
  r.creditDates = { from: '2026-12-29', through: '2026-12-29' }
  assert.ok(cost(10).holds.has('retailer-end'))
  assert.equal(cost(0).holds.size, 0)
})

it('keeps the listed year past a review reminder but honours a real offer end', () => {
  const r = recurring()
  r.expiresAt = '2027-02-01T00:00:00Z'
  const home = settings({ solar: false, battery: false })
  const cost = (instant: string) =>
    recurringCosts(r, home, instant.slice(0, 10), Date.parse(instant))
  // $1.10 supply and $4.40 usage each day, even if we check the rates monthly.
  assert.equal(cost(at).annualBreakdownAUD?.gross, '2007.5')
  assert.equal(cost(r.expiresAt).annualBreakdownAUD?.gross, '2007.5')
  r.effectiveTo = '2027-12-31T00:00:00Z'
  assert.deepEqual(cost(r.expiresAt).holds, new Set(['offer-end']))
})

it('retains every applicable hold and the house action when equipment is absent', () => {
  const r = recurring()
  r.requires = ['solar']
  r.supplyAUD = null
  r.controlledLoad = true
  const costs = recurringCosts(r, settings({ solar: false }), '2026-12-29', Date.parse(at))
  assert.equal(costs.annual, null)
  assert.deepEqual(costs.holds, new Set(['equipment', 'missing-supply', 'controlled-load']))
  for (const season of [costs.summer, costs.winter]) {
    assert.equal(season.net, null)
    assert.deepEqual(season.result.netAUD, {
      status: 'held',
      reasons: ['equipment', 'missing-supply'],
    })
  }
  assert.equal(costs.summer.result.freeHouseKWh, '4')
})

it('preserves usage and exports but withholds the discount and net without supply', () => {
  const r = recurring()
  r.supplyAUD = null
  r.payment = { onTime: 5, debit: 5 }
  const costs = recurringCosts(
    r,
    settings({ solar: false, battery: false }),
    '2026-12-29',
    Date.parse(at),
  )
  assert.deepEqual(costs.holds, new Set(['missing-supply']))
  const day = costs.summer.result
  assert.equal(day.purchasesAUD, '4.4')
  assert.equal(day.paymentDiscountAUD, null)
  assert.equal(day.creditAUD, '0')
  assert.equal(costs.annual, null)
})

it('discounts both supply and usage only when the payment conditions are met', () => {
  const r = recurring()
  r.payment = { onTime: 5, debit: 10 }
  // $1 supply and $4 usage plus 10% GST. Debit requires on-time payment.
  for (const [payOnTime, directDebit, discount, net] of [
    [true, true, '0.825', '4.675'],
    [true, false, '0.275', '5.225'],
    [false, true, '0', '5.5'],
    [false, false, '0', '5.5'],
  ] as const) {
    const s = settings({ solar: false, battery: false }, { payment: { payOnTime, directDebit } })
    const day = recurringCosts(r, s, '2026-12-29', Date.parse(at)).summer.result
    assert.equal(day.paymentDiscountAUD, discount)
    assert.deepEqual(day.netAUD, { status: 'indicative', value: net })
  }
})

it('requires the full year of general supply but keeps both example days', () => {
  const r = recurring()
  const s = settings({ solar: false, battery: false })
  const costs = () => recurringCosts(r, s, '2026-12-29', Date.parse(at))
  r.effectiveTo = '2027-12-29T04:00:00Z'
  assert.equal(aud(costs().annual!), '2007.5')
  r.effectiveTo = '2027-12-29T03:59:59.999Z'
  assert.deepEqual(costs().holds, new Set(['offer-end']))
  r.controlledLoad = true
  const held = costs()
  assert.deepEqual(held.holds, new Set(['controlled-load', 'offer-end']))
  assert.equal(held.annual, null)
  for (const season of [held.summer, held.winter]) {
    assert.deepEqual(season.result.netAUD, { status: 'indicative', value: '5.5' })
  }
})

it('replaces one April day with 29 February and keeps the credit deadline inclusive', () => {
  const r = recurring()
  const s = settings({ battery: false, solarYieldKWhPerKW: 6 })
  const start = '2027-05-01'
  const costs = () => recurringCosts(r, s, start, Date.parse(start + 'T00:00:00+10:00'))
  r.creditDates = { from: start, through: '2028-04-29' }
  const year = costs()
  // $5.50 less 4 cents on 56 warm or 33.2 winter kWh after clipping.
  assert.equal(aud(year.annual!), '1355.884')
  r.creditDates.through = '2028-04-28'
  assert.deepEqual(costs().holds, new Set(['retailer-end']))
})
it('reports the timers behind the price and drops the paid one under Set and forget', () => {
  const r = recurring()
  const day = (strategy: 'balanced' | 'set-and-forget') =>
    recurringCosts(r, settings({ solar: false }, { strategy }), '2026-12-29', Date.parse(at))
  const balanced = day('balanced')
  assert.deepEqual(balanced.summer.result.effort, ['free-refill'])
  assert.deepEqual(balanced.winter.result.effort, ['free-refill', 'paid-refill'])
  assert.deepEqual(day('set-and-forget').winter.result.effort, ['free-refill'])
})

it('reports the annual charges before discounts, keeping zero credits distinct from a held bill', () => {
  const offer = recurring()
  offer.payment = { onTime: 5, debit: 10 }
  const home = settings(
    { solar: false, battery: false },
    { payment: { payOnTime: true, directDebit: true } },
  )
  const bill = () => recurringCosts(offer, home, '2026-12-29', Date.parse(at))

  // Every day costs $1.10 for supply and $4.40 for use before the 15% discount.
  assert.deepEqual(bill().annualBreakdownAUD, {
    supply: '401.5',
    purchases: '1606',
    gross: '2007.5',
    discount: '301.125',
    exports: '0',
    reward: '0',
  })
  offer.effectiveTo = '2027-03-01T00:00:00Z'
  assert.equal(bill().annualBreakdownAUD, null)
})

const automatic = {
  holds: [],
  changes: null,
  metering: null,
  membership: null,
  guaranteed: null,
  circuits: [],
}
const tariff = {
  ...recurring(),
  automatic,
  supplyAUD: '1',
  imports: null,
  purchaseGST: 'add-10-percent' as const,
  schedule: {
    clock: 'LOCAL' as const,
    buy: { default: '0.30', periods: [] },
    sell: { default: '0.03', periods: [] },
  },
}
it('moves half the same overnight load onto the separate meter before battery service', () => {
  const home = { ...settings({ solar: false, battery: false }), heatingKW: 1 }
  const circuit = { index: 0, from: null, through: null, unitPrice: '0.10', supplyAUD: '0.20' }
  const cost = (from: string | null, through: string | null, supplyAUD: string | null) =>
    recurringCosts(
      {
        ...tariff,
        controlledLoad: true,
        automatic: { ...automatic, circuits: [{ ...circuit, from, through, supplyAUD }] },
      },
      home,
      '2027-01-01',
      Date.parse(at),
    )
  const year = cost('2027-01-01', '2027-12-31', '0.20')
  assert.equal(year.summer.result.dedicatedKWh, '2')
  assert.equal(year.summer.result.overnightKWh, '2')
  // 14 kWh general, 2 kWh dedicated, plus $1.20 supply, before GST.
  assert.deepEqual(year.summer.result.netAUD, { status: 'indicative', value: '6.16' })
  assert.equal(year.annualBreakdownAUD?.supply, '481.8')
  assert.equal(cost(null, null, null).annual, null)
  // Metered purchases remain known without the second supply fee.
  const partial = cost(null, null, null)
  assert.deepEqual([...partial.holds], ['missing-circuit-supply'])
  assert.equal(partial.usageOnlyAUD, '1766.6')
  assert.equal(cost(null, null, '0').annualBreakdownAUD?.gross, '2168.1')
  assert.equal(year.annualBreakdownAUD?.gross, '2248.4')
  // The same 16 kWh on general supply alone costs $6.38/day.
  const general = recurringCosts(tariff, home, '2027-01-01', Date.parse(at))
  assert.equal(general.annualBreakdownAUD?.gross, '2328.7')
  assert.equal(partial.usageOnlyAUD, year.annualBreakdownAUD?.purchases)
  assert.equal(cost(null, '2027-12-30', '0').usageOnlyAUD, undefined)
  assert.equal(cost(null, '2027-12-30', '0').summer.result.netAUD.status, 'held')
  assert.ok(cost(null, '2027-12-30', '0').holds.has('controlled-load'))
  assert.ok(cost('2027-01-02', null, '0').holds.has('controlled-load'))
})
it('reports each missing daily fee and retains only supported purchases', () => {
  const home = { ...settings({ solar: false, battery: false }), heatingKW: 1 }
  const meter = 'meter charge depends on installation'
  const circuit = { index: 0, from: null, through: null, unitPrice: '0.10', supplyAUD: null }
  for (const separate of [false, true]) {
    const result = recurringCosts(
      {
        ...tariff,
        supplyAUD: null,
        controlledLoad: separate,
        automatic: { ...automatic, holds: [meter], circuits: separate ? [circuit] : [] },
      },
      home,
      '2027-01-01',
      Date.parse(at),
    )
    const reasons = [meter, 'missing-supply']
    if (separate) reasons.push('missing-circuit-supply')
    assert.deepEqual([...result.holds], reasons)
    assert.equal(result.annual, null)
    assert.equal(result.usageOnlyAUD, separate ? '1766.6' : '1927.2')
  }
})

it('applies guaranteed discounts only to their stated base and bills additional fees once', () => {
  const home = settings(
    { solar: false, battery: false },
    { payment: { payOnTime: false, directDebit: false } },
  )
  function read(usage: number, bill: number) {
    return recurringCosts(
      {
        ...tariff,
        automatic: {
          ...automatic,
          guaranteed: { usage, bill, supply: 0 },
          membership: '300',
          metering: '0.10',
        },
      },
      home,
      '2027-01-01',
      Date.parse(at),
    )
  }
  assert.equal(read(10, 0).summer.result.paymentDiscountAUD, '0.528')
  assert.equal(read(0, 10).summer.result.paymentDiscountAUD, '0.638')
  assert.equal(read(10, 0).annualBreakdownAUD?.supply, '741.65')
})
it('adds each seasonal daily price only on its own dates', () => {
  const changes = [
    { from: '10-01', through: '03-31', price: '1.25' },
    { from: '04-01', through: '09-30', price: '0.50' },
  ]
  const year = recurringCosts(
    { ...tariff, automatic: { ...automatic, changes } },
    settings({ solar: false }),
    '2027-01-01',
    Date.parse(at),
  )
  assert.equal(year.annualBreakdownAUD?.supply, '350.9')
})

it('adds the monthly maximum half-hour kW once per day without charging the dedicated load', () => {
  const peak = { from: '16:00' as const, until: '21:00' as const, price: '0.25' }
  const year = recurringCosts(
    { ...tariff, automatic: { ...automatic, peak } },
    settings({ solar: false, battery: false }),
    '2027-01-01',
    Date.parse(at),
  )
  // Each of the four evening hours draws 2 kW. GST applies once.
  assert.equal(year.summer.result.demandAUD, '0.55')
  assert.equal(year.annualBreakdownAUD?.supply, '602.25')
})
it('rebates midday general imports after GST and before rounding', () => {
  const rebate = { from: '11:00', until: '15:00', price: '0.1315' }
  const year = recurringCosts(
    { ...tariff, schedule: { ...tariff.schedule, rebate } },
    settings({ solar: false, battery: false }),
    '2027-01-01',
    Date.parse(at),
  )
  assert.equal(year.summer.result.paymentDiscountAUD, '0.526')
})
it('shares the export allowance across the calendar quarter only when stated', () => {
  const sell = {
    default: null,
    periods: [
      {
        days: 'daily' as const,
        from: '00:00',
        until: '24:00',
        price: '0.10',
        allowance: { firstKWh: 8, excess: '0.01' },
      },
    ],
  }
  const home = settings({ solar: true, battery: false, solarYieldKWhPerKW: 0 })
  home.solarYield = [4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
  function cost(averageMonths?: 1 | 3) {
    return recurringCosts(
      {
        ...tariff,
        schedule: { ...tariff.schedule, sell },
        automatic: { ...automatic, averageMonths },
      },
      home,
      '2027-01-01',
      Date.parse(at),
    ).annualBreakdownAUD!.exports
  }
  assert.equal(cost(1), cost())
  // Only January exports. February and March add 59 × 8 kWh to the upper tier.
  assert.equal(Number(cost(3)) - Number(cost(1)), 42.48)
})

it('includes stored exports in a metered monthly tier and credits both tracks only once', () => {
  const home = settings({ solarYieldKWhPerKW: 6 })
  const band = {
    days: 'daily' as const,
    from: '18:00',
    until: '21:00',
    price: '0.11',
    allowance: { firstKWh: 10, excess: '0.03' },
  }
  const terms = {
    ...tariff,
    creditDates: 'revision' as const,
    automatic: { ...automatic, averageMonths: 1 as const },
    schedule: {
      ...tariff.schedule,
      sell: { default: '0.03', periods: [band] },
      stored: { default: null, periods: [structuredClone(band)] },
      sharedExportTier: 'direct-first' as const,
    },
  }
  const costs = recurringCosts(terms, home, '2027-01-01', Date.parse(at))
  const summer = costs.summer.result
  assert.ok(Number(summer.storedSolarKWh) > 0)
  const expected = Number(summer.storedSolarKWh) * 0.11 + Number(summer.directSolarKWh) * 0.03
  assert.ok(Math.abs(Number(summer.creditAUD) - expected) < 1e-9)
})

it('charges a separate inclusive membership once across the year and tests the waiver', () => {
  // At 16 kWh/day, 3 cents saved per kWh covers $175.20 exactly.
  for (const [daily, difference] of [
    [15, '10.95'],
    [16, '0'],
    [17, '-10.95'],
  ] as const) {
    const home = settings({
      solar: false,
      battery: false,
      summerMiddayKWh: 4,
      heatingKW: 1,
      overnightKWh: 4,
      eveningKWh: daily - 8,
    })
    const cost = (price: string, membership: string | null, greenDaily?: string) => {
      const plan = {
        ...tariff,
        purchaseGST: 'included' as const,
        automatic: { ...automatic, membership, greenDaily },
        schedule: { ...tariff.schedule, buy: { default: price, periods: [] } },
      }
      return recurringCosts(plan, home, '2027-01-01', Date.parse(at)).annual!
    }
    const ordinary = cost('0.33', null)
    const waived = cost('0.30', null)
    const member = cost('0.30', '175.20')
    assert.equal(aud(member - ordinary), difference)
    assert.equal(aud(member - waived), '175.2')
    assert.ok(waived < ordinary)
    assert.equal(aud(cost('0.30', '5.00') - waived), '5')
    assert.equal(aud(cost('0.30', null, '0.1428') - waived), '52.122')
  }
})

it('reconciles the historical Ausgrid Online Member medium bill before the welcome credit', () => {
  // LCL987701MRE1, 1 August 2025. Historical arithmetic only.
  // 365 × ($1.025 + 15 × $0.345) + 12 × $16.49, inclusive of GST.
  const home = settings({
    solar: false,
    battery: false,
    summerMiddayKWh: 4,
    heatingKW: 1,
    overnightKWh: 4,
    eveningKWh: 7,
  })
  const bill = recurringCosts(
    {
      ...tariff,
      purchaseGST: 'included',
      supplyAUD: '1.025',
      automatic: { ...automatic, membership: '197.88' },
      schedule: { ...tariff.schedule, buy: { default: '0.345', periods: [] } },
    },
    home,
    '2027-01-01',
    Date.parse(at),
  )
  assert.equal(aud(bill.annual!), '2460.88')
})

it('counts no income for missing feed-in tariffs only in website estimates with exports', () => {
  const plan = missingFeedIn()
  const cost = (estimateAtListedRates: boolean, exportLimitKW = 10) =>
    recurringCosts(
      plan,
      settings({ solarYieldKWhPerKW: 6, battery: false, exportLimitKW }, { estimateAtListedRates }),
      '2026-12-29',
      Date.parse(at),
    )
  const estimate = cost(true)
  const strict = cost(false)
  assert.ok(strict.holds.has('export-price'))
  assert.equal(strict.summer.result.creditAUD, null)
  assert.ok(Number(estimate.summer.result.directSolarKWh) > 0)
  assert.equal(estimate.summer.result.directSolarKWh, strict.summer.result.directSolarKWh)
  assert.equal(estimate.summer.result.creditAUD, '0')
  assert.equal(estimate.assumedZeroFeedIn, true)
  assert.equal(cost(true, 0).assumedZeroFeedIn, false)
  assert.equal(estimate.annual, cost(false, 0).annual)
  assert.notEqual(estimate.annual, null)
  plan.supplyAUD = null
  assert.deepEqual(cost(true).holds, new Set(['missing-supply']))
})
