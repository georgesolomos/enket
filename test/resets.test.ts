import assert from 'node:assert/strict'
import test from 'node:test'
import { population } from '../audit/discovery/population.ts'
import { resetEvidence } from '../audit/sapn/resets.ts'
import { reviewedSolarSharer, type SolarSharerReview } from '../audit/sapn/solar-sharer.ts'
import { studyCoverage } from '../audit/sapn/study.ts'
import { junePair } from '../src/home/midday.ts'
import { dodo } from './fixtures/offers/dodo.ts'
import { at } from './fixtures/home.ts'
import { band } from './fixtures/tariff.ts'
import { input } from './fixtures/catalogue.ts'

const battery = { at, home: { postcode: '5000', battery: true, solar: false } }
const both = { at, home: { ...battery.home, solar: true } }
const noon = { from: '12:00', until: '15:00' }
const daily = { dailyKWh: 24 }
const shared = { sharedOpeningKWh: 24 }

test('daily renewal restores the tier after heating and a refill use 18 of 24 kWh', () => {
  const fresh = junePair(battery, noon, daily)
  const carried = junePair(battery, noon, shared)
  for (const day of [fresh, carried]) {
    assert.equal(day.physicalInputKWh, '3.9')
    assert.equal(day.outsideHouseKWh, '4.7')
    assert.equal(day.gridCharging, 'ask')
    assert.equal(day.permission, 'unknown')
    assert.deepEqual(day.conditional!.first, {
      firstHouseKWh: '14.1',
      excessHouseKWh: '0',
      firstChargeKWh: '3.9',
      deliveredFromChargeKWh: '3.51975',
      unusedKWh: '6',
    })
  }
  assert.deepEqual(fresh.conditional!.second, fresh.conditional!.first)
  assert.equal(fresh.conditional!.totalChargeKWh, '7.8')
  assert.equal(fresh.conditional!.totalDeliveredKWh, '7.0395')
  assert.deepEqual(carried.conditional!.second, {
    firstHouseKWh: '6',
    excessHouseKWh: '8.1',
    firstChargeKWh: '0',
    deliveredFromChargeKWh: '0',
    unusedKWh: '0',
  })
  assert.equal(carried.conditional!.totalDeliveredKWh, '3.51975')
})

test('at 2 kW the second day’s heating takes the last of a shared tier', () => {
  for (const [kw, charge, excess] of [
    [1.99, '0.03', '0'],
    [2, '0', '0'],
    [2.01, '0', '0.03'],
  ] as const) {
    const pair = junePair(battery, noon, shared, kw).conditional!
    assert.equal(pair.first.unusedKWh, '6')
    assert.equal(pair.second.firstChargeKWh, charge)
    assert.equal(pair.second.excessHouseKWh, excess)
  }
})

test('June solar can leave enough for both refills but a partially used tier changes day two', () => {
  // Each day uses 2.4 + (12 / .95² − 3.9). Compare the exact second
  // balance with the result of independently rounding the final remainder.
  const pair = junePair(both, noon, shared)
  assert.equal(pair.houseKWh, '2.4')
  assert.equal(pair.solarChargeKWh, '3.9')
  assert.equal(pair.conditional!.first.firstChargeKWh, '9.396398891967')
  assert.equal(pair.conditional!.second.firstChargeKWh, '9.396398891967')
  assert.equal(pair.conditional!.totalDeliveredKWh, '16.9605')
  assert.equal(pair.conditional!.second.unusedKWh, '0.407202216066')
  for (const [opening, unused, delivered] of [
    [23.59, '0', '16.957975'],
    [23.6, '0.007202216066', '16.9605'],
  ] as const) {
    const r = junePair(both, noon, { sharedOpeningKWh: opening }).conditional!
    assert.equal(r.second.unusedKWh, unused)
    assert.equal(r.totalDeliveredKWh, delivered)
  }
})

test('shared balance respects equality, exhaustion, vetoes and unknowns independently', () => {
  for (const [opening, charge, excess] of [
    [14.09, '0', '0.01'],
    [14.1, '0', '0'],
    [14.11, '0.01', '0'],
  ] as const) {
    const r = junePair(battery, noon, { sharedOpeningKWh: opening }).conditional!
    assert.equal(r.first.firstChargeKWh, charge)
    assert.equal(r.first.excessHouseKWh, excess)
    assert.equal(r.second.excessHouseKWh, '14.1')
  }
  const unknown = junePair(battery, noon, null)
  assert.equal(unknown.conditional, null)
  assert.equal(unknown.physicalInputKWh, '3.9')
  const spent = junePair(battery, noon, { sharedOpeningKWh: 0 }).conditional!
  assert.equal(spent.totalChargeKWh, '0')
  assert.equal(spent.first.excessHouseKWh, '14.1')
  const veto = junePair({ ...battery, gridCharging: 'decline' }, noon, shared)
  assert.equal(veto.physicalInputKWh, '3.9')
  assert.equal(veto.conditional!.totalChargeKWh, '0')
  assert.equal(veto.conditional!.second.firstHouseKWh, '9.9')
  assert.equal(junePair({ ...both, gridCharging: 'allow' }, noon, daily).permission, 'unknown')
  for (const bad of [
    { dailyKWh: -1 },
    { sharedOpeningKWh: -1 },
    { sharedOpeningKWh: 0.001 },
    { ...daily, ...shared },
    { ...daily, permission: true },
  ])
    assert.throws(() => junePair(battery, noon, bad))
  assert.throws(() => junePair(battery, { ...noon, until: '14:59' }, daily))
})

// Synthetic noon bands. The pinned identity alone exercises the existing
// product-page hold. No text, prices or authority are borrowed from the quote.
const first = { unitPrice: '0.00', measureUnit: 'KWH', volume: 24 }
const evening = band('0.15', '17:00-20:59')
function source(
  id: string,
  options: {
    annual?: boolean
    controlled?: boolean
    contract?: object
    tier?: object
    end?: string
    start?: string
    brokenSunday?: boolean
  } = {},
) {
  const base = dodo()
  const c = base.electricityContract
  const period = c.tariffPeriod[0]!
  const rates = period.timeOfUseRates
  const annual = options.annual
  const pinned = id === 'AGL1175228MRE2@EME'
  base.selection.scope = {
    ...base.selection.scope,
    endpoint: 'agl',
    planId: id,
    lastUpdated: pinned ? '2026-12-09T04:45:24.881Z' : at,
  }
  if (options.brokenSunday) rates[0]!.timeOfUse[0]!.days.pop()
  const item = {
    ...base,
    effectiveFrom: options.start ?? base.effectiveFrom,
    effectiveTo: options.end,
    electricityContract: {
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
          timeOfUseRates: rates.map((r, i) =>
            i === 1
              ? {
                  ...r,
                  period: annual ? 'P1Y' : 'P1D',
                  rates: [first, { unitPrice: '0.17875600', measureUnit: 'KWH' }],
                  ...options.tier,
                }
              : r,
          ),
        },
      ],
      incentives: [
        {
          description: annual
            ? '12pm to 3pm every day, reasonable use 24 kWh/day'
            : '24kWhs/day 12pm-3pm every day. Controlled load charges still apply.',
        },
      ],
      solarFeedInTariff: annual
        ? undefined
        : [
            {
              startDate: '2026-10-01',
              endDate: '9999-12-31',
              tariffUType: 'timeVaryingTariffs',
              timeVaryingTariffs: [
                { period: 'P1Y', rates: evening.rates, timeVariations: evening.timeOfUse },
              ],
            },
          ],
      ...options.contract,
    },
  }
  return input(item).capture
}
function check(options: Parameters<typeof source>[1], excluded = false) {
  return resetEvidence(population([source('test@EME', options)])[0]!, at, excluded)
}

test('the study preserves the pinned hours hold, independent exports and an unreviewed reset conflict', () => {
  const result = studyCoverage(
    at,
    population([
      source('AGL1175228MRE2@EME'),
      source('daily@EME', { controlled: true }),
      source('annual@EME', { annual: true }),
    ]),
    [],
  )
  assert.deepEqual(result.resets, {
    records: 3,
    dailyPeriod: 2,
    annualPeriod: 1,
    dailyMention: 3,
    sourceConflict: 1,
    regulatedDaily: 0,
    unresolvedReset: 1,
    hoursHold: 1,
    controlled: 1,
    physical: 3,
    dailyExample: 1,
  })
  assert.equal(result.inDate.householdExamples, 0)
  assert.equal(result.inDate.pricedBills, 0)
  assert.equal(result.inDate.confirmedPermissions, 0)
  assert.deepEqual(result.withoutHousehold.unstudied, { other: 3 })
  const [held, d, y] = result.results
  assert.equal(held!.resets!.reason, 'conflicting-hours')
  assert.equal(held!.resets!.samples!.heating.conditional, null)
  assert.equal(held!.resets!.samples!.heating.physicalInputKWh, '3.9')
  assert.equal(held!.exportBands[0]!.rates[0]!.unitPrice, '0.15')
  assert.equal(held!.exportBands[0]!.endDate, '9999-12-31')
  assert.equal(d!.resets!.samples!.heating.conditional!.second.firstChargeKWh, '3.9')
  assert.equal(d!.resets!.notes.separateCharges, true)
  const r = y!.resets!
  assert.equal(r.excessAUDPerKWh, '0.17875600')
  assert.equal(r.notes.fairUse, true)
  assert.equal(r.sourceConflict, true)
  assert.deepEqual(r.samples!.dates, ['2027-06-12', '2027-06-13'])
  assert.equal(r.reason, 'unverified-reset')
  assert.equal(r.samples!.heating.conditional, null)
  assert.equal(r.samples!.withSolar.conditional, null)
  assert.equal(y!.exportBands.length, 0)
  assert.doesNotMatch(
    JSON.stringify(result),
    /reasonable use|Controlled load charges|electricityContract":/,
  )
})

test('a reset comparison requires complete schedules and revisions on both local dates', () => {
  assert.equal(check({ brokenSunday: true })!.reason, 'schedule')
  assert.equal(check({ contract: { timeZone: 'AEST' } })!.reason, 'clock')
  assert.equal(check({}, true)!.reason, 'excluded')
  assert.equal(check({ start: '2027-06-11T14:30:01Z' })!.reason, 'revision')
  assert.equal(check({ end: '2027-06-13T14:29:59Z' })!.reason, 'revision')
  assert.equal(check({ end: '2027-06-13T14:30:00Z' })!.reason, null)
})

test('ambiguous circuits and unsupported wording withhold the split while a missing tail leaves quantities', () => {
  assert.equal(check({ contract: { pricingModel: 'TIME_OF_USE_CONT_LOAD' } })!.reason, 'circuit')
  for (const description of [undefined, '24 kWh/day 11am-2pm', '12pm to 3pm every day']) {
    const r = check({ annual: true, contract: { incentives: [{ description }] } })!
    assert.equal(r.reason, 'wording')
    assert.equal(r.samples!.heating.conditional, null)
  }
  const r = check({ tier: { rates: [first] } })!
  assert.equal(r.excessAUDPerKWh, null)
  assert.equal(r.samples!.heating.conditional!.totalChargeKWh, '7.8')
})

test('hours alone cannot supply a missing period, unit, volume or daily reset', () => {
  for (const tier of [
    { period: undefined },
    { period: 'P1M' },
    { rates: [{ ...first, measureUnit: undefined }] },
    { rates: [{ ...first, volume: undefined }] },
    { timeOfUse: band('0', '11:00-13:59').timeOfUse },
  ])
    assert.equal(check({ tier }), null)
  assert.equal(check({ contract: { solarFeedInTariff: undefined } }), null)
})

function fixture() {
  const item = population([source('example@EME', { annual: true, controlled: true })])[0]!
  const { planId, lastUpdated } = item.capture.listing
  const review: SolarSharerReview = {
    endpoint: 'agl',
    planId,
    lastUpdated,
    sha256: item.capture.sha256,
    distributor: 'SA Power Networks',
    retailerDailyKWh: 24,
  }
  return { item, review }
}

test('reviewed standing offer keeps P1Y evidence while the house gets a fresh daily tier', () => {
  const { item, review } = fixture()
  const r = resetEvidence(item, at, false, [review])!
  assert.equal(r.period, 'P1Y')
  assert.equal(r.sourceConflict, true)
  assert.equal(r.reason, null)
  assert.equal(r.circuit, 'with-controlled-load')
  assert.equal(r.regulated!.dailyKWh, 24)
  assert.equal(r.excessAUDPerKWh, '0.17875600')
  const { heating, withSolar } = r.samples!
  for (const pair of [heating, withSolar]) {
    assert.deepEqual(pair.allowance, { dailyKWh: 24 })
    assert.equal(pair.from, '12:00')
    assert.equal(pair.until, '15:00')
    assert.equal(pair.permission, 'unknown')
    assert.equal(pair.gridCharging, 'ask')
    assert.deepEqual(pair.conditional!.first, pair.conditional!.second)
  }
  assert.equal(heating.conditional!.second.firstChargeKWh, '3.9')
  assert.equal(heating.conditional!.totalDeliveredKWh, '7.0395')
  assert.equal(withSolar.conditional!.totalDeliveredKWh, '16.9605')
  assert.doesNotMatch(JSON.stringify(r.samples), /shared|P1Y|conflict/i)
  assert.equal(item.offer.interpretation.freeImport[0]!.period, 'P1Y')
  assert.equal(resetEvidence(item, at, false, [])!.reason, 'unverified-reset')
  assert.equal(resetEvidence(item, at, true, [review])!.samples, null)
})

test('standing status, matching wording and a similar ID cannot substitute for exact review', () => {
  const { item, review } = fixture()
  for (const change of [
    { endpoint: 'other' },
    { planId: review.planId + '2' },
    { lastUpdated: '2026-12-26T05:17:01Z' },
    { distributor: 'Energex' as const },
    { sha256: '0'.repeat(64) },
  ])
    assert.equal(reviewedSolarSharer(item, [{ ...review, ...change }]), null)
  assert.equal(reviewedSolarSharer(item, [review, review]), null)
  assert.equal(reviewedSolarSharer(item), null)
  item.capture.raw = Buffer.concat([item.capture.raw, Buffer.from(' ')])
  assert.equal(reviewedSolarSharer(item, [review]), null)
  const changed = population([item.capture])[0]!
  assert.equal(reviewedSolarSharer(changed, [review]), null)
  const sameName = population([source('AGL1123054SRE3@EME', { annual: true })])[0]!
  assert.equal(resetEvidence(sameName, at, false)!.reason, 'unverified-reset')
})

test('even pinned evidence must be residential standing electricity for the reviewed network', () => {
  const { item, review } = fixture()
  for (const change of [
    { type: 'MARKET' },
    { customerType: 'BUSINESS' },
    { fuelType: 'GAS' },
    { brand: 'other' },
    { geography: { includedPostcodes: ['5000'], distributors: ['Energex'] } },
  ]) {
    const data = { ...item.offer.detail, ...change }
    const raw = Buffer.from(JSON.stringify({ data }))
    const [candidate] = population([
      { endpoint: 'agl', listing: { ...item.capture.listing, ...change }, raw },
    ])
    assert.equal(
      reviewedSolarSharer(candidate!, [{ ...review, sha256: candidate!.capture.sha256 }]),
      null,
    )
  }
})

test('the reviewed retailer can extend the daily benefit without changing the captured volume', () => {
  const { item, review } = fixture()
  const r = resetEvidence(item, at, false, [{ ...review, retailerDailyKWh: 30 }])!
  assert.equal(item.offer.interpretation.freeImport[0]!.volume, 24)
  assert.equal(r.regulated!.minimumDailyKWh, 24)
  assert.equal(r.samples!.heating.conditional!.second.unusedKWh, '12')
  const invalid = resetEvidence(item, at, false, [{ ...review, retailerDailyKWh: -1 }])!
  assert.equal(invalid.reason, 'regulatory-scope')
  assert.equal(invalid.samples, null)
})
