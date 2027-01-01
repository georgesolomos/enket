import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import sample from '../../../audit/sample.json' with { type: 'json' }
import home from '../../../examples/home.json' with { type: 'json' }
import { detail } from '../../../src/ingest/source.ts'
import { normalise } from '../../../src/offer.ts'
import { assessEligibility } from '../../../src/eligibility.ts'

const at = '2026-12-24T00:00:00Z'
const geography = { includedPostcodes: ['5000', '0800'], distributors: ['SA Power Networks'] }
const site = { ...home.site, networkTariff: 'TEST1', meterType: 'Type 4' }

function example(name = 'flat') {
  const row = structuredClone(sample.find((p) => p.example === name)!)
  return detail.parse({
    ...row,
    displayName: name,
    fuelType: 'ELECTRICITY',
    customerType: 'RESIDENTIAL',
    geography,
    effectiveFrom: '2026-12-01T00:00:00Z',
    effectiveTo: '2027-01-01T00:00:00Z',
    electricityContract: { ...row.electricityContract, meterTypes: ['Type 4'] },
  })
}
function assess(d = example(), changes = {}, instant = at) {
  return assessEligibility(normalise(d), { ...home, site: { ...site, ...changes } }, instant)
}

describe('Geography and availability', () => {
  it('matching residential offer explains location and preserves leading zeroes', () => {
    const { plan } = assess()
    assert.equal(plan.status, 'eligible')
    assert.ok(plan.reasons.some((r) => r.path === '/geography/includedPostcodes'))
    assert.ok(plan.reasons.some((r) => r.path === '/geography/distributors'))
    assert.equal(assess(example(), { postcode: '0800' }).plan.status, 'eligible')
    assert.throws(() => assess(example(), { postcode: 800 }))
  })

  it('explicit exclusion overrides inclusion and other unknowns', () => {
    const d = example()
    d['geography'] = { ...geography, excludedPostcodes: ['5000'] }
    const { plan } = assess(d, { distributor: null })
    assert.equal(plan.status, 'ineligible')
    assert.ok(
      plan.reasons.some(
        (r) => r.path === '/geography/excludedPostcodes' && r.status === 'ineligible',
      ),
    )
    assert.ok(
      plan.reasons.some(
        (r) => r.path === '/geography/distributors' && r.status === 'needs-confirmation',
      ),
    )
  })

  it('expired offer fails at the supplied instant', () => {
    const { plan } = assess(example(), {}, '2027-01-02T00:00:00Z')
    assert.equal(plan.status, 'ineligible')
    assert.ok(plan.reasons.some((r) => r.path === '/effectiveTo' && r.status === 'ineligible'))
  })

  it('missing distributor, required network tariff or meter stay unresolved', () => {
    assert.equal(assess(example(), { distributor: null }).plan.status, 'needs-confirmation')
    assert.equal(assess(example(), { meterType: null }).plan.status, 'needs-confirmation')
    const d = example()
    d.electricityContract['terms'] = 'You must have an applicable network tariff.'
    const { plan } = assess(d, { networkTariff: null })
    assert.equal(plan.status, 'needs-confirmation')
    assert.ok(
      plan.reasons.some(
        (r) => r.path === '/electricityContract/terms' && /network tariff/i.test(r.reason),
      ),
    )
    assert.equal(assess(d).plan.status, 'needs-confirmation')
  })

  it('scope and known mismatches are hard exclusions', () => {
    for (const changes of [{ customerType: 'BUSINESS' }, { fuelType: 'GAS' }]) {
      assert.equal(assess({ ...example(), ...changes }).plan.status, 'ineligible')
    }
    for (const changes of [
      { postcode: '2000' },
      { distributor: 'Other' },
      { meterType: 'Type 6' },
    ]) {
      assert.equal(assess(example(), changes).plan.status, 'ineligible')
    }
  })

  it('availability uses instants and rejects invalid inputs', () => {
    const d = example()
    assert.equal(assess(d, {}, '2026-12-01T10:30:00+10:30').plan.status, 'eligible')
    assert.equal(assess(d, {}, '2026-12-01T10:29:59+10:30').plan.status, 'ineligible')
    assert.equal(assess(d, {}, '2027-01-01T00:00:00Z').plan.status, 'ineligible')
    delete d['effectiveTo']
    assert.equal(assess(d).plan.status, 'eligible')
    assert.throws(() => assess(d, {}, '2026-12-24'))
    for (const field of ['effectiveFrom', 'effectiveTo'])
      assert.equal(
        assess({ ...d, [field]: '2026-02-30T00:00:00Z' }).plan.status,
        'needs-confirmation',
      )
    for (const input of [
      { ...home, version: 2 },
      { ...home, battery: { ...home.battery, reserveWh: home.battery.usableWh + 1 } },
    ])
      assert.throws(() => assessEligibility(normalise(d), input, at))
  })

  it('keeps malformed conditions unresolved even with a matching meter and postcode', () => {
    const d = example()
    d.electricityContract['eligibility'] = [null]
    const { plan } = assess(d)
    assert.equal(plan.status, 'needs-confirmation')
    assert.deepEqual(
      plan.reasons.filter((r) => r.status !== 'eligible').map((r) => [r.code, r.path]),
      [['retailer-condition', '/electricityContract/eligibility']],
    )
  })

  it('incomplete source data cannot silently pass or exclude a home', () => {
    for (const value of [
      null,
      {},
      { ...geography, includedPostcodes: [5000] },
      { ...geography, excludedPostcodes: '5000' },
    ])
      assert.equal(assess({ ...example(), geography: value }).plan.status, 'needs-confirmation')
    const d = example()
    d.electricityContract['eligibility'] = [{ type: 'OTHER', description: 'Confirm membership' }]
    assert.equal(assess(d).plan.status, 'needs-confirmation')
    d.electricityContract['eligibility'] = [{ type: 'EXISTING_SMART_METER' }]
    assert.equal(assess(d).plan.status, 'needs-confirmation')
    assert.equal(assess(d, { smartMeter: false }).plan.status, 'ineligible')
    assert.equal(assess(d, { smartMeter: true }).plan.status, 'eligible')
  })
})

describe('Plan and benefit eligibility', () => {
  it('flat import stays visible when government credits are unavailable', () => {
    const d = example()
    const { plan, benefits } = assess(d, { governmentFit: false })
    assert.equal(plan.status, 'eligible')
    assert.equal(benefits.filter((x) => x.status === 'ineligible').length, 3)
    assert.equal(benefits.find((x) => x.payerType === 'RETAILER')?.status, 'needs-confirmation')
    const o = normalise(d)
    assert.equal(o.interpretation.imports.bands[0]?.rates[0]?.unitPrice, '0.4001')
    assert.equal(o.supply[0]?.dailyAUD, '1.7187')
    assert.ok(o.blockers.some((x) => x.affects === 'exports' && x.reason.includes('combining')))
  })

  it('time-of-use discounts, fee evidence and unsupported fields survive separately', () => {
    const d = example('time-of-use')
    const c = d.electricityContract
    c['variation'] = 'Six months notice'
    c['fees'] = [{ amount: '7.00000001', description: 'Fee incl. GST' }]
    c['extra'] = { unknown: 'keep' }
    const o = normalise(d)
    assert.equal(o.priceTerms.fixed, false)
    assert.equal(o.priceTerms.variation, c['variation'])
    assert.equal(o.priceTerms.taxEvidence[0]?.path, '/electricityContract/fees/0/description')
    assert.deepEqual(o.detail.electricityContract['extra'], c['extra'])
    assert.deepEqual(o.detail.electricityContract['fees'], c['fees'])
    assert.equal(o.interpretation.imports.bands.length, 3)
    assert.ok(o.blockers.some((b) => b.path === '/electricityContract/fees'))
    assert.equal(assess(d).benefits.filter((x) => x.kind === 'discounts').length, 2)
  })

  it('uses the SA free window and retains independent timed exports and genuine hourly holds', () => {
    const d = example('free-window')
    const o = normalise(d)
    assert.ok(!o.blockers.some((b) => b.affects === 'imports' && b.reason.includes('conflict')))
    assert.equal(o.interpretation.freeImport[0]?.volume, 24)
    assert.ok(o.interpretation.timedExport.length)
    d.lastUpdated = at
    assert.ok(!normalise(d).blockers.some((b) => b.reason.includes('conflict')))
    d.electricityContract['variation'] = 'Price efficiency adjustment. Free charging up to 8kWh/hr.'
    const mixed = normalise(d)
    assert.ok(
      mixed.blockers.some((b) => b.affects === 'imports' && b.reason.includes('hourly cap')),
    )
    assert.equal(mixed.interpretation.imports.basis, 'adjusted')
    assert.ok(mixed.interpretation.timedExport.length)
  })

  it('Solar Savers distinguishes inverter capacity from PV and holds averaged export tiers', () => {
    const d = example('tiered-export')
    d.electricityContract['eligibility'] = [
      {
        type: 'EXISTING_SOLAR',
        description:
          'Requires total inverter capacity of no greater than 10kW and not receiving a FiT from a government scheme.',
      },
    ]
    d.electricityContract['controlledLoad'] = [{ type: 'unknown' }]
    const o = normalise(d)
    assert.ok(
      o.blockers.some((b) => b.affects === 'exports' && b.reason.includes('billing-period')),
    )
    assert.ok(o.blockers.some((b) => b.path === '/electricityContract/controlledLoad'))
    assert.equal(assess(d, { totalInverterW: 10001 }).plan.status, 'ineligible')
    assert.equal(assess(d, { governmentFit: true }).plan.status, 'ineligible')
    assert.equal(
      assess(d, { solarPeakW: 13000, totalInverterW: 10000, governmentFit: false }).plan.status,
      'needs-confirmation',
    )
  })

  it('ZEROHERO allows declining the VPP without waiving required equipment', () => {
    const d = example('vpp')
    d['type'] = 'MARKET'
    d.displayName = 'ZEROHERO VPP Residential (Flexible Rate)-SAPN'
    const o = normalise(d)
    const result = assess(d, { smartMeter: true })
    assert.equal(result.plan.status, 'eligible')
    assert.ok(result.preferences.some((x) => x.fit === 'skip-vpp'))
    assert.ok(o.blockers.some((b) => b.affects === 'benefits' && b.reason.includes('base FiT')))
    assert.equal(assessEligibility(o, { ...home, battery: null }, at).plan.status, 'ineligible')
    assert.equal(assess(d, { solarPeakW: 0 }).plan.status, 'ineligible')
    d.lastUpdated = at
    assert.ok(assess(d, { smartMeter: true }).preferences.some((x) => x.fit === 'conflict'))
    d.planId = 'another@EME'
    d.displayName = 'Other VPP'
    const assumed = assess(d, { smartMeter: true })
    assert.equal(assumed.plan.status, 'needs-confirmation')
    assert.ok(assumed.preferences.some((x) => x.fit === 'conflict'))
    const willing = assessEligibility(
      normalise(d),
      {
        ...home,
        site: { ...site, smartMeter: true },
        operatingPreferences: { ...home.operatingPreferences, vppParticipation: 'allow' },
      },
      at,
    )
    assert.deepEqual(willing.plan, assumed.plan)
    assert.ok(!willing.preferences.some((x) => x.fit === 'conflict'))
  })

  it('demand nested under a single rate blocks imports and does not decide sign-up', () => {
    const d = example('demand')
    assert.ok(
      normalise(d).blockers.some(
        (b) => b.affects === 'imports' && b.path.endsWith('/demandCharges'),
      ),
    )
    assert.equal(assess(d).plan.status, 'needs-confirmation')
  })

  it('wholesale estimate assumptions and meter installation are not hard exclusions', () => {
    const d = example('wholesale')
    d.electricityContract['eligibility'] = [
      { type: 'EXISTING_BATTERY', description: 'Estimate based on a 13 kWh battery.' },
      { type: 'OTHER', description: 'If you have no smart meter we will install one.' },
    ]
    const o = normalise(d)
    const x = assessEligibility(
      o,
      { ...home, battery: null, site: { ...site, meterType: 'Type 6' } },
      at,
    )
    assert.equal(x.plan.status, 'needs-confirmation')
    assert.ok(x.preferences.some((f) => f.fit === 'conflict'))
    for (const side of ['imports', 'exports'] as const) {
      assert.equal(o.interpretation[side].bands.length, 0)
      assert.ok(o.blockers.some((b) => b.affects === side && b.reason.includes('Wholesale')))
    }
  })

  it('pending installation or tariff conditions inside eligibility need confirmation', () => {
    const d = example()
    d.electricityContract['eligibility'] = [
      {
        type: 'EXISTING_SOLAR',
        description:
          'Must have, or be in the process of, installing solar on an applicable network tariff.',
      },
    ]
    const { plan } = assess(d, { solarPeakW: 0 })
    assert.equal(plan.status, 'needs-confirmation')
    assert.ok(plan.reasons.some((r) => r.code === 'solar' && r.status === 'needs-confirmation'))
    assert.ok(plan.reasons.some((r) => r.code === 'network-tariff'))
    assert.ok(
      plan.reasons.some((r) => r.path.endsWith('/eligibility/0') && r.reason.includes('TEST1')),
    )
  })

  it('text-only free periods and missing supply amounts cannot imply free electricity', () => {
    const d = example()
    d.electricityContract['incentives'] = [{ description: 'Free electricity at lunchtime' }]
    delete d.electricityContract.tariffPeriod[0]!['dailySupplyCharge']
    const o = normalise(d)
    assert.equal(o.supply[0]?.dailyAUD, null)
    assert.ok(o.blockers.some((b) => b.affects === 'supply'))
    assert.ok(
      o.blockers.some(
        (b) => b.affects === 'imports' && b.path.endsWith('/incentives/0/description'),
      ),
    )
    assert.equal(o.interpretation.freeImport.length, 0)
  })

  it('contradictory dates and a benefit-specific eligibility clause have distinct scopes', () => {
    const d = example()
    d.electricityContract['incentives'] = [
      { displayName: 'Optional credit', eligibility: 'Only available to members.' },
    ]
    const x = assess(d)
    assert.equal(x.plan.status, 'eligible')
    const credit = x.benefits.find((b) => b.kind === 'incentives')
    assert.equal(credit?.status, 'needs-confirmation')
    assert.equal(credit?.eligibility, 'Only available to members.')
    d['effectiveTo'] = '2026-11-01T00:00:00Z'
    assert.equal(assess(d).plan.status, 'needs-confirmation')
  })
})
