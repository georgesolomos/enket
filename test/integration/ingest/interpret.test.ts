import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import sample from '../../../audit/sample.json' with { type: 'json' }
import home from '../../../examples/home.json' with { type: 'json' }
import { detail, deferred } from '../../../src/ingest/source.ts'
import { interpret } from '../../../src/interpret/rules.ts'
import { assessEffort } from '../../../src/interpret/preferences.ts'
import { preferences } from '../../../src/preferences.ts'

const fixture = (name: string) => structuredClone(sample.find((p) => p.example === name)!)

function example(input: string | ReturnType<typeof fixture>) {
  const row = typeof input === 'string' ? fixture(input) : input
  return detail.parse({
    ...row,
    displayName: row.example,
    fuelType: 'ELECTRICITY',
    customerType: 'RESIDENTIAL',
  })
}
function freeWindow() {
  const row = fixture('free-window')
  const period = row.electricityContract.tariffPeriod[0]!
  assert.ok('timeOfUseRates' in period)
  const zeroBand = period.timeOfUseRates[2]!
  return { row, zeroBand }
}

const cautious = preferences.parse(home)
describe('Published rates and adjustments', () => {
  it('mix adjusted imports with scheduled exports without publishing estimated usage prices', () => {
    const d = example('free-window')
    d.displayName = 'Solar: Variable Prices (estimate)'
    d.electricityContract['variation'] =
      'Base rate with monthly PEA based on usage vs 5-min wholesale prices. 0c/kWh 12pm-3pm up to 8kWh/hr.'
    const x = interpret(d)
    assert.equal(deferred('example', d, 1), true)
    assert.equal(deferred('example', d, 2), false)
    assert.equal(x.imports.basis, 'adjusted')
    assert.deepEqual(x.imports.bands, [])
    assert.equal(x.freeImport[0]?.status, 'verify')
    assert.equal(x.unverifiedTerms[0]?.kWhPerHour, '8')
    assert.equal(x.exports.basis, 'published')
    assert.equal(x.exports.bands[0]?.rates[0]?.unitPrice, '0.15')
    const fits = assessEffort(x, cautious)
    assert.ok(fits.some((f) => f.appliesTo === 'imports' && f.fit === 'conflict'))
    assert.ok(fits.some((f) => f.appliesTo === 'exports' && f.fit === 'schedule-acceptable'))
    const open = preferences.parse({
      ...home,
      operatingPreferences: { ...home.operatingPreferences, marketExposure: 'allow' },
    })
    assert.ok(!assessEffort(x, open).some((f) => f.fit === 'conflict'))
  })

  it('wholesale export estimates cannot hide a usable import window', () => {
    const d = example('free-window')
    d.electricityContract['solarFeedInTariff'] = [
      {
        ...fixture('wholesale').electricityContract.solarFeedInTariff[0],
        description: 'Estimated wholesale export price',
      },
    ]
    const x = interpret(d)
    assert.equal(x.exports.basis, 'wholesale')
    assert.deepEqual(x.exports.bands, [])
    assert.equal(x.freeImport[0]?.volume, 24)
    assert.equal(x.freeImport[0]?.period, 'P1D')
    assert.equal(x.freeImport[0]?.windows?.[0]?.startTime, '12:00')
    assert.equal(x.freeImport[0]?.status, 'listed')
    assert.equal(interpret(example('wholesale')).imports.basis, 'wholesale')
  })

  it('VPP offers assume participation and keep benefits separate from the baseline', () => {
    const d = example('vpp')
    d.displayName = 'Example VPP'
    d.planId = 'other@EME'
    const incentives = [
      {
        eligibility:
          '10 cents/kWh applies to the first 15 kWh of exports between 6pm-9pm (Local Time) everyday, and is inclusive of any other Feed-in tariff as applicable in Energy Plan.',
      },
      {
        description: '$1/Day when imports are 0.03 kWh/hour or less, between 6pm-9pm (Local Time).',
      },
      { description: 'Critical peak-export event.' },
    ]
    d.electricityContract['incentives'] = incentives
    const x = interpret(d)
    assert.equal(x.exports.bands[0]?.rates[0]?.unitPrice, '0.02')
    assert.equal(x.unverifiedTerms[0]?.kind, 'inclusive-export')
    assert.equal(x.unverifiedTerms[0]?.dailyKWh, '15')
    assert.equal(x.unverifiedTerms[1]?.maxKWhPerHour, '0.03')
    const factors = assessEffort(x, cautious)
    assert.equal(x.vpp.participation, 'assumed-required')
    assert.ok(factors.some((f) => f.kind === 'events' && f.fit === 'extra-attention'))
    assert.ok(factors.some((f) => f.kind === 'control' && f.fit === 'conflict'))
    incentives[0]!.eligibility += ' Exceptions apply.'
    assert.ok(!interpret(d).unverifiedTerms.some((f) => f.kind === 'inclusive-export'))
  })

  it('preserve original decimals, demand risk and ambiguous export grouping', () => {
    const { row, zeroBand } = freeWindow()
    zeroBand.rates[0]!.unitPrice = '0.00000001'
    const x = interpret(example(row))
    assert.equal(x.freeImport.length, 0)
    assert.ok(x.imports.issues.some((i) => i.reason.includes('near-zero')))
    assert.equal(x.imports.bands[2]?.rates[0]?.unitPrice, '0.00000001')
    assert.ok(interpret(example('demand')).effort.some((e) => e.kind === 'demand'))
    assert.ok(
      interpret(example('tiered-export')).exports.issues.some((e) =>
        e.reason.includes('tier order'),
      ),
    )
  })

  it('malformed data is isolated and missing fields are never inferred as zero', () => {
    const { row, zeroBand } = freeWindow()
    zeroBand.timeOfUse[0]!.endTime = '26:30'
    const d = example(row)
    const x = interpret(d)
    assert.ok(x.imports.issues.some((i) => i.reason.startsWith('Invalid')))
    assert.equal(x.freeImport.length, 0)
    assert.ok(x.timedExport.length > 0)
    delete d.electricityContract['solarFeedInTariff']
    assert.equal(interpret(d).exports.basis, 'unresolved')
  })
})

describe('VPP participation', () => {
  it('keeps the reviewed standard revisions optional without transferring access by name or ID', () => {
    const d = example('vpp')
    d['type'] = 'MARKET'
    for (const [planId, lastUpdated, displayName] of [
      [
        'GLO1127666MRE2@EME',
        '2026-07-03T07:56:29.600Z',
        'ZEROHERO VPP Residential (Flexible Rate)-SAPN',
      ],
      [
        'GLO1127667MRE2@EME',
        '2026-07-03T07:57:15.594Z',
        'ZEROHERO VPP Residential (Flexible Rate CTL)-SAPN',
      ],
    ] as const) {
      Object.assign(d, { planId, lastUpdated, displayName })
      const x = interpret(d)
      assert.equal(x.vpp.basis, 'manual')
      assert.ok(assessEffort(x, cautious).some((f) => f.fit === 'skip-vpp'))
      for (const change of [
        { planId: 'new@EME' },
        { lastUpdated: '2026-12-01T00:00:00Z' },
        { displayName: 'ZEROHERO Plus VPP' },
        { type: 'STANDING' },
      ])
        assert.equal(interpret({ ...d, ...change }).vpp.participation, 'assumed-required')
    }
  })

  it('flags a battery connection obligation when the household declines participation', () => {
    const d = example('vpp')
    d['type'] = 'MARKET'
    d.displayName = 'ZEROHERO VPP Residential (Flexible Rate)-SAPN'
    d.planId = 'GLO1127666MRE2@EME'
    d.lastUpdated = '2026-07-03T07:56:29.600Z'
    d.electricityContract['terms'] =
      'VPP add-on is available. You must connect your battery to our VPP.'

    const changed = interpret(d)
    assert.equal(changed.vpp.conflict, 'review-contradicted')
    assert.ok(
      assessEffort(changed, cautious).some((f) => f.kind === 'control' && f.fit === 'conflict'),
    )
  })

  it('holds the scoped exception when an incentive contradicts the reviewed revision', () => {
    const d = example('vpp')
    d['type'] = 'MARKET'
    d.displayName = 'ZEROHERO VPP Residential (Flexible Rate)-SAPN'
    d.planId = 'GLO1127666MRE2@EME'
    d.lastUpdated = '2026-07-03T07:56:29.600Z'
    d.electricityContract['terms'] = 'VPP events may be offered. A smart meter is required.'
    assert.equal(interpret(d).vpp.basis, 'manual')

    d.electricityContract['incentives'] = [
      { eligibility: 'VPP add-on participation is mandatory.' },
    ]
    const changed = interpret(d)
    assert.equal(changed.vpp.conflict, 'review-contradicted')
    assert.ok(
      assessEffort(changed, cautious).some((f) => f.kind === 'control' && f.fit === 'conflict'),
    )
  })

  it('ZEROHERO participation fact does not waive other VPP requirements', () => {
    const d = example('vpp')
    d.planId = 'other@EME'
    d.displayName = 'ZEROHERO Plus VPP'
    assert.equal(interpret(d).vpp.participation, 'assumed-required')
    d.displayName = 'ZEROHERO VPP'
    d.brand = 'other'
    assert.equal(interpret(d).vpp.participation, 'assumed-required')
  })

  it('an optional VPP add-on alone does not require enrolment', () => {
    const d = example('flat')
    assert.equal(interpret(d).vpp.participation, 'not-indicated')
    d.electricityContract['incentives'] = [
      { description: 'Virtual Power Plant (VPP) add-on available' },
    ]
    assert.equal(interpret(d).vpp.participation, 'optional')
    d.electricityContract['terms'] = 'You must join the VPP.'
    assert.equal(interpret(d).vpp.participation, 'assumed-required')
  })
})
