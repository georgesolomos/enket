import { it } from 'node:test'
import assert from 'node:assert/strict'
import { priceBands } from '../../site/ui/household.ts'
import { dailySupply, lineAmount, participation, planDate } from '../../site/ui/details.ts'

it('shows GST on the daily supply once, preserving a missing or zero charge', () => {
  assert.equal(dailySupply({ supplyAUD: '1.8823', purchaseGST: 'add-10-percent' }), '$2.07')
  assert.equal(dailySupply({ supplyAUD: '1.50', purchaseGST: 'included' }), '$1.50')
  assert.equal(dailySupply({ supplyAUD: null, purchaseGST: 'included' }), 'Unknown')
  assert.equal(dailySupply({ supplyAUD: '0', purchaseGST: 'add-10-percent' }), '$0.00')
  assert.equal(dailySupply({ supplyAUD: '0.15', purchaseGST: 'add-10-percent' }), '$0.17')
})

it('credits reduce the bill without turning an unknown credit into zero', () => {
  assert.equal(lineAmount('3.364556232687', 'credit'), '−$3.36')
  assert.equal(lineAmount('0', 'credit'), '$0.00')
  assert.equal(lineAmount(null, 'credit'), 'Unknown')
  assert.equal(lineAmount('0.004', 'credit'), 'Under 1¢ credit')
  assert.equal(lineAmount('0.004', 'charge'), 'Under 1¢')
})

it('keeps battery-only export periods distinct even without a price boost', () => {
  const schedule = {
    clock: 'LOCAL' as const,
    buy: { default: '0.3', periods: [] },
    sell: { default: '0.05', periods: [] },
    stored: {
      default: null,
      periods: [{ from: '18:00', until: '21:00', days: 'daily' as const, price: '0.05' }],
    },
  }
  const sale = priceBands(schedule, true, '2027-01-01', 'Australia/Adelaide').filter(
    (b) => b.track === 'sell',
  )
  assert.deepEqual(
    sale.map((b) => [b.from, b.boost, !!b.stored]),
    [
      ['00:00', false, false],
      ['18:00', false, true],
      ['21:00', false, false],
    ],
  )
})

it('keeps uncertain control terms and the local effective date on the exact version', () => {
  assert.equal(participation('not-indicated'), 'Not stated')
  assert.equal(participation('assumed-required'), 'May be required')
  assert.equal(participation('required'), 'Required')
  assert.equal(participation('optional'), 'Optional')
  const at = '2026-06-30T14:30:00Z'
  assert.equal(planDate(at, 'Australia/Adelaide'), '1 July 2026')
  assert.equal(planDate(at, null), '30 June 2026 UTC')
})
