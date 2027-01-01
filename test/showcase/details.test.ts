import { it } from 'node:test'
import assert from 'node:assert/strict'
import { priceBands } from '../../site/ui/household.ts'
import {
  dailySupply,
  lineAmount,
  participation,
  planDate,
  planConditions,
  storedSaleNote,
} from '../../site/ui/details.ts'

it('shows plan-specific terms and preserves unfamiliar conditions', () => {
  assert.equal(
    planConditions([
      'meter',
      'network-tariff',
      'eligibility',
      'export-agreement',
      'battery-access',
    ]),
    '',
  )
  assert.equal(
    planConditions([
      'smart-meter',
      'net metering',
      'meter',
      'Check the three-phase service',
      'smart-meter',
    ]),
    'smart meter · net metering · Check the three-phase service',
  )
})

const saleHours = { from: '18:00', until: '21:00' }

it('keeps the summer sale separate from the smaller winter sale and a skipped timer', () => {
  const summer = {
    netAUD: { status: 'indicative' as const, value: '1' },
    effort: ['stored-sale'],
    storedSolarKWh: '10.81',
  }
  const winter = { ...summer, storedSolarKWh: '0.78' }
  const idle = { ...winter, effort: [], storedSolarKWh: '0' }

  assert.equal(
    storedSaleNote(saleHours, summer, winter),
    'Sell 10.81 kWh per summer day and 0.78 kWh per winter day at 18:00\u2060–\u206021:00.',
  )
  assert.equal(
    storedSaleNote(saleHours, summer, idle),
    'Summer · Sell 10.81 kWh 18:00\u2060–\u206021:00.',
  )
  assert.equal(
    storedSaleNote(saleHours, idle, winter),
    'Winter · Sell 0.78 kWh 18:00\u2060–\u206021:00.',
  )
  assert.equal(storedSaleNote(saleHours, idle, idle), undefined)
})

it('withholds a sale amount when the price is held or the quantity is missing', () => {
  const held = {
    netAUD: { status: 'held' as const, reasons: ['export-price'] },
    effort: ['stored-sale'],
    storedSolarKWh: '2',
  }
  const missing = {
    netAUD: { status: 'indicative' as const, value: '1' },
    effort: ['stored-sale'],
    storedSolarKWh: null,
  }
  assert.equal(storedSaleNote(saleHours, held, missing), undefined)
})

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
    sale.map((b) => [b.from, b.until, b.boost, !!b.stored]),
    [
      ['00:00', '24:00', false, false],
      ['18:00', '21:00', false, true],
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
