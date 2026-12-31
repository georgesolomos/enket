import { it } from 'node:test'
import assert from 'node:assert/strict'
import { partialSummary } from '../../site/partial.ts'

const priced = { netAUD: { status: 'indicative' as const, value: '2' }, excessHouseKWh: '0' }
const limited = {
  netAUD: { status: 'held' as const, reasons: ['import-limit'] },
  excessHouseKWh: null,
}
const excess = {
  netAUD: { status: 'held' as const, reasons: ['unknown-excess'] },
  excessHouseKWh: '0.2',
}
const steady = { label: 'Steady', summer: priced, winter: limited, annualAUD: limited.netAUD }

it('keeps a priced season without inventing an excess price question or a yearly pick', () => {
  const summary = partialSummary([steady, { ...steady, label: 'Timed' }], 4)
  assert.equal(summary.facts[0].value, 'Unavailable')
  assert.match(summary.facts[0].note, /4\skW/)
  assert.equal(summary.facts[1].value, 'Daily costs available')
  assert.equal(summary.facts[2].value, 'Demand exceeds import limit')
  assert.equal(summary.check, undefined)
})

it('identifies the only supported estimate without ranking it', () => {
  const timed = {
    label: 'Timed',
    summer: priced,
    winter: priced,
    annualAUD: { status: 'indicative' as const, value: '730' },
  }
  const summary = partialSummary([steady, timed], 4.7)
  assert.equal(summary.facts[0].label, 'Only yearly estimate')
  assert.equal(summary.facts[0].value, 'Timed')
  assert.equal(
    summary.facts[0].note,
    '$730.00 per year at listed rates. Other matching costs are unavailable.',
  )
  assert.match(summary.facts[2].note, /Steady/)
  assert.match(summary.facts[2].note, /import limit/i)
})

it('explains both a connection cap and a missing price without treating missing energy as zero', () => {
  const timed = {
    ...steady,
    label: 'Timed',
    summer: excess,
    winter: priced,
    annualAUD: excess.netAUD,
  }
  const summary = partialSummary([{ ...steady, summer: excess }, timed], 6.1, 24)
  assert.match(summary.facts[1].note, /0.2 kWh above/)
  assert.match(summary.facts[2].note, /import limit/i)
  assert.match(summary.check ?? '', /24 kWh/)
  assert.doesNotMatch(partialSummary([timed], 6.1).check ?? '', /24 kWh/)
})

it('keeps supported days visible without picking a winner among held yearly prices', () => {
  const example = { ...steady, summer: limited }
  const summary = partialSummary([steady, { ...steady, label: 'Other' }, example], 4)
  assert.equal(summary.facts[1].value, 'Some daily costs available')
  assert.equal(summary.facts[0].value, 'Unavailable')
})
