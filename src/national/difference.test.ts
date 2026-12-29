import assert from 'node:assert/strict'
import { it } from 'node:test'
import { kWh } from './day.ts'
import { scale } from '../billing/money.ts'
import { annualGap } from './difference.ts'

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
