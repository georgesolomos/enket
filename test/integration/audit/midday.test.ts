import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { middayInventory, population } from '../../../audit/discovery/population.ts'
import { middayEvidence } from '../../../audit/sapn/midday.ts'
import { studyCoverage } from '../../../audit/sapn/study.ts'
import { dodo } from '../../fixtures/offers/dodo.ts'
import { at } from '../../fixtures/home.ts'
import { band } from '../../fixtures/tariff.ts'
import { input } from '../../fixtures/catalogue.ts'

// Synthetic changes to the reduced schedule. No family selection or price approval.
function source(
  id: string,
  options: {
    weekend?: boolean
    controlled?: boolean
    contract?: object
    period?: object
    tier?: object
    end?: string
  } = {},
) {
  const base = dodo()
  const c = base.electricityContract
  const period = c.tariffPeriod[0]!
  const tier = period.timeOfUseRates[1]!
  const rate = options.weekend
    ? {
        ...tier,
        rates: [{ measureUnit: 'KWH', unitPrice: '0', volume: 15 }, tier.rates[1]],
        timeOfUse: [{ startTime: '10:00', endTime: '15:59', days: ['SUN', 'SAT'] }],
      }
    : tier
  const weekday = band('0.2', '10:00-15:59')
  weekday.timeOfUse[0]!.days = weekday.timeOfUse[0]!.days.slice(0, 5)
  const electricityContract = {
    ...c,
    ...(options.controlled
      ? {
          pricingModel: 'TIME_OF_USE_CONT_LOAD',
          controlledLoad: dodo({ controlledLoad: true }).electricityContract.controlledLoad,
        }
      : {}),
    tariffPeriod: [
      {
        ...period,
        timeOfUseRates: [
          period.timeOfUseRates[0],
          { ...rate, ...options.tier },
          period.timeOfUseRates[2],
          options.weekend ? weekday : period.timeOfUseRates[3],
        ],
        ...options.period,
      },
    ],
    ...options.contract,
  }
  const item = { ...base, electricityContract, effectiveTo: options.end }
  item.selection.scope = { ...base.selection.scope, endpoint: 'sample', planId: id }
  return input(item).capture
}
function check(options: Parameters<typeof source>[1], excluded = false) {
  return middayEvidence(population([source('test@EME', options)])[0]!.offer, at, excluded)
}

describe('Midday windows in the study', () => {
  it('independent June examples preserve the original study counts, clocks and circuits', () => {
    const r = studyCoverage(
      at,
      population([
        source('one@EME', { controlled: true }),
        source('two@EME', {
          contract: {
            timeZone: 'AEST',
            additionalFeeInformation: 'AEST may be adjusted for local time',
          },
        }),
        source('three@EME', {
          weekend: true,
          contract: { incentives: [{ description: 'General usage 10am-4pm, 15 kWh per day' }] },
        }),
      ]),
      [],
    )
    assert.equal(r.inDate.householdExamples, 0)
    assert.equal(r.inDate.hardware, 0)
    assert.equal(r.inDate.confirmedPermissions, 0)
    assert.equal(r.inDate.pricedBills, 0)
    assert.equal(r.midday.noon.controlled, 1)
    assert.equal(r.midday.noon.conditional, 2)
    assert.equal(r.midday.noon.adjustment, 1)
    assert.equal(r.midday.weekend.dailyMention, 1)
    assert.equal(r.midday.weekend.generalOnlyMention, 1)
    const [local, aest, weekend] = r.results.map((row) => row.midday!.samples!)
    assert.equal(local!.heating.from, '12:00')
    assert.equal(aest!.heating.from, '11:30')
    assert.equal(aest!.heating.until, '14:30')
    assert.equal(aest!.heating.outsideHouseKWh, '4.7')
    assert.equal(local!.mondayWindow, true)
    assert.equal(weekend!.mondayWindow, false)
    assert.equal(weekend!.heating.conditional!.excessHouseKWh, '3.8')
    assert.doesNotMatch(
      JSON.stringify(r),
      /General usage|additionalFeeInformation|electricityContract":/,
    )
  })

  it('conflicting incentive hours and ambiguous circuit declarations hold only the split', () => {
    for (const time of ['11am', '11pm']) {
      const r = check({
        contract: { incentives: [{}, { description: 'First 24kWh/day ' + time + '-2pm' }] },
      })!
      assert.equal(r.reason, 'conflicting-hours')
      assert.equal(r.samples!.heating.conditional, null)
      assert.equal(r.samples!.heating.physicalInputKWh, '3.9')
      assert.equal(r.excessAUDPerKWh, '0.178756')
    }
    const c = check({ contract: { pricingModel: 'TIME_OF_USE_CONT_LOAD' } })!
    assert.equal(c.reason, 'circuit')
    assert.equal(c.samples!.light.conditional, null)
    const m = check({
      contract: {
        terms: 'ACST except interval meter',
        incentives: [{ description: 'Daily 24kWh reasonable use for primary load 12pm-3pm' }],
      },
    })!
    assert.ok(m.notes.meterClock && m.notes.fairUse && m.notes.generalOnlyMention)
  })

  it('a missing or capped second price cannot erase the first volume or supply an excess price', () => {
    const first = { unitPrice: '0', measureUnit: 'KWH', volume: 24 }
    for (const tail of [
      [],
      [{ unitPrice: '0.1' }],
      [{ unitPrice: '0.1234567890123456789', measureUnit: 'KWH' }],
      [{ unitPrice: '0.2', measureUnit: 'KWH', volume: 2 }],
    ]) {
      const r = check({ tier: { rates: [first, ...tail] } })!
      assert.equal(r.excessAUDPerKWh, null)
      assert.equal(r.samples!.heating.conditional!.firstChargeKWh, '3.9')
    }
    for (const change of [
      { measureUnit: undefined },
      { volume: undefined },
      { unitPrice: '0.00000001' },
    ])
      assert.equal(check({ tier: { rates: [{ ...first, ...change }] } }), null)
    assert.equal(check({ tier: { period: 'P1Y' } }), null)
  })

  it('reject broken joins, unsupported clocks, exclusions and incomplete winter dates', () => {
    for (const endTime of ['11:58', '12:00']) {
      const bands = dodo().electricityContract.tariffPeriod[0]!.timeOfUseRates
      bands[3]!.timeOfUse[0]!.endTime = endTime
      assert.equal(check({ period: { timeOfUseRates: bands } })!.reason, 'schedule')
    }
    assert.equal(check({ period: { startDate: '07-01', endDate: '12-31' } })!.reason, 'schedule')
    assert.equal(check({ contract: { timeZone: undefined } })!.reason, 'clock')
    assert.equal(check({ period: { timeZone: 'LOCAL' } })!.reason, 'clock')
    assert.equal(check({ weekend: true, contract: { timeZone: 'AEST' } })!.reason, 'outside-model')
    assert.equal(check({}, true)!.reason, 'excluded')
    assert.equal(check({ end: '2027-06-12T14:29:59Z' })!.reason, 'revision')
    assert.equal(check({ end: '2027-06-12T14:30:00Z' })!.samples!.mondayWindow, null)
    assert.equal(check({ end: '2027-06-14T14:30:00Z' })!.samples!.mondayWindow, true)
    const extra = band('0.19', '23:00-01:00')
    const bands = dodo().electricityContract.tariffPeriod[0]!.timeOfUseRates
    assert.equal(check({ period: { timeOfUseRates: [...bands, extra] } })!.reason, 'schedule')
  })

  it('national shape counts distinguish missing units, repeated tiers, date periods and exact days', () => {
    const bands = dodo().electricityContract.tariffPeriod[0]!.timeOfUseRates
    const span = band('0', '11:00-14:00').timeOfUse
    const rows = population([
      source('daily@EME'),
      source('weekend@EME', { weekend: true }),
      source('missing@VEC', { tier: { timeOfUse: span, rates: [{ volume: 24, unitPrice: '0' }] } }),
      source('many@EME', { period: { timeOfUseRates: [...bands, bands[1]] } }),
      source('year@EME', { tier: { period: 'P1Y' } }),
      source('repeat@EME', {
        tier: {
          timeOfUse: [{ startTime: '10:00', endTime: '15:59', days: ['SUN', 'SAT', 'SUN'] }],
        },
        weekend: true,
      }),
    ])
    assert.deepEqual(middayInventory(rows), {
      noon: 1,
      weekend: 1,
      daily24: 3,
      missingUnit: 1,
      multipleTiers: 1,
    })
  })
})
