import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import home from '../../../examples/home.json' with { type: 'json' }
import { day } from '../../../examples/billing.ts'
import { detail } from '../../../src/ingest/source.ts'
import { normalise } from '../../../src/offer.ts'
import { screenOffer } from '../../../src/opportunities/screen.ts'

import { assessDay, type OpportunityTerms } from '../../../src/opportunities/day.ts'
import { compareRefill, compareShortfall } from '../../../src/opportunities/compare.ts'
import {
  assumptions,
  band,
  cases,
  demand,
  example,
  household,
  period,
  plan,
  winter,
} from '../../../examples/opportunities.ts'
function offer(name: string, contract = {}) {
  return normalise(
    detail.parse({
      ...example,
      planId: name,
      displayName: name,
      electricityContract: { ...example.electricityContract, ...contract },
    }),
  )
}
const independent = { retailerControl: 'none', requiredOperation: 'none' } as const

const full = { ...winter, export: { ...winter.export, startWh: 13500 } }
function assess(input: unknown = household, terms: OpportunityTerms = assumptions, state = full) {
  return assessDay(plan, input, day, terms, state)
}
const prefs = (changes = {}) => ({
  ...household,
  operatingPreferences: { ...home.operatingPreferences, ...changes },
})
const site = (changes = {}) => ({ ...household, site: { ...household.site, ...changes } })
const battery = (changes = {}) => ({ ...household, battery: { ...home.battery, ...changes } })
const unlimited = {
  ...assumptions,
  charge: { ...assumptions.charge, dailyWh: 'uncapped' as const },
}

describe('Owner preferences and access', () => {
  it('identical hardware, different control consent and different shortlists', () => {
    const shortlist = (retailerControl: string) => {
      const owner = {
        ...household,
        operatingPreferences: { ...home.operatingPreferences, retailerControl },
      }
      return [
        screenOffer(offer('self'), owner, day.start, independent),
        screenOffer(offer('managed'), owner, day.start, {
          ...independent,
          retailerControl: 'required',
        }),
      ]
        .filter((result) => {
          assert.equal(result.eligibility.plan.status, 'eligible')
          return result.status === 'shortlisted'
        })
        .map((r) => r.eligibility.planId)
    }
    assert.deepEqual(shortlist('decline'), ['self'])
    assert.deepEqual(shortlist('allow'), ['self', 'managed'])
    assert.deepEqual(shortlist('ask'), ['self'])
  })

  it('unknown rights, mandatory automation, optional VPP and assumed participation are distinct', () => {
    const screen = (name: string, changes = {}, owner: unknown = household) =>
      screenOffer(offer(name), owner, day.start, { ...independent, ...changes })
    assert.equal(screen('private', { retailerControl: null }).status, 'needs-confirmation')
    assert.equal(screen('private', { requiredOperation: 'dynamicAutomation' }).status, 'excluded')
    assert.equal(screen('optional VPP', { retailerControl: 'optional' }).status, 'shortlisted')
    assert.equal(screen('Managed VPP').status, 'excluded')
    const enrolled = prefs({ vppParticipation: 'allow' })
    assert.equal(screen('Managed VPP', {}, enrolled).status, 'needs-confirmation')
    assert.equal(
      screen('Managed VPP', { retailerControl: 'required' }, enrolled).status,
      'excluded',
    )
    assert.equal(assess(site({ postcode: '2000' })).screen.status, 'excluded')
    assert.equal(assess(site({ meterType: null })).alternatives, null)
    assert.equal(
      assess(household, {
        ...assumptions,
        requirements: { ...independent, retailerControl: 'required' },
      }).alternatives,
      null,
    )
  })

  it('declining an optional action leaves the other action and base plan available', () => {
    for (const owner of [
      prefs({ gridCharging: 'decline' }),
      battery({ gridChargingEnabled: false }),
    ]) {
      const result = assess(owner)
      assert.equal(result.screen.status, 'shortlisted')
      assert.equal(result.alternatives!.charge.status, 'unavailable')
      assert.equal(result.alternatives!.export.status, 'bounded')
    }
    const result = assess(prefs({ batteryExport: 'decline' }))
    assert.equal(result.alternatives!.export.status, 'unavailable')
    assert.equal(result.alternatives!.charge.status, 'bounded')
    assert.equal(
      assess(prefs({ willingness: ['manual'] })).alternatives!.charge.status,
      'unavailable',
    )
    assert.equal(assess({ ...household, battery: null }).alternatives!.export.status, 'unavailable')
    assert.equal(
      assess(household, { ...assumptions, export: { ...assumptions.export, permitted: false } })
        .alternatives!.export.status,
      'unavailable',
    )
  })

  it('unknown consent, permissions, headroom, household loads and limits do not grant benefits', () => {
    for (const result of [
      assess(prefs({ gridCharging: 'ask' })),
      assess(site({ importLimitW: null })),
      assess(household, { ...assumptions, charge: { ...assumptions.charge, dailyWh: null } }),
      assess(household, { ...assumptions, charge: { ...assumptions.charge, permitted: null } }),
      ...['startWh', 'houseImportW', 'inverterAvailableW'].map((k) =>
        assess(household, assumptions, { ...full, charge: { ...full.charge, [k]: null } }),
      ),
    ]) {
      assert.equal(result.alternatives!.charge.status, 'needs-confirmation')
      assert.equal(result.alternatives!.export.status, 'bounded')
      assert.equal(compareShortfall(result, demand).status, 'needs-confirmation')
    }
    for (const result of [
      assess(prefs({ batteryExport: 'ask' })),
      assess(site({ exportLimitW: null })),
      assess(household, { ...assumptions, export: { ...assumptions.export, ratePath: '/wrong' } }),
      assess(household, { ...assumptions, export: { ...assumptions.export, dailyWh: null } }),
      ...['startWh', 'netLoadW', 'inverterAvailableW'].map((k) =>
        assess(household, assumptions, { ...full, export: { ...full.export, [k]: null } }),
      ),
    ]) {
      assert.equal(result.alternatives!.export.status, 'needs-confirmation')
      assert.equal(result.alternatives!.charge.status, 'bounded')
    }
  })
})

describe('Charging and export limits', () => {
  it('all free segments share one daily cap, charging headroom and household consumption', () => {
    const split = {
      ...period,
      timeOfUseRates: [
        band('00:00', '10:00', '0.40'),
        band('10:00', '11:00', '0'),
        band('11:00', '12:00', '0.4'),
        band('12:00', '14:00', '0.00'),
        band('14:00', '24:00', '0.40'),
      ],
    }
    const tariff = offer(example.planId, { tariffPeriod: [split] })
    const charge = assessDay(tariff, household, day, assumptions, winter).alternatives!.charge
    assert.equal(charge.status, 'bounded')
    assert.equal(charge.windows.length, 2)
    assert.equal(charge.minutes, 180)
    assert.equal(charge.wh, 9000)
    assert.equal(charge.storedWh, 8550)
    assert.equal(charge.deliverableWh, 8122)
    assert.deepEqual(charge.binding, ['allowance'])
  })

  it('charging respects connection, inverter, charger and headroom before round-trip losses', () => {
    const charge = (owner: unknown, changes = {}) => {
      const r = assess(owner, unlimited, { ...full, charge: { ...full.charge, ...changes } })
        .alternatives!.charge
      assert.equal(r.status, 'bounded')
      return r
    }
    assert.equal(charge(site({ importLimitW: 2000 })).wh, 3000)
    assert.equal(charge(household, { inverterAvailableW: 700 }).wh, 2100)
    assert.equal(charge(battery({ maxChargeW: 1000 })).wh, 3000)
    const nearFull = charge(household, { startWh: household.battery.usableWh - 950 })
    assert.deepEqual(nearFull.binding, ['headroom'])
    assert.equal(nearFull.wh, 1000)
    assert.equal(nearFull.storedWh, 950)
    assert.equal(nearFull.deliverableWh, 902)
    assert.equal(charge(household, { startWh: household.battery.usableWh }).wh, 0)
    assert.equal(charge(household, { houseImportW: 6000 }).wh, 0)
    assert.equal(charge(household, { startWh: 0, inverterAvailableW: 500 }).deliverableWh, 0)
  })

  it('exports serve household load, preserve reserve and share inverter and paid volume with PV', () => {
    function sale(owner: unknown, changes = {}, dailyWh = 30000) {
      const terms = { ...assumptions, export: { ...assumptions.export, dailyWh } }
      const r = assess(owner, terms, { ...full, export: { ...full.export, ...changes } })
        .alternatives!.export
      assert.equal(r.status, 'bounded')
      return r
    }
    const r = sale(household)
    assert.equal(r.minutes, 240)
    assert.equal(r.wh, 8925)
    assert.equal(r.grossCreditAUD, '2.499')
    assert.deepEqual(r.binding, ['aboveReserve'])
    assert.equal(sale(household, { startWh: 2000 }).wh, 0)
    assert.equal(sale(household, { inverterAvailableW: 1500 }).wh, 4000)
    assert.equal(sale(battery({ maxDischargeW: 2000 })).wh, 6000)
    assert.equal(sale(site({ exportLimitW: 1500 }), { netLoadW: -1000 }).wh, 2000)
    assert.equal(sale(household, { netLoadW: -1000 }, 5000).wh, 1000)
    assert.equal(sale(household, { netLoadW: -2000 }, 5000).wh, 0)
    assert.equal(sale(site({ exportLimitW: 0 })).wh, 0)
  })

  it('charge and export are independent alternatives even if their windows overlap', () => {
    const p = {
      ...period,
      timeOfUseRates: [band('00:00', '17:00', '0.40'), band('17:00', '24:00', '0')],
    }
    const result = assessDay(
      offer(example.planId, { tariffPeriod: [p] }),
      household,
      day,
      assumptions,
      winter,
    )
    const { charge, export: sale } = result.alternatives!
    assert.equal(charge.status, 'bounded')
    assert.ok(charge.wh > 0)
    assert.equal(sale.status, 'bounded')
    assert.equal(sale.wh, 0)
    assert.equal('totalAUD' in result, false)
  })

  it('P3 entitlement, tier and expiry holds survive synthetic volume assumptions', () => {
    const noFit = assess(household, {
      ...assumptions,
      billing: { ...assumptions.billing, exportOption: null },
    })
    assert.equal(noFit.alternatives!.export.status, 'needs-confirmation')
    const tiered = {
      ...period,
      timeOfUseRates: [
        {
          ...band('00:00', '24:00', '0'),
          rates: [{ unitPrice: '0', measureUnit: 'KWH', volume: 10 }],
        },
      ],
    }
    const result = assessDay(
      offer(example.planId, { tariffPeriod: [tiered] }),
      household,
      day,
      assumptions,
      winter,
    )
    assert.equal(result.alternatives!.charge.status, 'needs-confirmation')
    assert.equal(result.alternatives!.export.status, 'bounded')
    assert.throws(
      () =>
        assess(household, { ...assumptions, billing: { ...assumptions.billing, planId: 'stale' } }),
      /revision/,
    )
    const expiring = normalise(detail.parse({ ...example, effectiveTo: '2026-01-12T01:00:00Z' }))
    assert.equal(assessDay(expiring, household, day, assumptions, full).alternatives, null)
  })

  it('elapsed minutes on both daylight saving transitions determine the energy bound', () => {
    const p = {
      ...period,
      timeOfUseRates: [
        band('00:00', '01:00', '0.40'),
        band('01:00', '04:00', '0'),
        band('04:00', '24:00', '0.4'),
      ],
    }
    const tariff = offer(example.planId, { tariffPeriod: [p] })
    for (const [start, end, hours] of [
      ['2026-10-03T14:30:00Z', '2026-10-04T13:30:00Z', 2],
      ['2026-04-04T13:30:00Z', '2026-04-05T14:30:00Z', 4],
    ] as const) {
      const r = assessDay(
        tariff,
        battery({ maxChargeW: 1000 }),
        { ...day, start, end },
        unlimited,
        full,
      )
      const charge = r.alternatives!.charge
      assert.equal(charge.status, 'bounded')
      assert.equal(charge.minutes, hours * 60)
      assert.equal(charge.wh, hours * 1000)
    }
  })
})

describe('Marginal value', () => {
  it('the later 4 kWh shortfall ties at 1 kWh delivered and loses without charging', () => {
    for (const [watts, wh, outcome, advantage] of [
      [0, 0, 'behind', '-0.4'],
      [250, 1000, 'tie', '0'],
      [1000, 4000, 'ahead', '1.2'],
    ] as const) {
      const r = compareShortfall(assess(), { ...demand, inverterAvailableW: watts })
      assert.equal(r.status, 'compared')
      assert.equal(r.deliveredWh, wh)
      assert.equal(r.outcome, outcome)
      assert.equal(r.advantageAtBoundAUD, advantage)
      assert.equal(r.requiredWh, 1000)
    }
    const declined = compareShortfall(assess(prefs({ gridCharging: 'decline' })), demand)
    assert.equal(declined.status, 'compared')
    assert.equal(declined.deliveredWh, 0)
    const limited = compareShortfall(assess(battery({ maxDischargeW: 100 })), demand)
    assert.equal(limited.status, 'compared')
    assert.equal(limited.deliveredWh, 400)
  })

  it('threshold rounds up to the next whole Wh and impossible break-even stays explicit', () => {
    for (const [cost, required] of [
      ['0.00000001', 1001],
      ['-0.50', 0],
      ['1.2001', null],
    ] as const) {
      const r = compareShortfall(assess(), { ...demand, extraDailyAUD: cost })
      assert.equal(r.status, 'compared')
      assert.equal(r.requiredWh, required)
    }
    assert.equal(
      compareShortfall(assess(), { ...demand, shortfallWh: null }).status,
      'needs-confirmation',
    )
    assert.equal(
      compareShortfall(assess(), { ...demand, inverterAvailableW: null }).status,
      'needs-confirmation',
    )
  })

  it('summer, winter and cloudy-day bounds distinguish battery value from direct household savings', () => {
    const outcomes = cases.map(({ range, caseDay, later }) => {
      const result = assessDay(plan, household, range, assumptions, caseDay)
      const charge = result.alternatives!.charge
      assert.equal(charge.status, 'bounded')
      const incremental = compareShortfall(result, later)
      const combined = compareShortfall(result, { ...later, alternativeWindowAUDPerKWh: '0.30' })
      assert.equal(incremental.status, 'compared')
      assert.equal(combined.status, 'compared')
      return [
        charge.wh,
        incremental.deliveredWh,
        incremental.advantageAtBoundAUD,
        combined.directSavingAUD,
        combined.advantageAtBoundAUD,
      ]
    })
    assert.deepEqual(outcomes, [
      [0, 0, '0', '0', '0'],
      [9000, 4000, '1.2', '0.9', '2.1'],
      [900, 812, '-0.0752', '3.33', '3.2548'],
    ])
    const over = assess(household, assumptions, {
      ...winter,
      charge: { ...winter.charge, houseImportW: 4100 },
    })
    assert.equal(
      compareShortfall(over, { ...demand, alternativeWindowAUDPerKWh: '0.30' }).status,
      'needs-confirmation',
    )
  })

  it('a positive export credit can cost more to replace after two conversion losses', () => {
    for (const [cost, outcome] of [
      ['0.30', 'behind'],
      ['0.2527', 'tie'],
      ['0.20', 'ahead'],
    ] as const) {
      const result = compareRefill(assess(), cost)
      assert.equal(result.status, 'compared')
      assert.equal(result.outcome, outcome)
      assert.equal(result.breakEvenRefillAUDPerKWh, '0.2527')
    }
    assert.equal(
      compareRefill(assess(household, assumptions, winter), '0.1').status,
      'needs-confirmation',
    )
  })
})

describe('Incompatible inputs and control', () => {
  it('reject incoherent states, incomplete days and mismatched zones', () => {
    assert.throws(() => assess(site({ timeZone: 'Australia/Sydney' })), /time zone/)
    assert.throws(() => assess(site({ totalInverterW: 4000 })), /inverter/)
    assert.throws(() => assess(battery({ usableWh: 12000 })), /capacity/)
    assert.throws(() => assess(site({ importLimitW: -1 })))
    assert.throws(
      () =>
        assessDay(plan, household, { ...day, end: '2026-01-12T13:29:00Z' }, assumptions, winter),
      /complete/,
    )
    assert.throws(
      () =>
        assessDay(plan, household, { ...day, end: '2026-01-13T13:30:00Z' }, assumptions, winter),
      /complete/,
    )
    assert.throws(() =>
      assess(household, { ...assumptions, charge: { ...assumptions.charge, dailyWh: -1 } }),
    )
    assert.throws(() => compareShortfall(assess(), { ...demand, candidateAUDPerKWh: '30 cents' }))
    const result = assess()
    assert.deepEqual(JSON.parse(JSON.stringify(result)), result)
  })

  it('an existing solar export uses site inverter capacity even with a high connection limit', () => {
    const s = assess(site({ exportLimitW: 10000 }), assumptions, {
      ...full,
      export: { ...full.export, netLoadW: -4000 },
    }).alternatives!.export
    assert.equal(s.status, 'bounded')
    assert.deepEqual(s.binding, ['inverter'])
    assert.equal(s.wh, 4000)
  })

  it('known benefit exclusions and market vetoes remain separate from physical capacity', () => {
    const scheme = { ...example.electricityContract.solarFeedInTariff[0], payerType: 'GOVERNMENT' }
    const special = offer(example.planId, { solarFeedInTariff: [scheme] })
    const result = assessDay(special, site({ governmentFit: false }), day, assumptions, full)
    assert.equal(result.alternatives!.export.status, 'unavailable')
    assert.equal(result.alternatives!.charge.status, 'bounded')
    const adjusted = offer(example.planId, { variation: 'Monthly price efficiency adjustment' })
    assert.equal(assessDay(adjusted, household, day, assumptions, full).screen.status, 'excluded')
    const allowed = assessDay(adjusted, prefs({ marketExposure: 'allow' }), day, assumptions, full)
    assert.equal(allowed.alternatives!.charge.status, 'needs-confirmation')
    assert.equal(allowed.alternatives!.export.status, 'bounded')
    assert.equal(compareShortfall(allowed, demand).status, 'needs-confirmation')
  })

  it('optional VPP bonuses cannot bypass a participation veto', () => {
    const mixed = offer('Evening bonuses', {
      terms: 'You must join the VPP. The VPP add-on also offers event bonuses.',
    })
    const result = screenOffer(mixed, household, day.start, independent)
    assert.equal(result.status, 'excluded')
    assert.deepEqual(result.vetoes, ['Owner declines VPP participation'])
    assert.equal(
      screenOffer(mixed, prefs({ vppParticipation: 'allow' }), day.start, independent).status,
      'needs-confirmation',
    )
  })

  it('retailer control keeps physical ceilings separate from owner actions and savings', () => {
    const managed = {
      ...assumptions,
      requirements: { ...independent, retailerControl: 'required' as const },
    }
    const owner = prefs({ retailerControl: 'allow' })
    const result = assess(owner, managed)
    assert.equal(result.screen.status, 'shortlisted')
    const { charge, export: sale } = result.alternatives!
    assert.equal(charge.status, 'physical-only')
    assert.equal(sale.status, 'physical-only')
    assert.equal(charge.minutes, 180)
    assert.equal(sale.minutes, 240)
    assert.equal(charge.physicalCeiling.wh, 9000)
    assert.equal(sale.physicalCeiling.wh, 8925)
    assert.ok(!('grossCreditAUD' in sale))
    for (const comparison of [
      compareShortfall(result, demand),
      compareShortfall(result, { ...demand, shortfallWh: 0, alternativeWindowAUDPerKWh: '0.3' }),
      compareRefill(result, '0.1'),
    ]) {
      assert.equal(comparison.status, 'needs-confirmation')
      assert.match(comparison.reasons.join(' '), /retailer/i)
    }
    assert.equal(assess(household, managed).screen.status, 'excluded')
    assert.equal(
      assess(prefs({ retailerControl: 'ask' }), managed).screen.status,
      'needs-confirmation',
    )
    assert.equal(
      assess(owner, {
        ...managed,
        requirements: { ...independent, retailerControl: 'optional' },
      }).alternatives!.export.status,
      'bounded',
    )
    const disabled = assess(owner, {
      ...managed,
      charge: { ...managed.charge, permitted: false },
    }).alternatives!.charge
    assert.equal(disabled.status, 'unavailable')
    assert.ok(!('physicalCeiling' in disabled))
  })
})
