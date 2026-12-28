import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { fixedDetail } from '../../test/fixtures/detail.ts'
import { interpret } from './rules.ts'

describe('Published numbers contradicted by offer wording', () => {
  for (const [field, wording, basis] of [
    ['terms', 'Your usage price is an estimate.', 'unresolved'],
    ['variation', 'Imports follow the wholesale market.', 'wholesale'],
    ['displayName', 'Residential spot price', 'unresolved'],
  ] as const) {
    it('withholds usage while keeping the independent feed-in rate for ' + wording, () => {
      const d = fixedDetail()
      if (field === 'displayName') d.displayName = wording
      else d.electricityContract[field] = wording
      const result = interpret(d)
      assert.equal(result.imports.basis, basis)
      assert.equal(
        result.imports.source,
        field === 'displayName' ? '/displayName' : '/electricityContract/' + field,
      )
      assert.deepEqual(result.imports.bands, [])
      assert.equal(result.exports.basis, 'published')
      assert.equal(result.exports.bands[0]?.rates[0]?.unitPrice, '0.02')
    })
  }

  it('keeps fixed usage when only the export price is estimated', () => {
    const d = fixedDetail()
    d.displayName = 'Residential export estimate'
    const result = interpret(d)
    assert.equal(result.imports.basis, 'published')
    assert.equal(result.imports.bands[0]?.rates[0]?.unitPrice, '0.32')
    assert.equal(result.exports.basis, 'unresolved')
    assert.deepEqual(result.exports.bands, [])
  })
})
