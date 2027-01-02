import { it } from 'node:test'
import assert from 'node:assert/strict'
import {
  changedLeaders,
  changesSince,
  structureOf,
  lostComparisons,
  investigation,
} from '../../../audit/market/monitor.ts'
import { recurring } from '../../fixtures/national.ts'
const source = { ...recurring(), lastUpdated: '2027-01-01T00:00:00Z' }
const row = {
  ...source,
  codes: ['2113', '2114'],
  homes: Array.from({ length: 4 }, () => ({ status: 'annual' })),
}
it('flags a lost ranking only for the affected site and ownership, even with an unchanged tariff', () => {
  const next = {
    ...row,
    codes: ['2113'],
    homes: [{ status: 'partial', reasons: ['meter'] }, ...row.homes.slice(1)],
  }
  const losses = lostComparisons([row], [next, { ...row, codes: ['2114'] }])
  assert.equal(losses.length, 1)
  assert.equal(losses[0]?.postcode, '2113')
  assert.equal(losses[0]?.sameSource, true)
  assert.deepEqual(losses[0]?.lost, [{ home: 0, status: 'partial', reasons: ['meter'] }])
  assert.equal(lostComparisons([row], [])[0]?.lost.length, 4)
  assert.throws(() => lostComparisons([row, row], []), /Duplicate/)
  assert.throws(() => lostComparisons([row], [{ ...row, homes: [] }]), /Incomplete/)
})
it('detects a new charge structure independently of a change in price or retailer words', () => {
  const shape = (price: string, unit: string) =>
    structureOf({
      ...source,
      brand: 'Test',
      displayName: 'Name',
      customerType: 'RESIDENTIAL',
      fuelType: 'ELECTRICITY',
      electricityContract: {
        tariffPeriod: [{ rateBlockUType: 'singleRate', rates: [{ price, measureUnit: unit }] }],
      },
    })
  const structure = shape('1', 'KWH')
  assert.equal(structure, shape('2', 'KWH'))
  assert.notEqual(structure, shape('1', 'KVA'))
  const result = changesSince(
    [{ ...source, structure }],
    [
      { ...source, structure, sha256: 'new' },
      { ...source, planId: 'other', structure: shape('1', 'KVA') },
    ],
  )
  assert.equal(result.changes.length, 2)
  assert.equal(result.newStructures.length, 1)
  assert.equal(investigation('meter charge depends on installation').work, 'evidence')
  assert.equal(investigation('unknown rule').work, 'engine')
})
it('tracks the loss of a partial cost separately from losing an annual rank', () => {
  const partial = { ...row, codes: ['2113'], homes: [{ status: 'partial' }, ...row.homes.slice(1)] }
  const held = { ...partial, homes: [{ status: 'gap' }, ...row.homes.slice(1)] }
  assert.deepEqual(lostComparisons([partial], [held])[0]?.lost, [
    { home: 0, previous: 'partial', status: 'gap', reasons: [] },
  ])
  assert.equal(lostComparisons([partial], [row]).length, 0)
})

it('distinguishes changes to a tie, price alone, and loss of the last choice', () => {
  const price = (planId: string, value: string) => ({
    ...row,
    planId,
    codes: ['2113'],
    homes: [{ status: 'annual', value }, ...row.homes.slice(1).map(() => ({ status: 'gap' }))],
  })
  const a = price('A', '-12')
  const b = price('B', '-12')
  assert.deepEqual(changedLeaders([a, b], [b, a]), [])
  assert.equal(changedLeaders([a, b], [a])[0]?.choice, true)
  assert.equal(changedLeaders([a], [price('A', '0')])[0]?.choice, false)
  assert.equal(changedLeaders([a], [])[0]?.after, null)
  assert.throws(() => changedLeaders([row], []), /annual amount/)
})
