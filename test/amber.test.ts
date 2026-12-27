import assert from 'node:assert/strict'
import test from 'node:test'
import { population } from '../audit/discovery/population.ts'
import { amberEvidence } from '../audit/sapn/amber.ts'
import { studyCoverage } from '../audit/sapn/study.ts'
import { junePair } from '../src/home/midday.ts'
import { dodo } from './fixtures/offers/dodo.ts'
import { at } from './fixtures/home.ts'
import { input } from './fixtures/catalogue.ts'

// Synthetic standing offer and independent test-only review. No archived bytes.
function fixture(contract: object = {}, fields: object = {}) {
  const base = dodo()
  const scope = { ...base.selection.scope, endpoint: 'amber', planId: 'fixed@EME', lastUpdated: at }
  const { capture } = input({
    ...base,
    ...fields,
    selection: { ...base.selection, scope },
    electricityContract: {
      ...base.electricityContract,
      meterTypes: ['Type 0'],
      isFixed: true,
      variation: 'You will not get access to the wholesale rate.',
      solarFeedInTariff: [
        {
          payerType: 'RETAILER',
          tariffUType: 'singleTariff',
          singleTariff: { period: 'P1Y', rates: [{ unitPrice: '0.00', measureUnit: 'KWH' }] },
        },
      ],
      ...contract,
    },
  })
  const item = population([capture])[0]!
  const review = {
    ...scope,
    distributor: 'SA Power Networks' as const,
    sha256: capture.sha256,
    retailerDailyKWh: 24,
  }
  return { item, review, result: amberEvidence(item, at, [review])! }
}

test('the legacy veto and meter exclusion survive the independent fixed tariff check', () => {
  const { item, result } = fixture()
  const { results, unmatchedEvidence } = studyCoverage(at, [item], [])
  const row = results[0]!
  assert.equal(row.screen, 'excluded')
  assert.deepEqual(row.pilotVetoes, ['Owner declines market exposure'])
  assert.deepEqual(
    row.pilotExclusions.map((r) => r.code),
    ['meter'],
  )
  assert.equal(row.freeImport[0]?.status, 'verify')
  assert.equal(row.household, null)
  assert.equal(row.amber?.reason, 'unreviewed')
  assert.equal(unmatchedEvidence.conditionalImports, 0)
  assert.equal(result.pilotBasis, 'wholesale')
  assert.equal(result.pilotSource, '/brand')
  assert.equal(result.fixed?.marketExposure, false)
  assert.equal(result.fixed?.smartShift, false)
  assert.equal(result.fixed?.smartMeter, 'confirm')
  assert.equal(result.fixed?.optIn, 'required')
  assert.equal(result.fixed?.regulated.dailyKWh, 24)
  assert.equal(result.fixed?.retailerCreditAUDPerKWh, '0.00')
  assert.equal(result.fixed?.excessAUDPerKWh, '0.178756')
  const noCredit = fixture({ solarFeedInTariff: undefined }).result
  assert.equal(noCredit.fixed?.retailerCreditAUDPerKWh, null)
  assert.deepEqual(noCredit.samples, result.samples)
  assert.doesNotMatch(JSON.stringify(result), /variation|wholesale rate|electricityContract/)
})

test('the daily cap renews but a 6 kW connection limits the winter refill on both days', () => {
  const { batteryOnly, solar5, solar10, lighterLoad, justShort } = fixture().result.samples!
  // No solar: (6 - 4.7) × 3 × .95² = 3.51975 delivered.
  // Half-size solar: (9.75 grid + 1.95 solar) × .95² = 10.55925.
  // Full-size solar: 12 / .95² - 3.9 solar is within 15.6 kWh of headroom.
  for (const [day, grid, gap] of [
    [batteryOnly, '3.9', '8.48025'],
    [solar5, '9.75', '1.44075'],
    [solar10, '9.396398891967', '0'],
    [lighterLoad, '13.296398891967', '0'],
    [justShort, '13.29', '0.005775'],
  ] as const) {
    assert.equal(day.from, '12:00')
    assert.equal(day.until, '15:00')
    assert.equal(day.gridCharging, 'ask')
    assert.equal(day.permission, 'unknown')
    const r = day.conditional!
    assert.deepEqual(r.first, r.second)
    assert.equal(r.first.firstChargeKWh, grid)
    assert.equal(r.firstShortfallKWh, gap)
    assert.equal(r.secondShortfallKWh, gap)
  }
  assert.equal(batteryOnly.conditional?.first.unusedKWh, '6')
  assert.equal(batteryOnly.conditional?.totalDeliveredKWh, '7.0395')
  assert.equal(solar10.conditional?.totalDeliveredKWh, '16.9605')
})

test('shortfall includes limits on discharge and consent, and uses the actual second balance', () => {
  const home = { postcode: '5000', solar: false, battery: true }
  const hours = { from: '12:00', until: '15:00' }
  const daily = { dailyKWh: 24 }
  const pair = junePair({ at, home }, hours, { sharedOpeningKWh: 24 }).conditional!
  assert.equal(pair.firstShortfallKWh, '8.48025')
  assert.equal(pair.secondShortfallKWh, '12')
  const declined = junePair(
    { at, home: { ...home, solar: true }, gridCharging: 'decline' },
    hours,
    daily,
  )
  assert.equal(declined.conditional?.firstShortfallKWh, '8.48025')
  for (const limits of [{ inverterKW: 1 }, { usableKWh: 2 }, { battery: false }]) {
    const day = junePair({ at, home: { ...home, ...limits } }, hours, daily, 0)
    assert.equal(day.conditional?.firstShortfallKWh, 'inverterKW' in limits ? '9.2925' : '12')
  }
  assert.equal(junePair({ at, home }, hours, null).conditional, null)
})

test('a brand, name, tier or changed revision cannot establish fixed Solar Sharer terms', () => {
  const { item, review } = fixture()
  for (const register of [
    [],
    [review, review],
    [{ ...review, sha256: '0'.repeat(64) }],
    [{ ...review, lastUpdated: '2026-12-26T00:00:00Z' }],
    [{ ...review, distributor: 'Ausgrid' as const }],
  ]) {
    const r = amberEvidence(item, at, register)!
    assert.equal(r.reason, 'unreviewed')
    assert.equal(r.fixed, null)
    assert.equal(r.samples, null)
  }
  assert.equal(amberEvidence(fixture({ isFixed: false }).item, at, [review])?.reason, 'unreviewed')
  assert.equal(fixture({}, { type: 'MARKET' }).result.reason, 'unreviewed')
  assert.equal(amberEvidence(population([input(dodo()).capture])[0]!, at), null)
})

test('unconfirmed pricing, dates, clock, circuit or tier withhold the exercise', () => {
  const period = dodo().electricityContract.tariffPeriod[0]!
  period.timeOfUseRates[1]!.period = 'P1Y'
  for (const [change, reason] of [
    [{ isFixed: undefined }, 'pricing'],
    [{ variation: 'Wholesale prices apply.' }, 'pricing'],
    [{ timeZone: 'AEST' }, 'clock'],
    [{ pricingModel: undefined }, 'circuit'],
    [{ tariffPeriod: [period] }, 'schedule'],
  ] as const) {
    const r = fixture(change).result
    assert.equal(r.reason, reason)
    assert.equal(r.samples, null)
  }
  // Midnight after 13 June in Adelaide is 14:30 UTC.
  assert.equal(fixture({}, { effectiveTo: '2027-06-13T14:29:59Z' }).result.reason, 'revision')
  assert.equal(fixture({}, { effectiveTo: '2027-06-13T14:30:00Z' }).result.reason, null)
  assert.equal(fixture({}, { effectiveFrom: '2027-06-11T14:30:01Z' }).result.reason, 'revision')
})
