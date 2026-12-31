import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { plan } from '../../examples/opportunities.ts'
import { fixedDetail } from '../../test/fixtures/detail.ts'
import { interpret } from './rules.ts'

describe('Published numbers contradicted by offer wording', () => {
  for (const [field, wording, basis] of [
    ['terms', 'Your usage price is an estimate.', 'unresolved'],
    ['variation', 'Imports follow the wholesale market.', 'wholesale'],
    ['displayName', 'Residential spot price', 'unresolved'],
    ['terms', 'Electricity rates follow wholesale spot prices', 'wholesale'],
    ['variation', 'Electricity rates follow wholesale spot prices', 'wholesale'],
    ['terms', 'Electricity rates are estimates', 'unresolved'],
    ['variation', 'Electricity rates are estimates', 'unresolved'],
  ] as const) {
    it('holds only imports for ' + field + ' · ' + wording, () => {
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
      assert.ok(result.imports.issues.some((issue) => issue.path === result.imports.source))
      assert.equal(result.exports.basis, 'published')
      assert.equal(result.exports.bands[0]?.rates[0]?.unitPrice, '0.02')
    })
  }

  for (const [terms, imports, exports] of [
    ['Estimated annual electricity consumption is 5,000 kWh.', 'published', 'published'],
    ['Electricity rates are fixed but annual consumption is estimated.', 'published', 'published'],
    ['Electricity export rates follow wholesale prices.', 'published', 'wholesale'],
    ['Feed-in electricity rates are estimates.', 'published', 'unresolved'],
    ['Electricity rates for exports follow spot prices.', 'published', 'wholesale'],
    ['Electricity rates are not fixed and follow spot prices.', 'wholesale', 'published'],
    ['Electricity rates and feed-in rates are estimates.', 'unresolved', 'unresolved'],
    [
      'Electricity rates follow spot prices. Feed-in rates are estimates.',
      'wholesale',
      'unresolved',
    ],
    ['Electricity rates are fixed while exports follow spot prices.', 'published', 'wholesale'],
    ['Electricity rates are fixed and export rates are estimates.', 'published', 'unresolved'],
    ['Electricity rates are fixed and annual consumption is estimated.', 'published', 'published'],
    ['Electricity rates are estimates but export rates are fixed.', 'unresolved', 'published'],
  ]) {
    it('distinguishes purchase and sale prices for ' + terms, () => {
      const d = fixedDetail()
      d.electricityContract['terms'] = terms
      const result = interpret(d)
      assert.equal(result.imports.basis, imports)
      assert.equal(result.exports.basis, exports)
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

it('keeps the event and export leads beside compulsory membership without granting a reward', () => {
  const d = fixedDetail()
  const statement = 'Customers must join a VPP add-on. Dispatch events can earn an export credit.'
  d.electricityContract['terms'] = statement

  const result = interpret(d)
  const path = '/electricityContract/terms'
  assert.deepEqual(
    result.leads,
    ['vpp', 'event', 'premium-export'].map((kind) => ({ path, statement, kind })),
  )
  assert.equal(result.vpp.participation, 'assumed-required')
  assert.deepEqual(
    result.effort.map((e) => [e.kind, e.appliesTo]),
    [
      ['events', 'benefit'],
      ['control', 'eligibility'],
    ],
  )
  assert.deepEqual(result.unverifiedTerms, [])
  assert.equal(result.exports.bands[0]?.rates[0]?.unitPrice, '0.02')
})

it('requires an explicit standing class to bypass the Flow adjustment check', () => {
  const d = fixedDetail()
  d.brand = 'flow-power'
  Reflect.deleteProperty(d, 'type')
  assert.equal(interpret(d).imports.basis, 'unresolved')
  d['type'] = 'STANDING'
  assert.equal(interpret(d).imports.basis, 'published')
})
it('keeps a zero as a lead on missing or unsupported clocks', () => {
  const d = structuredClone(plan.detail)
  const period = d.electricityContract.tariffPeriod[0]!
  for (const band of period['timeOfUseRates'] as object[]) Object.assign(band, { period: 'P1D' })
  assert.equal(interpret(d).freeImport[0]?.status, 'listed')
  for (const clock of [undefined, 'UTC']) {
    d.electricityContract['timeZone'] = clock
    assert.equal(interpret(d).freeImport[0]?.status, 'verify')
  }
})

for (const [wording, side, basis] of [
  ['Usage price is estimated', 'imports', 'unresolved'],
  ['Export credits follow wholesale prices', 'exports', 'wholesale'],
  ['Monthly PEA applies to exports', 'exports', 'adjusted'],
  ['Feed-in tariff is an estimate', 'exports', 'unresolved'],
] as const) {
  it('keeps only the affected side held for ' + wording, () => {
    const d = fixedDetail()
    d.electricityContract['variation'] = wording
    const result = interpret(d)
    assert.equal(result[side].basis, basis)
    assert.equal(result[side === 'imports' ? 'exports' : 'imports'].basis, 'published')
  })
}
