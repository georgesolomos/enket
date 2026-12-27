import assert from 'node:assert/strict'
import test from 'node:test'
import { population, repeatedInventory } from '../audit/discovery/population.ts'
import { seasonalEvidence } from '../audit/sapn/seasonal.ts'
import { studyCoverage } from '../audit/sapn/study.ts'
import { middayCharging } from '../src/home/midday.ts'
import { dodo } from './fixtures/offers/dodo.ts'
import { at } from './fixtures/home.ts'
import { band } from './fixtures/tariff.ts'
import { input } from './fixtures/catalogue.ts'

const battery = { at, home: { postcode: '5000', battery: true, solar: false } }
const both = { at, home: { ...battery.home, solar: true } }
const early = { from: '10:30', until: '14:30', assumedDailyKWh: 24 }
const late = { from: '11:30', until: '15:30', assumedDailyKWh: 24 }
const timer = { from: '11:30', until: '14:30' }

test('the common three hours reduce charging but leave the whole four-hour tier shared with heating', () => {
  for (const hours of [early, late]) {
    const full = middayCharging(battery, hours, 6)
    // 3.5 × (6 − 4.7) + 0.5 × 6, then 95% each way.
    assert.equal(full.physicalInputKWh, '7.55')
    assert.equal(full.outsideHouseKWh, '2.35')
    assert.deepEqual(full.conditional, {
      firstHouseKWh: '16.45',
      excessHouseKWh: '0',
      firstChargeKWh: '7.55',
      deliveredFromChargeKWh: '6.813875',
      unusedKWh: '0',
    })
    const fixed = middayCharging(battery, { ...hours, timer }, 6)
    assert.equal(fixed.houseKWh, '16.45')
    assert.equal(fixed.physicalInputKWh, '7.55')
    assert.equal(fixed.usefulInputKWh, '3.9')
    assert.equal(fixed.conditional!.unusedKWh, '3.65')
    assert.equal(fixed.conditional!.deliveredFromChargeKWh, '3.51975')
    assert.equal(middayCharging(battery, hours, 6, 6).usefulInputKWh, '3')
    assert.equal(middayCharging(battery, { ...hours, timer }, 6, 6).usefulInputKWh, '0')
    assert.equal(
      middayCharging({ ...battery, gridCharging: 'decline' }, hours, 6).usefulInputKWh,
      '0',
    )
    assert.equal(
      middayCharging(battery, hours, 6, 1).conditional!.firstChargeKWh,
      '13.296398891967',
    )
  }
})

test('a timer must fit the tariff and the month must be explicit and valid', () => {
  for (const change of [
    { from: '11:00' },
    { until: '16:00' },
    { until: '11:30' },
    { from: '11:31' },
  ])
    assert.throws(() => middayCharging(battery, { ...late, timer: { ...timer, ...change } }, 6))
  for (const month of [0, 13, 6.5]) assert.throws(() => middayCharging(battery, late, month))
})

test('monthly solar changes the useful refill independently of the timer', () => {
  // June 10 kW array. 3.9 kW covers most heating, 3.9 kWh of other PV
  // goes into storage. The 15:00 half-hour adds 3 kWh of connection room.
  const june = middayCharging(both, late, 6)
  assert.equal(june.houseKWh, '2.8')
  assert.equal(june.outsideHouseKWh, '0.4')
  assert.equal(june.solarChargeKWh, '3.9')
  assert.equal(june.physicalInputKWh, '21.2')
  assert.equal(june.usefulInputKWh, '9.396398891967')
  assert.equal(middayCharging(both, { ...late, timer }, 6).usefulInputKWh, june.usefulInputKWh)
  // May and August surplus blocks grid charging until 15:00. The earlier window
  // would miss the only useful grid half-hour.
  for (const month of [5, 8]) {
    assert.equal(middayCharging(both, late, month).usefulInputKWh, '3')
    assert.equal(middayCharging(both, early, month).usefulInputKWh, '0')
    assert.equal(middayCharging(both, { ...late, timer }, month).usefulInputKWh, '0')
  }
  // July provides 4.3 kWh of spare solar, leaving 12 / 0.95² − 4.3.
  assert.equal(middayCharging(both, late, 7).usefulInputKWh, '8.996398891967')
  assert.equal(middayCharging(both, { ...late, timer }, 7).usefulInputKWh, '8.996398891967')
  assert.equal(middayCharging(both, late, 9).usefulInputKWh, '0')
  assert.equal(middayCharging(both, late, 4).usefulInputKWh, '0')
  assert.equal(middayCharging(both, late, 10).physicalInputKWh, '0')
})

// Independent reduced seasons. Different tails and reversed array order
// make it possible to detect accidentally using the first band year round.
function periods() {
  function season(winter: boolean) {
    const hours = winter ? '12:00-15:59' : '11:00-14:59'
    const zero = band('0', hours)
    return {
      startDate: winter ? '05-01' : '10-01',
      endDate: winter ? '09-30' : '04-30',
      rateBlockUType: 'timeOfUseRates',
      timeOfUseRates: [
        {
          ...zero,
          description: winter ? 'May-Sep, 12:00-16:00 (AEST)' : 'Oct-Apr, 11:00-15:00 (AEST)',
          rates: [
            { ...zero.rates[0]!, volume: 24 },
            { unitPrice: winter ? '0.23100' : '0.123', measureUnit: 'KWH' },
          ],
        },
        band('0.2', winter ? '00:00-06:59' : '23:00-05:59'),
        winter
          ? band('0.3', '07:00-11:59', '16:00-23:59')
          : band('0.3', '06:00-10:59', '15:00-22:59'),
      ],
    }
  }
  return [season(true), season(false)] as const
}

function source(
  tariffPeriod: readonly object[] = periods(),
  contract: object = {},
  id = 'example@EME',
  end?: string,
) {
  const base = dodo()
  const item = {
    ...base,
    effectiveTo: end,
    electricityContract: {
      pricingModel: 'TIME_OF_USE',
      timeZone: 'AEST',
      tariffPeriod,
      terms: 'Time bands are billed in AEST.',
      ...contract,
    },
  }
  item.selection.scope = { ...base.selection.scope, endpoint: 'sample', planId: id }
  return input(item).capture
}
const check = (capture = source(), excluded = false) =>
  seasonalEvidence(population([capture])[0]!.offer, at, excluded)

test('AEST seasons change separately from both Adelaide transitions, with a single active tier', () => {
  const r = check()!
  assert.deepEqual(
    r.bands.map((b) => b.excessAUDPerKWh),
    ['0.23100', '0.123'],
  )
  const expected = [
    ['01-12', 1, late],
    ['04-03', 1, late],
    ['04-04', 1, early],
    ['04-30', 1, early],
    ['05-01', 0, late],
    ['06-12', 0, late],
    ['07-12', 0, late],
    ['08-12', 0, late],
    ['09-30', 0, late],
    ['10-01', 1, early],
    ['10-02', 1, early],
    ['10-03', 1, late],
  ] as const
  assert.equal(r.samples!.length, expected.length)
  for (const [day, index, hours] of expected) {
    const date = '2027-' + day
    const sample = r.samples!.find((s) => s.date === date)!
    const { timing, heating, path, commonTimer } = sample.comparison!
    assert.equal(path, '/electricityContract/tariffPeriod/' + index + '/timeOfUseRates/0')
    assert.equal(timing.start, date + (index ? 'T01:00:00.000Z' : 'T02:00:00.000Z'))
    assert.equal(timing.end, date + (index ? 'T05:00:00.000Z' : 'T06:00:00.000Z'))
    assert.equal(timing.minutes, 240)
    assert.equal(heating.from, hours.from)
    assert.equal(heating.until, hours.until)
    assert.equal(heating.assumedDailyKWh, 24)
    assert.equal(heating.permission, 'unknown')
    assert.equal(heating.gridCharging, 'ask')
    assert.equal(commonTimer.conditional!.firstChargeKWh, '3.9')
    assert.equal(sample.gapMinutes, day === '10-01' ? 360 : 0)
    assert.equal(sample.overlapMinutes, day === '05-01' ? 360 : 0)
    assert.equal(sample.daytimeContinuous, true)
  }
})

test('seasonal records count once and keep circuit and access evidence separate from eligibility', () => {
  const rows = population([
    source(),
    source(
      periods(),
      {
        pricingModel: 'TIME_OF_USE_CONT_LOAD',
        controlledLoad: dodo({ controlledLoad: true }).electricityContract.controlledLoad,
        eligibility: [
          { type: 'EXISTING_SMART_METER' },
          { type: 'OTHER', description: 'Only available to home businesses' },
        ],
      },
      'second@EME',
    ),
  ])
  const report = studyCoverage(at, rows, [])
  assert.deepEqual(report.seasonal, {
    records: 2,
    general: 1,
    controlled: 1,
    smartMeter: 1,
    homeBusinessOnly: 1,
    wording: 2,
    bothExcess: 2,
    physicalAllDates: 2,
    conditionalAllDates: 2,
  })
  assert.equal(report.midday.noon.records, 0)
  assert.equal(report.withoutHousehold.unstudied['other'], 2)
  assert.equal(report.inDate.pricedBills, 0)
  assert.equal(report.inDate.confirmedPermissions, 0)
  assert.equal(report.inDate.householdExamples, 0)
  assert.doesNotMatch(
    JSON.stringify(report),
    /Time bands are billed|Only available to home businesses/,
  )
})

test('a daytime gap, overlap, missing tail or conflicting note affects only dependent results', () => {
  for (const end of ['11:58', '12:00']) {
    const list = periods()
    list[0].timeOfUseRates[2]!.timeOfUse[0]!.endTime = end
    const samples = check(source(list))!.samples!
    assert.equal(samples.find((s) => s.date === '2027-06-12')!.reason, 'schedule')
    assert.ok(samples[0]!.comparison)
  }
  const list = periods()
  list[0].timeOfUseRates[0]!.rates.pop()
  Object.assign(list[1].timeOfUseRates[0]!, { description: 'Starts at noon' })
  const r = check(source(list))!
  assert.equal(r.bands[0]!.excessAUDPerKWh, null)
  assert.equal(r.samples![0]!.reason, 'wording')
  assert.equal(r.samples![0]!.comparison!.heating.physicalInputKWh, '7.55')
  assert.equal(r.samples![0]!.comparison!.heating.conditional, null)
  assert.equal(
    r.samples!.find((s) => s.date === '2027-06-12')!.comparison!.heating.conditional!
      .firstChargeKWh,
    '7.55',
  )
})

test('incomplete revisions and unsupported clock, source or circuit cannot imply an entitlement', () => {
  assert.equal(check(source(), true)!.reason, 'excluded')
  assert.equal(check(source(periods(), { timeZone: 'LOCAL' }))!.reason, 'clock')
  const [a, b] = periods()
  assert.equal(check(source([{ ...a, timeZone: 'LOCAL' }, b]))!.reason, 'clock')
  assert.equal(check(source(periods(), {}, 'other@VEC'))!.reason, 'schedule')
  assert.equal(check(source(periods(), { terms: undefined }))!.samples![0]!.reason, 'wording')
  assert.equal(check(source(periods(), { incentives: [{}] }))!.samples![0]!.reason, 'wording')
  const ambiguous = check(source(periods(), { pricingModel: 'TIME_OF_USE_CONT_LOAD' }))!
  assert.equal(ambiguous.samples![0]!.reason, 'circuit')
  assert.equal(ambiguous.samples![0]!.comparison!.heating.conditional, null)
  const june = (end: string) =>
    check(source(periods(), {}, 'test@EME', end))!.samples!.find((s) => s.date === '2027-06-12')!
  assert.equal(june('2027-06-12T13:59:59Z').reason, 'revision')
  assert.equal(june('2027-06-12T14:00:00Z').reason, null)
})

test('missing evidence remains distinct from a contradiction or a malformed neighbouring band', () => {
  const list = periods()
  Reflect.deleteProperty(list[1].timeOfUseRates[0]!, 'description')
  const unknown = check(source(list, { eligibility: 'unknown' }))!
  assert.equal(unknown.homeBusinessOnly, null)
  assert.equal(unknown.smartMeter, null)
  assert.equal(unknown.samples![0]!.reason, 'wording')
  assert.equal(
    check(source(periods(), { terms: 'Rates are not billed in AEST.' }))!.samples![0]!.reason,
    'wording',
  )
  const rates = list[0].timeOfUseRates[2]!.rates
  Reflect.deleteProperty(rates[0]!, 'measureUnit')
  assert.ok(check(source(list))!.samples)
  rates[0]!.unitPrice = 'bad'
  assert.equal(check(source(list))!.reason, 'schedule')
})

test('repeated hours, missing units and overlapping seasons cannot borrow the SA pair', () => {
  const [a, b] = periods()
  for (const startDate of ['04-30', '05-02', '2027-05-01'])
    assert.equal(check(source([{ ...a, startDate }, b])), null)
  const missing = periods()
  Reflect.deleteProperty(missing[0].timeOfUseRates[0]!.rates[0]!, 'measureUnit')
  const repeated = source([a, a], {}, 'same@EME')
  const unverified = source(missing, {}, 'missing@VEC')
  assert.equal(check(repeated), null)
  assert.equal(check(unverified), null)
  assert.deepEqual(repeatedInventory(population([source(), repeated, unverified])), {
    records: 3,
    sameHours: 1,
    shifting: 2,
    shiftingMissingUnit: 1,
    saPair: 1,
  })
  const duplicate = periods()
  duplicate[0].timeOfUseRates[0]!.timeOfUse[0]!.days[0] = 'SUN'
  assert.equal(check(source(duplicate)), null)
})
