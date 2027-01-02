import assert from 'node:assert/strict'
import { it } from 'node:test'
import { kWh } from './day.ts'
import { scale } from '../billing/money.ts'
import { recurring, settings, at } from '../../test/fixtures/national.ts'
import { recurringCosts } from './recurring.ts'
import { eveningChange, annualGap } from './difference.ts'

const dollar = 10n * kWh * scale
const plan = (key: string, summer: bigint, winter: bigint) => ({
  facts: { key },
  costs: { annual: summer + winter, summer: { net: summer }, winter: { net: winter } },
})
const a = plan('a', -5n * dollar, 10n * dollar)
for (const sign of [-1n, 1n]) {
  for (const step of [-1n, 0n, 1n]) {
    it('compares signed ' + sign + ' × ($50 plus ' + step + ' exact units) before rounding', () => {
      const gap = sign * (50n * dollar + step)
      const b = plan('b', 0n, 5n * dollar - gap)
      const result = annualGap(a, b, 50)
      assert.equal(result.status, 'indicative')
      assert.equal(result.differenceAUD, sign === 1n ? '50' : '-50')
      assert.equal(result.cheaperKey, sign === 1n ? 'b' : 'a')
      assert.equal(result.close, step < 0n)
      assert.equal(result.tie, false)
    })
  }
}
it('retains exact ties and seasonal reversals even with the close label disabled', () => {
  const b = plan('b', 0n, 5n * dollar)
  for (const threshold of [0, 0.01, 50]) {
    const result = annualGap(a, b, threshold)
    assert.equal(result.status, 'indicative')
    assert.equal(result.tie, true)
    assert.equal(result.cheaperKey, null)
    assert.equal(result.close, threshold > 0)
    assert.equal(result.seasonalTradeOff, true)
    assert.equal(result.summer.differenceAUD, '-5')
    assert.equal(result.winter.cheaperKey, 'b')
  }
})
it('never identifies an unavailable or unpriced pair as close', () => {
  const b = plan('b', 0n, 0n)
  assert.deepEqual(annualGap(a, undefined, 50), { status: 'held', reason: 'incomparable' })
  assert.deepEqual(annualGap({ ...b, costs: { ...b.costs, annual: null } }, a, 50), {
    status: 'held',
    reason: 'incomparable',
  })
})

it('flags a close alternative behind tied versions only when all evening prices are available', () => {
  const home = {
    ...settings({ solar: false, usableKWh: 4, reserveKWh: 0 }),
    usageRegion: 'SA' as const,
    eveningKWh: 3.2,
    heatingKW: 0.55,
    summerMiddayKWh: 2.6,
    overnightKWh: 2,
  }
  const date = '2027-01-01'
  const instant = Date.parse(at)
  function priced(peak: string, supplyAUD: string) {
    const facts = recurring()
    facts.key = peak
    facts.supplyAUD = supplyAUD
    facts.imports = null
    facts.directAUDPerKWh = null
    facts.schedule = {
      clock: 'LOCAL',
      buy: {
        default: '0.20',
        periods: [
          { from: '16:00', until: '20:00', days: 'daily', price: peak },
          { from: '11:00', until: '15:00', days: 'daily', price: '0', allowance: 'uncapped' },
        ],
      },
      sell: { default: '0', periods: [] },
    }
    return { facts, costs: recurringCosts(facts, home, date, instant) }
  }
  const expensive = priced('0.9', '0')
  const flat = priced('0.20', '0.04')
  // 4 kWh covers the ordinary evening. The busy profile adds
  // $125.95352 in annual peak premiums. Weight it once in four,
  // then subtract 365 × 4.4 cents in additional supply charges.
  const plans = [expensive, expensive, flat]
  assert.equal(eveningChange(plans, home, date, instant, 16.06), undefined)
  assert.deepEqual(eveningChange(plans, home, date, instant, 16.07), {
    key: '0.20',
    savingAUD: '15.42838',
  })
  assert.equal(eveningChange(plans, { ...home, battery: false }, date, instant, 50), undefined)
  flat.facts.supplyAUD = null
  assert.equal(eveningChange(plans, home, date, instant, 50), undefined)
})
