import { it } from 'node:test'
import assert from 'node:assert/strict'
import { describeDifference, savingFor, pickSaving } from '../../site/ui/savings.ts'

it('uses the exact winner even when the displayed gap rounds to zero', () => {
  const gap = { cheaperKey: 'new', differenceAUD: '0', tie: false }
  assert.equal(describeDifference(gap, 'new'), 'Under 1¢ less')
  assert.equal(
    describeDifference({ ...gap, cheaperKey: 'old', differenceAUD: '-0.0001' }, 'new'),
    'Under 1¢ more',
  )
  assert.equal(describeDifference({ ...gap, cheaperKey: null, tie: true }, 'new'), 'Same cost')
})

const summer = { differenceAUD: '70', cheaperKey: 'new', tie: false }
const winter = { differenceAUD: '-20.001', cheaperKey: 'old', tie: false }
const gap = {
  status: 'indicative' as const,
  keys: ['old', 'new'] as const,
  close: true,
  differenceAUD: '49.999',
  cheaperKey: 'new',
  tie: false,
  summer,
  winter,
  seasonalTradeOff: true,
}
const reference = {
  key: 'old',
  status: 'indicative' as const,
  annualAUD: '150',
  savingsAUD: { new: '49.999' },
  differences: { new: gap },
}
const alternative = {
  facts: { key: 'new' },
  annualAUD: { status: 'indicative' as const, value: '100.001' },
  blocks: [],
  visible: true,
}

it('keeps a close annual result, both seasonal totals and the reversal before rounding', () => {
  assert.deepEqual(savingFor(reference, alternative), {
    kind: 'less',
    text: '$50.00 less',
    close: true,
    summer: '$70.00 less',
    winter: '$20.00 more',
    reversal: true,
  })
  const disabled = { ...reference, differences: { new: { ...gap, close: false } } }
  assert.partialDeepStrictEqual(savingFor(disabled, alternative), { close: false })
})

it('never subtracts a priced alternative without its exact reference difference', () => {
  assert.equal(savingFor(reference, { ...alternative, facts: { key: 'old' } }).kind, 'current')
  const other = { ...alternative, facts: { key: 'other' } }
  assert.equal(savingFor(reference, other).kind, 'held')
  assert.equal(
    savingFor(reference, { ...other, blocks: ['closed'] }).text,
    'Closed to new customers',
  )
  assert.equal(savingFor(reference, { ...other, visible: false }).text, 'Outside filters')
  assert.equal(
    savingFor(reference, { ...other, annualAUD: { status: 'held', reasons: ['missing-supply'] } })
      .text,
    'Main daily supply charge missing',
  )
  const missing = { key: 'household', status: 'held' as const, reasons: ['export-price'] }
  assert.equal(savingFor(missing, alternative).text, 'Confirm export credit and dates')
})

it('compares each pick for its own period and only against a known reference', () => {
  assert.equal(pickSaving(reference, 'new', 'annual'), 'Save $50.00')
  assert.equal(pickSaving(reference, 'new', 'summer'), 'Save $70.00')
  assert.equal(pickSaving(reference, 'new', 'winter'), '$20.00 more')
  assert.equal(pickSaving(reference, 'old', 'winter'), 'Current plan')
  assert.equal(pickSaving(reference, 'absent', 'annual'), undefined)
  assert.equal(pickSaving(null, 'new', 'annual'), undefined)
  assert.equal(
    pickSaving(
      {
        ...reference,
        differences: { new: { ...gap, summer: { ...summer, tie: true, cheaperKey: null } } },
      },
      'new',
      'summer',
    ),
    'Same cost',
  )
})
