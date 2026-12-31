import assert from 'node:assert/strict'
import { it } from 'node:test'
import { billInput, readBill, dayChoices } from '../../site/ui/bill-input.ts'
import { rateDraft, newPeriod } from '../../site/ui/household.ts'
import { coast } from '../fixtures/national.ts'

const home = { ...coast, solar: true }
const bill = {
  ...coast,
  name: 'Home',
  supplyAUD: '1.23456789',
  usageAUDPerKWh: '0.30000001',
  directAUDPerKWh: '0.00',
  periods: {
    buy: [
      {
        from: '11:00',
        until: '14:00',
        days: 'daily' as const,
        price: '0.00',
        allowance: { firstKWh: 24, excess: '0.32500001' },
      },
    ],
    sell: [{ from: '16:00', until: '19:00', days: 'weekdays' as const, price: '0.25' }],
  },
}
it('moves the decimal point exactly for rates, preserving supply and kWh', () => {
  const input = billInput(rateDraft(home, bill))
  assert.equal(input.buy.base, '30.000001')
  assert.equal(input.sell.base, '0')
  assert.equal(input.buy.rows[0]!.excess, '32.500001')
  assert.equal(input.sell.rows[0]!.price, '25')
  assert.deepEqual(readBill(input, home).result.data, bill)
  input.buy.base = '999999.999999'
  input.sell.base = '0.000001'
  const parsed = readBill(input, home).result.data!
  assert.equal(parsed.usageAUDPerKWh, '9999.99999999')
  assert.equal(parsed.directAUDPerKWh, '0.00000001')
})
it('keeps a blank credit unknown and rejects malformed cents instead of accepting dollars', () => {
  const input = billInput(rateDraft(home, bill))
  input.sell.base = ' '
  assert.equal(readBill(input, home).result.data!.directAUDPerKWh, undefined)
  for (const value of ['0.0000001', '1e2', '-2', '1000000', '0.1234567', 'abc']) {
    input.sell.base = value
    assert.equal(readBill(input, home).result.success, false, value)
  }
})
it('holds the active edit out of the preview on conflict even when editing the first row', () => {
  const input = billInput(rateDraft(home, bill))
  const row = input.buy.rows[0]!
  input.buy.rows.push({ ...newPeriod(), from: '13:30', until: '15:00', price: '20' })
  const state = readBill(input, home, row)
  assert.match(state.issue!.message, /overlap/)
  assert.equal(state.issue?.field, 'from')
  assert.equal(state.result.success, false)
  assert.deepEqual(state.preview?.periods?.buy, [
    { from: '13:30', until: '15:00', days: 'daily', price: '0.20' },
  ])
  row.until = '13:30'
  assert.equal(readBill(input, home, row).result.success, true)
})
it('needs specific days for overnight carry but no selector for daily or hidden periods', () => {
  const input = billInput(rateDraft(home, bill))
  assert.equal(dayChoices(input, true), 'groups')
  assert.equal(dayChoices(input, false), 'daily')
  input.sell.rows[0]!.until = '05:00'
  assert.equal(dayChoices(input, true), 'week')
  input.sell.rows[0]!.days = 'daily'
  assert.equal(dayChoices(input, true), 'daily')
})

it('maps each invalid period value to the field that can correct it', () => {
  const input = billInput(rateDraft(home, bill))
  const row = input.buy.rows[0]!
  for (const [patch, field] of [
    [{ from: '' }, 'from'],
    [{ until: '' }, 'until'],
    [{ until: row.from }, 'until'],
    [{ price: '-1' }, 'price'],
    [{ limit: 'standard' }, 'limit'],
    [{ first: '0' }, 'first'],
    [{ first: '0.001' }, 'first'],
    [{ excess: '-1' }, 'excess'],
  ] as const) {
    const previous = { ...row }
    Object.assign(row, patch)
    assert.equal(readBill(input, home, row).issue?.field, field)
    Object.assign(row, previous)
  }
})

it('drops a free-only answer on a paid rate and retains a deliberate paid tier', () => {
  const input = billInput(rateDraft(home, bill))
  const row = input.buy.rows[0]!
  row.price = '15'
  const period = () => readBill(input, home, row).result.data?.periods?.buy[0]
  assert.deepEqual(period()?.allowance, { firstKWh: 24, excess: '0.32500001' })
  row.limit = 'uncapped'
  assert.equal(period()?.price, '0.15')
  assert.equal(period()?.allowance, undefined)
})
