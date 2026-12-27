import assert from 'node:assert/strict'
import test from 'node:test'
import { middayInventory, population } from '../audit/discovery/population.ts'
import { middayEvidence } from '../audit/sapn/midday.ts'
import { studyCoverage } from '../audit/sapn/study.ts'
import { juneCharging } from '../src/home/midday.ts'
import { dodo } from './fixtures/offers/dodo.ts'
import { at } from './fixtures/home.ts'
import { band } from './fixtures/tariff.ts'
import { input } from './fixtures/catalogue.ts'

const home = { postcode: '5000', solar: false, battery: true }
const battery = { at, home }
const noon = { from: '12:00', until: '15:00', assumedDailyKWh: 24 }
const weekend = { from: '10:00', until: '16:00', assumedDailyKWh: 15 }

test('three hours on 6 kW leave 3.9 kWh after heating and 6 kWh of the listed tier beyond reach', () => {
  const light = juneCharging(battery, noon, 1)
  assert.equal(light.physicalInputKWh, '15')
  assert.equal(light.usefulInputKWh, '13.296398891967')
  assert.equal(light.conditional!.deliveredFromChargeKWh, '12')
  const heated = juneCharging(battery, noon)
  assert.equal(heated.physicalInputKWh, '3.9')
  assert.equal(heated.houseKWh, '14.1')
  assert.equal(heated.outsideHouseKWh, '4.7')
  assert.deepEqual(heated.conditional, {
    firstHouseKWh: '14.1',
    excessHouseKWh: '0',
    firstChargeKWh: '3.9',
    deliveredFromChargeKWh: '3.51975',
    unusedKWh: '6',
  })
  assert.equal(heated.permission, 'unknown')
  assert.equal(heated.gridCharging, 'ask')
  assert.equal(juneCharging(battery, noon, 6).physicalInputKWh, '0')
})

test('a longer weekend window can leave no first-tier charging even with spare connection capacity', () => {
  const heated = juneCharging(battery, weekend)
  assert.equal(heated.physicalInputKWh, '17.2')
  assert.equal(heated.outsideHouseKWh, '0')
  assert.equal(heated.conditional!.firstChargeKWh, '0')
  assert.equal(heated.conditional!.excessHouseKWh, '3.8')
  assert.equal(juneCharging(battery, weekend, 1).conditional!.firstChargeKWh, '11')
  for (const [kw, charge, excess] of [
    [3.74, '0.04', '0'],
    [3.75, '0', '0'],
    [3.76, '0', '0.04'],
  ] as const) {
    const split = juneCharging(battery, weekend, kw).conditional!
    assert.equal(split.firstChargeKWh, charge)
    assert.equal(split.excessHouseKWh, excess)
  }
})

test('June PV serves heating first and both windows can cover the remaining 12 kWh target', () => {
  const both = { at, home: { ...home, solar: true } }
  for (const w of [noon, weekend]) {
    const r = juneCharging(both, w)
    assert.equal(r.houseKWh, w === noon ? '2.4' : '3.2')
    assert.equal(r.solarChargeKWh, '3.9')
    assert.equal(r.usefulInputKWh, '9.396398891967')
    assert.equal(r.conditional!.deliveredFromChargeKWh, '8.48025')
  }
  assert.equal(juneCharging(both, noon, 1).physicalInputKWh, '0')
  assert.equal(juneCharging(both, weekend).physicalInputKWh, '26.8')
})

test('reserve, inverter and a charging veto constrain different parts of the quantity example', () => {
  const sized = (changes: object) => juneCharging({ at, home: { ...home, ...changes } }, noon)
  assert.equal(sized({ usableKWh: 2.95 }).physicalInputKWh, '1')
  assert.equal(sized({ inverterKW: 1 }).physicalInputKWh, '3')
  assert.equal(sized({ battery: false }).physicalInputKWh, '0')
  const veto = juneCharging({ ...battery, gridCharging: 'decline' }, noon)
  assert.equal(veto.physicalInputKWh, '3.9')
  assert.equal(veto.usefulInputKWh, '0')
  assert.equal(veto.conditional!.firstHouseKWh, '14.1')
  assert.equal(veto.conditional!.firstChargeKWh, '0')
  assert.equal(juneCharging({ ...battery, gridCharging: 'allow' }, noon).permission, 'unknown')
})

test('missing and zero allowances differ and unsupported hours cannot be rounded into the window', () => {
  const unknown = juneCharging(battery, { ...noon, assumedDailyKWh: null })
  assert.equal(unknown.physicalInputKWh, '3.9')
  assert.equal(unknown.conditional, null)
  assert.equal(
    juneCharging(battery, { ...noon, assumedDailyKWh: 0 }).conditional!.excessHouseKWh,
    '14.1',
  )
  for (const change of [
    { from: '09:30' },
    { until: '14:59' },
    { until: '12:00' },
    { assumedDailyKWh: -1 },
    { permission: true },
  ])
    assert.throws(() => juneCharging(battery, { ...noon, ...change }))
  for (const kW of [-0.01, 6.01, 0.001]) assert.throws(() => juneCharging(battery, noon, kW))
})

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

test('independent June examples preserve the original study counts, clocks and circuits', () => {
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

test('conflicting incentive hours and ambiguous circuit declarations hold only the split', () => {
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

test('a missing or capped second price cannot erase the first volume or supply an excess price', () => {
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

test('reject broken joins, unsupported clocks, exclusions and incomplete winter dates', () => {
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

test('national shape counts distinguish missing units, repeated tiers, date periods and exact days', () => {
  const bands = dodo().electricityContract.tariffPeriod[0]!.timeOfUseRates
  const span = band('0', '11:00-14:00').timeOfUse
  const rows = population([
    source('daily@EME'),
    source('weekend@EME', { weekend: true }),
    source('missing@VEC', { tier: { timeOfUse: span, rates: [{ volume: 24, unitPrice: '0' }] } }),
    source('many@EME', { period: { timeOfUseRates: [...bands, bands[1]] } }),
    source('year@EME', { tier: { period: 'P1Y' } }),
    source('repeat@EME', {
      tier: { timeOfUse: [{ startTime: '10:00', endTime: '15:59', days: ['SUN', 'SAT', 'SUN'] }] },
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
