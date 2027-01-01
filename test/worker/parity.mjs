import { contractDays } from '../fixtures/contract-days.ts'
import { checkAustralia } from './australia.mjs'
import { nationalSample } from '../../src/ingest/national-sample.ts'
import { buildRegionalRelease } from '../../src/ingest/regional-release.ts'
import { adelaideCases, checkAdelaide } from './adelaide-refresh.mjs'
import { regionalReviews } from '../../src/ingest/regional-reviews.ts'
import { request, example as settingsFor } from '../../src/home/day.ts'
import { regionalDay } from '../../src/home/regional-day.ts'
// Integration check for the shared engine and separate research exercises.
import assert from 'node:assert/strict'
import { launchTestBrowser } from '../helpers/chromium.ts'
import { checkNational } from './static-national.mjs'
import { checkStatic } from './static-refresh.mjs'
import { refreshCases, checkRefresh } from './regional-refresh.mjs'
import { browserBundle } from '../helpers/bundle.ts'
import { candidates, input } from '../../examples/comparison.ts'
import { study } from '../../examples/scenarios.ts'
import { example, period } from '../../examples/opportunities.ts'
import { normalise } from '../../src/offer.ts'
import { flowVersions, fourFree, flowEV } from '../fixtures/offers/flow.ts'
import {
  archivedInputs,
  studyAt,
  studyDatedInputs,
  studySubscriptionInputs,
} from '../fixtures/archived.ts'
import { dailyFixtures, dailyOffer } from '../fixtures/offers/daily.ts'
import { amberStanding, originStanding, solarSharer } from '../fixtures/offers/solar-sharer.ts'
import { radian } from '../fixtures/offers/radian.ts'
import { origin } from '../fixtures/offers/origin.ts'
import { aglRewards } from '../fixtures/offers/agl-rewards.ts'
import { aglStanding } from '../fixtures/offers/agl-standing.ts'
import { dodo } from '../fixtures/offers/dodo.ts'
import { solarMax } from '../fixtures/offers/solarmax.ts'
import { four4free } from '../fixtures/offers/four4free.ts'
import { zerohero } from '../fixtures/offers/zerohero.ts'
import { buildCatalogue } from '../../src/ingest/catalogue.ts'
import { at } from '../fixtures/home.ts'
import { pilot, createCorrection, versions, anytime } from '../fixtures/pilot.ts'
import { createCatalogue, input as homeInput } from '../fixtures/catalogue.ts'
import { sampleRelease } from '../fixtures/regions.ts'
import {
  resolveRegion,
  openRegion,
  compareHome,
  exportReport,
  importReport,
  replayReport,
  summaryCSV,
} from '../../src/engine.ts'
import { surplusKWh } from '../../src/home/surplus.ts'
import { solarSharerWindow } from '../../src/home/solar-sharer.ts'
import { juneDiversion, junePair, middayCharging } from '../../src/home/midday.ts'
import { compareWindows } from '../../src/comparison/windows.ts'
import { fixture, createWindowInput } from '../fixtures/window.ts'
import { day } from '../../examples/billing.ts'
import { flows, terms as blockTerms } from '../../examples/blocks.ts'
import { settleDailyBlocks } from '../../src/billing/blocks.ts'
import { cases as dispatchCases } from '../../examples/block-dispatch.ts'
import { compareBlockPolicies } from '../../src/dispatch/blocks.ts'

const blockCases = ['house-and-pv-first', 'battery-first', 'delayed'].map((order) => [
  day,
  blockTerms,
  flows(order),
])
const windowCases = [0, 1, 2].flatMap((index) => {
  const { candidate, study } = fixture(index)
  return ['2026-12-26', '2027-06-12'].map((date) => [
    { ...createWindowInput(), date },
    [candidate],
    [study],
  ])
})
const roundingOffer = normalise({
  ...example,
  electricityContract: {
    ...example.electricityContract,
    tariffPeriod: [{ ...period, dailySupplyCharge: '0.005' }],
  },
})
// 500 Wh exported at 2 cents makes the half-cent net negative on the short day.
const dst = {
  at: study.at,
  profile: study.profile,
  policies: [study.policies[0]],
  cases: [
    ['2026-04-04T13:30:00Z', 25],
    ['2026-10-03T14:30:00Z', 23],
  ].map(([start, hours]) => {
    const solarWh = Array(hours).fill(0)
    if (hours === 23) solarWh[10] = 500
    return {
      scenario: {
        ...input.scenario,
        id: String(hours),
        start,
        loadWh: Array(hours).fill(0),
        solarWh,
        initialBatteryWh: study.profile.battery.usableWh,
      },
      day: input.day,
    }
  }),
}
const fixtures = [
  [study, candidates],
  [dst, [{ offer: roundingOffer, terms: candidates[1].terms }]],
]
const generatedAt = '2026-12-25T00:00:00Z'
const expected = fixtures.map(([set, offers]) => {
  const json = exportReport(set, offers, generatedAt)
  assert.deepEqual(importReport(json).comparison, replayReport(json, offers))
  return { json, csv: summaryCSV(json) }
})
const runs = importReport(expected[1].json).comparison.offers[0].policies[0].runs
assert.deepEqual(
  runs.map((r) => r.result.comparisonAUD),
  ['0.01', '-0.01'],
)
assert.deepEqual(
  runs.map((r) => r.result.evening.samples[0].at),
  ['2026-04-05T10:30:00.000Z', '2026-10-04T09:30:00.000Z'],
)

// Only the allowlisted projection crosses the worker boundary.
const homeCases = [pilot(), pilot([createCorrection()])].flatMap((c) =>
  [
    [true, false],
    [false, true],
    [false, true, 'set-and-forget'],
    [true, true],
    [false, false],
  ].map(([solar, battery, strategy = 'balanced']) => [
    c,
    { at, home: { postcode: '5000', solar, battery }, strategy },
  ]),
)
const expanded = buildCatalogue(at, [...versions(), anytime(), ...flowVersions()].map(homeInput), [
  createCorrection(),
])
const both = { at, home: { postcode: '5000', solar: true, battery: true } }
for (const request of [
  both,
  { ...both, strategy: 'maximise-earnings' },
  { ...both, strategy: 'set-and-forget' },
  { ...both, storedSales: 'decline' },
  { ...both, gridCharging: 'decline' },
  { ...both, home: { ...both.home, solar: false } },
  { ...both, home: { ...both.home, battery: false } },
])
  homeCases.push([expanded, request])
homeCases.push([createCatalogue(flowEV('tou'), flowEV('4free'), flowEV('single')), both])
const partial = fourFree()
partial.electricityContract.variation = 'Test monthly PEA.'
partial.selection.eveningOrder = null
homeCases.push([createCatalogue(partial), both])

const originals = [
  ...versions(),
  anytime(),
  ...flowVersions(),
  zerohero(),
  zerohero({ controlledLoad: true }),
]
const ten = buildCatalogue(at, originals.map(homeInput), [createCorrection()])
const independent = { ...both, vpp: 'decline', retailerControl: 'decline' }
for (const request of [
  both,
  independent,
  { ...independent, home: { ...both.home, solar: false } },
  { ...independent, home: { ...both.home, battery: false } },
  { ...independent, home: { ...both.home, solar: false, battery: false } },
  { ...independent, home: { ...both.home, solarKW: 4.4 } },
  { ...both, vpp: 'allow', retailerControl: 'allow', strategy: 'maximise-earnings' },
  { ...independent, storedSales: 'decline', gridCharging: 'decline' },
  { ...independent, zerohero: { eveningIncentive: false } },
  { ...independent, zerohero: { rewardPercent: 0 } },
  { ...independent, zerohero: { assumeDailyTier: false } },
])
  homeCases.push([ten, request])
const missingReward = zerohero()
missingReward.electricityContract.incentives.splice(1, 1)
homeCases.push([createCatalogue(missingReward), independent])

const twelve = buildCatalogue(
  at,
  [...originals, four4free(), four4free({ controlledLoad: true })].map(homeInput),
  [createCorrection()],
)
for (const payOnTime of [true, false])
  for (const directDebit of [true, false])
    homeCases.push([
      twelve,
      {
        ...both,
        home: { ...both.home, solarKW: 4.4 },
        payment: { payOnTime, directDebit },
      },
    ])
for (const request of [
  both,
  { ...both, strategy: 'maximise-earnings' },
  { ...both, storedSales: 'decline', gridCharging: 'decline' },
  { ...both, home: { ...both.home, solar: false } },
  { ...both, home: { ...both.home, battery: false } },
  { ...both, home: { ...both.home, solar: false, battery: false } },
])
  homeCases.push([twelve, request])
const missingDebit = four4free()
missingDebit.electricityContract.discounts.shift()
const noReset = four4free({ controlledLoad: true })
noReset.selection.eveningOrder = null
homeCases.push([buildCatalogue(at, [missingDebit, noReset].map(homeInput), []), both])

const withSolarMax = [...originals, four4free(), four4free({ controlledLoad: true }), solarMax()]
const thirteen = buildCatalogue(at, withSolarMax.map(homeInput), [createCorrection()])
for (const solarMaxClock of ['LOCAL', 'AEST'])
  for (const request of [
    both,
    { ...both, home: { ...both.home, solarKW: 6 } },
    { ...both, strategy: 'maximise-earnings', home: { ...both.home, usableKWh: 60 } },
    { ...both, storedSales: 'decline', gridCharging: 'decline' },
    { ...both, home: { ...both.home, solar: false } },
    { ...both, home: { ...both.home, battery: false } },
    { ...both, home: { ...both.home, solar: false, battery: false } },
  ])
    homeCases.push([thirteen, { ...request, solarMaxClock }])
const ambiguous = solarMax()
ambiguous.selection.eveningOrder = null
homeCases.push([buildCatalogue(at, [homeInput(ambiguous)], []), both])

const withDodo = [...withSolarMax, dodo(), dodo({ controlledLoad: true })]
const fifteen = buildCatalogue(at, withDodo.map(homeInput), [createCorrection()])
const batteryOnly = { ...both, home: { ...both.home, solar: false } }
for (const request of [
  both,
  batteryOnly,
  { ...batteryOnly, strategy: 'set-and-forget' },
  { ...batteryOnly, gridCharging: 'decline', circuit: 'yes' },
  { ...batteryOnly, home: { ...batteryOnly.home, battery: false } },
  { ...both, home: { ...both.home, battery: false } },
  { ...both, home: { ...both.home, solarKW: 10.01 } },
  { ...both, home: { ...both.home, inverterKW: 10.01 } },
  { ...both, home: { ...both.home, inverterKW: 1.5 }, solarMaxClock: 'AEST' },
  { ...both, at: '2027-06-30T14:29:59Z' },
  { ...both, at: '2027-06-30T14:30:00Z' },
])
  homeCases.push([fifteen, request])
// Isolate the last covered instant from the independent solar credit expiry.
for (const instant of ['2027-06-30T14:29:59.999Z', '2027-06-30T14:30:00Z'])
  homeCases.push([fifteen, { ...batteryOnly, at: instant }])
const unreviewed = dodo({ controlledLoad: true })
delete unreviewed.selection.solarSharerSha256
homeCases.push([buildCatalogue(at, [homeInput(unreviewed)], []), both])

const sixteen = buildCatalogue(at, [...withDodo, aglStanding()].map(homeInput), [
  createCorrection(),
])
for (const request of [
  both,
  batteryOnly,
  { ...batteryOnly, strategy: 'set-and-forget' },
  { ...batteryOnly, home: { ...batteryOnly.home, battery: false } },
  { ...both, home: { ...both.home, battery: false } },
  { ...both, strategy: 'maximise-earnings' },
  { ...both, gridCharging: 'decline', storedSales: 'decline', solarMaxClock: 'AEST' },
  { ...both, at: '2026-12-08T23:59:59Z' },
  { ...both, at: '2027-06-30T00:00:00Z' },
])
  homeCases.push([sixteen, request])
const unequal = aglStanding()
unequal.electricityContract.tariffPeriod[0].singleRate.rates[1].unitPrice = '0.381002000000000001'
const missingCredit = aglStanding()
missingCredit.electricityContract.solarFeedInTariff = []
for (const offer of [unequal, missingCredit])
  homeCases.push([buildCatalogue(at, [offer, anytime()].map(homeInput), []), both])

const archived = archivedInputs()
// The 26 December replay uses the listed evidence without the test correction.
homeCases.push([buildCatalogue(studyAt, archived, []), { ...both, at: studyAt }])
const nineteen = buildCatalogue(at, archived, [createCorrection()])
for (const request of [
  both,
  batteryOnly,
  { ...batteryOnly, strategy: 'set-and-forget' },
  { ...batteryOnly, gridCharging: 'decline', circuit: 'yes' },
  { ...batteryOnly, home: { ...batteryOnly.home, inverterKW: 1.5 } },
  { ...batteryOnly, home: { ...batteryOnly.home, battery: false } },
  { ...both, home: { ...both.home, battery: false } },
  { ...both, strategy: 'maximise-earnings' },
  { ...both, storedSales: 'decline', solarMaxClock: 'AEST' },
  { ...both, at: '2026-10-26T23:59:59Z' },
  { ...both, at: '2026-10-27T00:00:00Z' },
])
  homeCases.push([nineteen, request])
const missingPeak = origin()
missingPeak.electricityContract.solarFeedInTariff.shift()
const missingOutside = origin('flat')
missingOutside.electricityContract.solarFeedInTariff.pop()
const shiftedPeak = origin('timed')
shiftedPeak.electricityContract.tariffPeriod[0].timeOfUseRates[0].timeOfUse[0].startTime = '16:00'
homeCases.push([
  buildCatalogue(at, [missingPeak, missingOutside, shiftedPeak].map(homeInput), []),
  both,
])

const withQuote = buildCatalogue(at, archived, [createCorrection()], aglRewards())
for (const request of [
  both,
  { ...both, strategy: 'maximise-earnings', vpp: 'decline', retailerControl: 'decline' },
  { ...both, storedSales: 'decline', solarMaxClock: 'AEST' },
  { ...both, home: { ...both.home, battery: false } },
  batteryOnly,
  { ...batteryOnly, strategy: 'set-and-forget' },
  { ...batteryOnly, gridCharging: 'decline' },
  { ...batteryOnly, home: { ...batteryOnly.home, inverterKW: 2 } },
  { ...batteryOnly, home: { ...batteryOnly.home, battery: false } },
  { ...both, home: { ...both.home, postcode: '5001' } },
])
  homeCases.push([withQuote, request])
for (const change of [
  { purchases: null },
  { supplyAUD: null },
  { retailer: { ...aglRewards().retailer, evening: null } },
  { retailer: { ...aglRewards().retailer, outsideAUDPerKWh: null } },
])
  homeCases.push([buildCatalogue(at, [], [], { ...aglRewards(), ...change }), both])

const mixed = buildCatalogue(
  at,
  [...archived, ...studyDatedInputs(), ...studySubscriptionInputs()],
  [createCorrection()],
  aglRewards(),
)
// Four visits and the full action matrix. Omit defaults on the first visit.
for (const input of [both, batteryOnly]) {
  const withoutBattery = { ...input, home: { ...input.home, battery: false } }
  const visits = [
    input,
    withoutBattery,
    { ...input, strategy: 'set-and-forget' },
    { ...input, strategy: 'maximise-earnings' },
  ]
  for (const visit of visits) homeCases.push([mixed, visit], [mixed, { ...visit, usage: 'any' }])
}
for (const request of [
  { ...both, storedSales: 'decline' },
  { ...both, storedSales: 'allow', solarMaxClock: 'AEST' },
  { ...batteryOnly, gridCharging: 'decline' },
  { ...batteryOnly, at: '2027-06-30T00:00:00Z' },
])
  homeCases.push([mixed, request])
homeCases.push([mixed, independent], [mixed, { ...both, vpp: 'allow', retailerControl: 'allow' }])
const pin = (planId) => {
  const matches = mixed.versions.filter((v) => v.planId === planId)
  assert.equal(matches.length, 1, planId)
  return matches[0].key
}
const heroPin = pin('GLO1127666MRE2@EME')
const oneRate = pin('OVO704473MRE26@EME')
const topUps = pin('OVO704475MRE26@EME')
const labelled = versions()[2]
labelled.displayName += ' VPP'
const membership = createCatalogue(versions()[0], labelled)
homeCases.push([
  membership,
  {
    ...both,
    noVppOnly: true,
    current: membership.versions[0].key,
    keptKeys: [membership.versions[1].key],
    starredKeys: [membership.versions[1].key],
  },
])
for (const request of [
  {
    ...independent,
    noVppOnly: true,
    current: oneRate,
    keptKeys: [heroPin],
    starredKeys: [heroPin, mixed.quote.key],
    shortlistOnly: true,
    eveningBoostOnly: true,
  },
  ...['annual', 'summer', 'winter', 'name'].map((sort) => ({
    ...both,
    sort,
    current: heroPin,
    usage: 'any',
  })),
  { ...batteryOnly, noVppOnly: true },
  { ...batteryOnly, allMatches: true, usage: 'any', strategy: 'set-and-forget' },
  { ...both, home: { ...both.home, battery: false }, noVppOnly: true },
  { ...batteryOnly, home: { ...batteryOnly.home, battery: false }, noVppOnly: true },
  { ...both, lookup: { endpoint: 'globird', planId: 'GLO1127666MRE2@EME' } },
  {
    ...both,
    current: heroPin,
    strategy: 'maximise-earnings',
    exportPair: [pin('COV1117616MRE3@EME'), mixed.quote.key],
  },
  { ...both, home: { ...both.home, solarKW: 5 }, exportPair: [heroPin, pin('COV1117616MRE3@EME')] },
  { ...both, current: heroPin, strategy: 'maximise-earnings' },
  { ...both, current: mixed.quote.key, strategy: 'maximise-earnings' },
  { ...both, current: pin('FP11199048MRE2@EME') },
  { ...both, current: heroPin, circuit: 'yes' },
  { ...both, usage: 'single-rate', current: heroPin, lookup: { planId: 'FP11199048MRE2@EME' } },
  { ...both, usage: 'single-rate', circuit: 'yes', current: mixed.quote.key },
  { ...both, usage: 'any', circuit: 'no', current: pin('FP11199047MRE2@EME') },
  {
    ...both,
    current: oneRate,
    keptKeys: [topUps],
    starredKeys: [topUps, pin('COV1117616MRE3@EME')],
    shortlistOnly: true,
    freeHoursOnly: true,
    eveningBoostOnly: true,
  },
  {
    ...both,
    eveningBoostOnly: true,
    storedSales: 'decline',
    zerohero: { eveningIncentive: false },
  },
  {
    ...both,
    current: pin('ORI1214874MRE1@EME'),
    freeHoursOnly: true,
    keptKeys: [mixed.quote.key],
    starredKeys: [pin('COV1117616MRE3@EME'), mixed.quote.key],
    shortlistOnly: true,
  },
  { ...batteryOnly, usage: 'single-rate', current: oneRate },
  { ...batteryOnly, eveningBoostOnly: true, current: oneRate, keptKeys: [topUps] },
  { ...batteryOnly, circuit: 'yes', current: oneRate },
  { ...batteryOnly, current: oneRate },
  { ...batteryOnly, current: oneRate, strategy: 'set-and-forget' },
  {
    ...batteryOnly,
    current: oneRate,
    strategy: 'set-and-forget',
    keptKeys: [topUps],
    starredKeys: [topUps],
  },
  {
    ...both,
    current: heroPin,
    strategy: 'maximise-earnings',
    starredKeys: [mixed.quote.key, pin('COV1117616MRE3@EME')],
    shortlistOnly: true,
  },
  { ...both, home: { ...both.home, battery: false }, current: topUps },
  { ...batteryOnly, home: { ...batteryOnly.home, battery: false }, current: topUps },
])
  homeCases.push([mixed, request])
const invalidCatalogue = structuredClone(mixed)
invalidCatalogue.versions.find((v) => v.family === 'managed-subscription').vpp.selfScheduling = true
const invalidMeter = createCatalogue(amberStanding())
invalidMeter.versions[0].meterTypes = ['Type 4']
const unverified = amberStanding()
delete unverified.selection.fixedPriceSha256
const heldAmber = createCatalogue(unverified)
homeCases.push([heldAmber, batteryOnly])
const invalidSplit = structuredClone(heldAmber)
invalidSplit.versions[0].freeWindow.reviewedSolarSharer = true
const invalidTimer = structuredClone(mixed)
invalidTimer.versions.find((v) => v.family === 'seasonal-timer').listedWindows[1].until = '15:00'
const invalidBusiness = structuredClone(mixed)
delete invalidBusiness.versions.find((v) => v.homeBusinessOnly).homeBusinessOnly
const invalidGap = structuredClone(mixed)
invalidGap.versions.find((v) => v.family === 'easyev').retailer.outsideAUDPerKWh = '0.00'
const invalidLink = structuredClone(mixed)
invalidLink.versions.find((v) => v.planId === 'AGL1175228MRE2@EME').freeWindow.hoursHold = null
const invalidBalance = structuredClone(mixed)
invalidBalance.versions.find((v) => v.planId === 'ORI1202136MRE1@EME').retailer.outsideAUDPerKWh =
  '0.02'
const invalidTrial = structuredClone(mixed)
invalidTrial.versions.find((v) => v.product === 'happy-hour-plus').joinBy = null
const invalidTiers = structuredClone(mixed)
invalidTiers.versions.find((v) => v.product === 'happy-hour').retailer.tailPeriod = 'P1D'
const invalidUsage = structuredClone(mixed)
invalidUsage.versions.find((v) => v.planId === 'FP11199047MRE2@EME').usage = 'TIME_OF_USE'
const missingParticipation = structuredClone(mixed)
delete missingParticipation.versions.find((v) => v.family === 'free4').vpp
const invalidCases = [
  missingParticipation,
  invalidUsage,
  invalidTrial,
  invalidTiers,
  invalidCatalogue,
  invalidMeter,
  invalidSplit,
  invalidTimer,
  invalidBusiness,
  invalidGap,
  invalidLink,
  invalidBalance,
].map((catalogue) => [catalogue, both])
invalidCases.push([mixed, { ...both, keptKeys: ['OVO704475MRE26@EME'] }])
invalidCases.push([mixed, { ...both, freeHoursOnly: 'false' }])
invalidCases.push([mixed, { ...both, eveningBoostOnly: 'false' }])
invalidCases.push([mixed, { ...both, noVppOnly: 'false' }])
for (const args of invalidCases) assert.throws(() => compareHome(...args), { name: 'ZodError' })
const missingTail = dailyOffer(dailyFixtures.covau)
missingTail.electricityContract.tariffPeriod[0].timeOfUseRates[0].rates.pop()
homeCases.push([createCatalogue(missingTail), batteryOnly])
const withoutExcess = originStanding()
delete withoutExcess.selection.excessBand
homeCases.push([createCatalogue(withoutExcess, solarSharer('ovo')), batteryOnly])
const changedReset = solarSharer('agl')
changedReset.electricityContract.incentives[0].description = 'Changed reset'
const missingReview = solarSharer('ovoSingle')
delete missingReview.selection.solarSharerSha256
homeCases.push([createCatalogue(changedReset, missingReview), batteryOnly])
const changedLumo = dailyOffer(dailyFixtures.lumo)
changedLumo.electricityContract.incentives[0].description += ' Battery charging is excluded.'
homeCases.push([createCatalogue(changedLumo, dailyOffer(dailyFixtures.lumoSR)), batteryOnly])
const uncertain = radian()
uncertain.electricityContract.incentives = []
homeCases.push([createCatalogue(uncertain), batteryOnly])

const middayCases = [
  { from: '12:00', until: '15:00', assumedDailyKWh: 24 },
  { from: '11:30', until: '14:30', assumedDailyKWh: 24 },
  { from: '12:00', until: '15:00', assumedDailyKWh: null },
  { from: '10:00', until: '16:00', assumedDailyKWh: 15 },
].flatMap((hours) => [
  [batteryOnly, hours, 6, 1],
  [batteryOnly, hours, 6],
  [both, hours, 6],
])
for (const [month, from, until] of [
  [4, '11:30', '15:30'],
  [4, '10:30', '14:30'],
  [5, '11:30', '15:30'],
  [6, '11:30', '15:30'],
  [7, '11:30', '15:30'],
  [8, '11:30', '15:30'],
  [10, '10:30', '14:30'],
  [10, '11:30', '15:30'],
]) {
  const hours = { from, until, assumedDailyKWh: 24 }
  const timer = { from: '11:30', until: '14:30' }
  middayCases.push(
    [batteryOnly, hours, month],
    [batteryOnly, { ...hours, timer }, month],
    [both, hours, month],
    [both, { ...hours, timer }, month],
  )
}

for (const [from, assumedDailyKWh] of [
  ['12:00', 24],
  ['11:00', 28],
]) {
  for (const solarKW of [5, 10])
    middayCases.push([
      { ...both, home: { ...both.home, solarKW } },
      { from, until: '15:00', assumedDailyKWh },
      6,
    ])
}

const pairCases = [batteryOnly, both, { ...batteryOnly, gridCharging: 'decline' }].flatMap(
  (input) =>
    [
      null,
      { dailyKWh: 24 },
      { sharedOpeningKWh: 24 },
      { sharedOpeningKWh: 0 },
      { sharedOpeningKWh: 14.11 },
    ].map((assumption) => [input, { from: '12:00', until: '15:00' }, assumption]),
)

for (const load of [1.56, 1.57])
  pairCases.push([batteryOnly, { from: '12:00', until: '15:00' }, { dailyKWh: 24 }, load])
pairCases.push([
  { ...both, home: { ...both.home, solarKW: 5 } },
  { from: '12:00', until: '15:00' },
  { dailyKWh: 24 },
])

const diversionCases = [
  { from: '12:00', until: '15:00', assumedDailyKWh: 24 },
  { from: '11:00', until: '15:00', assumedDailyKWh: 28 },
].flatMap((hours) =>
  [
    both,
    { ...both, home: { ...both.home, solarKW: 5 } },
    { ...both, home: { ...both.home, usableKWh: 15 } },
    { ...both, storedSales: 'decline' },
    { ...both, gridCharging: 'decline' },
  ].map((q) => [q, hours]),
)

const surplusCases = [
  ['0', { sampleAUDPerKWh: '0.15' }],
  ...['0.02', '0.03'].flatMap((direct) =>
    [1000, 500, 0].map((remainingWh) => [
      direct,
      { remainingWh, firstAUDPerKWh: '0.11', tailAUDPerKWh: '0.03' },
    ]),
  ),
  ...[15000, 500, 0].map((remainingWh) => [
    '0',
    { remainingWh, firstAUDPerKWh: '0.20', tailAUDPerKWh: '0.05' },
  ]),
  ...['0.00', '0.02', null].map((rate) => [rate, { sampleAUDPerKWh: '0.02' }]),
  ['0.02', null],
  ...['0.35', '0.40'].flatMap((firstAUDPerKWh) =>
    [15000, 500, 0].map((remainingWh) => [
      '0.00',
      { firstAUDPerKWh, remainingWh, tailAUDPerKWh: '0.10' },
    ]),
  ),
]

const solarSharerCases = [
  ...['SA Power Networks', 'Ausgrid', 'Endeavour Energy', 'Essential Energy', 'Energex'].map(
    (distributor) => [{ distributor, retailerDailyKWh: 24 }, '2027-06-12'],
  ),
  [{ distributor: 'SA Power Networks', retailerDailyKWh: 30 }, '2026-07-01'],
  [{ distributor: 'SA Power Networks', retailerDailyKWh: null }, '2027-06-30'],
  [{ distributor: 'SA Power Networks', retailerDailyKWh: 24 }, '2027-07-01'],
  [null, '2027-06-12'],
]

const regionalDays = regionalReviews.flatMap((review) =>
  ['2027-01-12', '2027-06-12', '2027-04-04'].map((date) => [
    review,
    date,
    settingsFor(
      request.parse({
        at,
        home: { postcode: Object.keys(review.keys)[0], solar: true, battery: true },
      }),
    ),
  ]),
)
const regional = await sampleRelease(mixed)
const visits = ['5000', '2000', '4000', '3075', '2250'].flatMap((postcode) =>
  [true, false].flatMap((solar) =>
    [true, false].map((battery) => ({
      at: '2026-12-29T00:00:00Z',
      home: { postcode, solar, battery },
    })),
  ),
)
const saleKeys = [pin('COV1117616MRE3@EME'), 'agl-battery-rewards-5000']
for (const postcode of ['5000', '2000', '5000']) {
  visits.push({
    ...both,
    home: { ...both.home, postcode },
    current: heroPin,
    keptKeys: [saleKeys[0]],
    starredKeys: saleKeys,
    shortlistOnly: true,
    sort: 'annual',
    strategy: 'maximise-earnings',
    exportPair: saleKeys,
  })
}
visits.push({
  ...batteryOnly,
  home: { ...batteryOnly.home, postcode: '3075' },
  gridCharging: 'decline',
  freeHoursOnly: true,
})
for (const at of ['2026-12-31T23:59:59.999Z', '2027-01-01T00:00:00Z'])
  visits.push({ at, home: { postcode: '5000', solar: true, battery: false } })
const expectedRegions = await Promise.all(
  visits.map(async (visit) => {
    const choice = visit.home.postcode === '2250' ? 'Ausgrid' : undefined
    const route = resolveRegion(regional.manifest, visit.home.postcode, choice)
    const compare = await openRegion(regional.manifest, regional.files[route.distributor])
    return JSON.stringify(compare(visit, choice))
  }),
)
const national = await buildRegionalRelease(nationalSample)
const strategies = nationalSample.strategies.map(({ distributor: choice, rows }) => {
  const { postcode, key: current, expiresAt } = rows[0]
  const home = { postcode, solar: true, battery: true }
  const queries = [true, false].flatMap((solar) =>
    [true, false].map((battery) => ({
      at: national.manifest.generatedAt,
      home: { postcode, solar, battery },
    })),
  )
  queries.push(
    { at: national.manifest.reviewAfter, home, current, gridCharging: 'decline' },
    { at: expiresAt, home, current },
  )
  return { manifest: national.manifest, raw: national.files[choice], choice, queries }
})
const expectedStrategies = await Promise.all(
  strategies.map(async ({ manifest, raw, choice, queries }) => {
    const compare = await openRegion(manifest, raw)
    return { error: null, visits: queries.map((q) => compare(q, choice)) }
  }),
)
const refresh = await refreshCases()
const adelaide = await adelaideCases()
const regionalWorker = await browserBundle('test/worker/region-worker.mjs')
const worker = await browserBundle('test/worker/engine-worker.mjs')
const browser = await launchTestBrowser()
try {
  await checkStatic(browser, regionalWorker.text)
  await checkNational(browser, regionalWorker.text)
  await checkAustralia(browser, (await browserBundle('src/national/worker.ts')).text)
  const page = await browser.newPage()
  // Supply a secure origin for Web Crypto entirely offline.
  await page.route('**/*', (route) =>
    route.request().url() === 'https://enket.invalid/'
      ? route.fulfill({ contentType: 'text/html', body: '<!doctype html>' })
      : route.abort(),
  )
  await page.goto('https://enket.invalid/')
  await page.context().setOffline(true)
  const runWorker = (payload) =>
    page.evaluate(async ({ source, ...cases }) => {
      const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
      let worker, timer
      try {
        worker = new Worker(url, { type: 'classic' })
        return await new Promise((resolve, reject) => {
          timer = setTimeout(() => reject(Error('Worker timed out')), 15000)
          worker.onmessage = (e) => resolve(e.data)
          worker.onerror = (e) => {
            e.preventDefault()
            reject(Error('Fixture worker failed at line ' + e.lineno))
          }
          worker.onmessageerror = () => reject(Error('Invalid fixture reply'))
          worker.postMessage(cases)
        })
      } finally {
        clearTimeout(timer)
        worker?.terminate()
        URL.revokeObjectURL(url)
      }
    }, payload)
  const { refreshResults, regionalResults, adelaideResults, strategyResults } = await runWorker({
    source: regionalWorker.text,
    strategies,
    adelaide,
    refresh,
    routing: { postcode: '2250', choice: 'Ausgrid', neighbour: 'Endeavour', extra: '9999' },
    regional,
    visits,
  })
  assert.deepEqual(strategyResults, expectedStrategies)
  await checkAdelaide(adelaide, adelaideResults)
  const {
    components,
    results,
    windows,
    blocks,
    dispatch,
    homes,
    invalidReleaseErrors,
    midday,
    pairs,
    solarSharer,
    timers,
    diversions,
    surplus,
  } = await runWorker({
    source: worker.text,
    contractDays,
    regionalDays,
    fixtures,
    generatedAt,
    windowCases,
    blockCases,
    dispatchCases,
    homeCases,
    invalidCases,
    middayCases,
    pairCases,
    solarSharerCases,
    diversionCases,
    surplusCases,
  })
  await checkRefresh(refresh, refreshResults)
  assert.deepEqual(
    components,
    contractDays.map((d) => d.expected),
  )
  assert.deepEqual(regionalResults, {
    visits: expectedRegions,
    rejected: ['Error', 'ZodError'],
    split: { status: 'choose-network', networks: ['Ausgrid', 'Endeavour'] },
  })
  assert.deepEqual(
    timers,
    regionalDays.map((args) => regionalDay(...args)),
  )
  assert.deepEqual(
    diversions,
    diversionCases.map((args) => juneDiversion(...args)),
  )
  assert.deepEqual(
    surplus,
    surplusCases.map((args) => surplusKWh(...args)),
  )
  assert.deepEqual(
    solarSharer,
    solarSharerCases.map((args) => solarSharerWindow(...args)),
  )
  assert.deepEqual(
    pairs,
    pairCases.map((args) => JSON.stringify(junePair(...args))),
  )
  assert.deepEqual(
    midday,
    middayCases.map((args) => JSON.stringify(middayCharging(...args))),
  )
  assert.deepEqual(
    invalidReleaseErrors,
    invalidCases.map(() => 'ZodError'),
  )
  assert.deepEqual(
    homes,
    homeCases.map((args) => JSON.stringify(compareHome(...args))),
  )
  assert.deepEqual(
    dispatch,
    dispatchCases.map((input) => JSON.stringify(compareBlockPolicies(input))),
  )
  assert.deepEqual(
    blocks,
    blockCases.map((args) => JSON.stringify(settleDailyBlocks(...args))),
  )
  assert.deepEqual(
    windows,
    windowCases.map((args) => JSON.stringify(compareWindows(...args))),
  )
  assert.equal(results.length, expected.length)
  for (const [i, { json, csv, replay, snapshot }] of results.entries()) {
    assert.equal(json, expected[i].json)
    assert.equal(csv, expected[i].csv)
    assert.deepEqual(snapshot, importReport(json).comparison)
    assert.deepEqual(replay, snapshot)
  }
  console.log(
    `Node and Chromium worker matched ${homeCases.length} household comparisons, ${visits.length} regional visits, ${strategies.length} strategy files, ${refresh.length} dated and ${adelaide.length} Adelaide offline refresh steps, ${regionalDays.length} regional timers, ${middayCases.length} midday charging examples, ${pairCases.length} June pairs, ${solarSharerCases.length} Solar Sharer checks, ${surplusCases.length} surplus comparisons, ${diversionCases.length} solar diversions,` +
      ' daily block dispatch and settlement, conditional windows, report replay, CSV, both Adelaide DST transitions and ±0.5 cent ties.',
  )
} finally {
  await browser.close()
}
