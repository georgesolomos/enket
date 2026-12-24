import test from 'node:test'
import assert from 'node:assert/strict'
import sample from '../audit/sample.json' with { type: 'json' }
import home from '../examples/home.json' with { type: 'json' }
import { detail, deferred } from '../src/ingest/source.ts'
import { interpret } from '../src/interpret/rules.ts'
import { assessEffort } from '../src/interpret/preferences.ts'
import { preferences } from '../src/preferences.ts'

function example(name: string) {
  const row = structuredClone(sample.find((p) => p.example === name)!)
  return detail.parse({
    ...row,
    displayName: name,
    fuelType: 'ELECTRICITY',
    customerType: 'RESIDENTIAL',
  })
}
const cautious = preferences.parse(home)
test('mix adjusted imports with scheduled exports without publishing estimated usage prices', () => {
  const d = example('free-window')
  d.displayName = 'Solar: Variable Prices (estimate)'
  d.electricityContract.variation =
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

test('wholesale export estimates cannot hide a usable import window', () => {
  const d = example('free-window')
  d.electricityContract.solarFeedInTariff = [
    {
      ...example('wholesale').electricityContract.solarFeedInTariff[0],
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

test('VPP offers assume participation and keep benefits separate from the baseline', () => {
  const d = example('vpp')
  d.displayName = 'Example VPP'
  d.planId = 'other@EME'
  d.electricityContract.incentives = [
    {
      eligibility:
        '10 cents/kWh applies to the first 15 kWh of exports between 6pm-9pm (Local Time) everyday, and is inclusive of any other Feed-in tariff as applicable in Energy Plan.',
    },
    { description: '$1/Day when imports are 0.03 kWh/hour or less, between 6pm-9pm (Local Time).' },
    { description: 'Critical peak-export event.' },
  ]
  const x = interpret(d)
  assert.equal(x.exports.bands[0]?.rates[0]?.unitPrice, '0.02')
  assert.equal(x.unverifiedTerms[0]?.kind, 'inclusive-export')
  assert.equal(x.unverifiedTerms[0]?.dailyKWh, '15')
  assert.equal(x.unverifiedTerms[1]?.maxKWhPerHour, '0.03')
  const factors = assessEffort(x, cautious)
  assert.equal(x.vpp.participation, 'assumed-required')
  assert.ok(factors.some((f) => f.kind === 'events' && f.fit === 'extra-attention'))
  assert.ok(factors.some((f) => f.kind === 'control' && f.fit === 'conflict'))
  d.electricityContract.incentives[0].eligibility += ' Exceptions apply.'
  assert.ok(!interpret(d).unverifiedTerms.some((f) => f.kind === 'inclusive-export'))
})

test('preserve original decimals, demand risk and ambiguous export grouping', () => {
  const d = example('free-window')
  const zeroBand = d.electricityContract.tariffPeriod[0].timeOfUseRates[2]
  zeroBand.rates[0].unitPrice = '0.00000001'
  const x = interpret(d)
  assert.equal(x.freeImport.length, 0)
  assert.ok(x.imports.issues.some((i) => i.reason.includes('near-zero')))
  assert.equal(x.imports.bands[2]?.rates[0]?.unitPrice, '0.00000001')
  assert.ok(interpret(example('demand')).effort.some((e) => e.kind === 'demand'))
  assert.ok(
    interpret(example('tiered-export')).exports.issues.some((e) => e.reason.includes('tier order')),
  )
})

test('malformed data is isolated and missing fields are never inferred as zero', () => {
  const d = example('free-window')
  d.electricityContract.tariffPeriod[0].timeOfUseRates[2].timeOfUse[0].endTime = '26:30'
  const x = interpret(d)
  assert.ok(x.imports.issues.some((i) => i.reason.startsWith('Invalid')))
  assert.equal(x.freeImport.length, 0)
  assert.ok(x.timedExport.length > 0)
  delete d.electricityContract.solarFeedInTariff
  assert.equal(interpret(d).exports.basis, 'unresolved')
})

test('ZEROHERO override only covers the sampled revision', () => {
  const d = example('vpp')
  const x = interpret(d)
  assert.equal(x.vpp.basis, 'manual')
  assert.ok(assessEffort(x, cautious).some((f) => f.fit === 'skip-vpp'))
  d.lastUpdated = '2026-12-01T00:00:00Z'
  assert.equal(interpret(d).vpp.participation, 'assumed-required')
})

test('an optional VPP add-on alone does not require enrolment', () => {
  const d = example('flat')
  assert.equal(interpret(d).vpp.participation, 'not-indicated')
  d.electricityContract.incentives = [{ description: 'Virtual Power Plant (VPP) add-on available' }]
  assert.equal(interpret(d).vpp.participation, 'optional')
  d.electricityContract.terms = 'You must join the VPP.'
  assert.equal(interpret(d).vpp.participation, 'assumed-required')
})
