// No collection, prototype, corrections or supplementary quote.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compareHome } from '../../src/engine.ts'
import { buildCatalogue } from '../../src/ingest/catalogue.ts'
import {
  archivedInputs,
  studyAt,
  studyDatedInputs,
  studySubscriptionInputs,
} from '../../test/fixtures/archived.ts'
import { hasWindow, population } from '../discovery/population.ts'
import { amberReviews } from './amber.ts'
import { lumoPrimaryLoad } from './regional.ts'
import { solarSharerReviews } from './solar-sharer.ts'
import { combinedReviews } from './combined.ts'
import { exportReviews } from './surplus.ts'
import { subscriptionReviews } from './volume.ts'
import { loadStudy, studyCoverage } from './study.ts'

const root = '.enket/p8a3'
const fingerprint = 'ce0ccec8bf7d36a534800a9018946c1cd5754e2e037294c78011bd7eb94606f6'
const inputs = archivedInputs()
const { at, captures, targets } = loadStudy(
  root,
  readFileSync(root + '/capture.json'),
  fingerprint,
  inputs.map(({ selection }) => {
    // Reviewed independently of the incoming bytes and reduced examples.
    if (selection.scope.endpoint === 'flow-power')
      return {
        ...selection,
        accessReview: {
          eligibilitySha256: '237051d1d2f5c75aec9147e6e2dfe89f8e7220e688503c6290ea611b89a6993c',
          additionalRequirements: [],
        },
      }
    if (selection.family !== 'dodo') return selection
    return {
      ...selection,
      solarSharerSha256: selection.controlledLoad
        ? '330ed42afc31d8abe868f9cc46500cba4f9e77a52117bf375b44fe194e13ad42'
        : 'b341633cea0f51befbb7a54734fffe0e0b1d36fc6aa725332ab07083b3ae6b13',
    }
  }),
)
assert.equal(at, studyAt)
const study = studyCoverage(at, captures, targets)
const { omitted, results, ...summary } = study
assert.deepEqual(summary.scope, { captures: 681, free: 84, timed: 27, both: 13, either: 98 })
assert.equal(omitted.length, 57)
assert.ok(omitted.every((r) => r.reason === 'expired'))
assert.equal(omitted.filter((r) => r.window).length, 8)
assert.deepEqual(summary.inDate, {
  captures: 624,
  free: 76,
  timed: 27,
  both: 13,
  either: 90,
  studies: 3,
  hardware: 3,
  conditionalBlocks: 2,
  householdExamples: 19,
  indicativeSummer: 12,
  indicativeWinter: 12,
  indicativeAnnual: 5,
  confirmedPermissions: 0,
  pricedBills: 0,
})
assert.deepEqual(summary.withWindows, {
  ...summary.inDate,
  captures: 90,
  householdExamples: 17,
  indicativeSummer: 10,
  indicativeWinter: 10,
  indicativeAnnual: 4,
})
assert.deepEqual(summary.withoutHousehold, {
  captures: 73,
  free: 64,
  timed: 16,
  both: 7,
  either: 73,
  unstudied: { 'daily-24kWh': 38, 'weekend-15kWh': 2, 'timed-export-only': 9, other: 24 },
})
assert.deepEqual(summary.midday, {
  noon: {
    records: 38,
    local: 32,
    aest: 6,
    general: 20,
    controlled: 18,
    continuous: 38,
    excess: 38,
    dailyMention: 18,
    generalOnlyMention: 12,
    fairUse: 8,
    meterClock: 8,
    adjustment: 2,
    hoursConflict: 4,
    physical: 38,
    conditional: 34,
    mondayWindow: 38,
  },
  weekend: {
    records: 2,
    local: 2,
    aest: 0,
    general: 1,
    controlled: 1,
    continuous: 2,
    excess: 2,
    dailyMention: 2,
    generalOnlyMention: 2,
    fairUse: 0,
    meterClock: 0,
    adjustment: 0,
    hoursConflict: 0,
    physical: 2,
    conditional: 2,
    mondayWindow: 0,
  },
})
for (const { midday, household, study } of results) {
  if (!midday) continue
  assert.ok(!household && !study)
  const { heating, light, withSolar } = midday.samples
  const daily = midday.shape === 'daily-24kWh'
  assert.equal(heating.permission, 'unknown')
  assert.equal(heating.from, daily ? (midday.clock === 'LOCAL' ? '12:00' : '11:30') : '10:00')
  assert.equal(heating.physicalInputKWh, daily ? '3.9' : '17.2')
  assert.equal(heating.houseKWh, daily ? '14.1' : '18.8')
  if (midday.notes.hoursConflict) {
    for (const sample of [heating, light, withSolar]) assert.equal(sample.conditional, null)
  } else {
    assert.equal(heating.conditional.firstChargeKWh, daily ? '3.9' : '0')
    assert.equal(heating.conditional.excessHouseKWh, daily ? '0' : '3.8')
    assert.equal(light.conditional.firstChargeKWh, daily ? '13.296398891967' : '11')
    assert.equal(withSolar.conditional.firstChargeKWh, '9.396398891967')
  }
}
assert.deepEqual(summary.seasonal, {
  records: 8,
  general: 4,
  controlled: 4,
  smartMeter: 8,
  homeBusinessOnly: 4,
  wording: 8,
  bothExcess: 8,
  physicalAllDates: 8,
  conditionalAllDates: 8,
})
const seasonalRows = results.filter((r) => r.seasonal)
for (const row of seasonalRows) {
  assert.ok(!row.household && !row.study && !row.midday)
  assert.equal(row.unstudied, 'other')
  assert.equal(row.screen, 'needs-confirmation')
  assert.ok(row.seasonal.bands.every((b) => b.excessAUDPerKWh === '0.1787'))
  for (const { date, gapMinutes, overlapMinutes, comparison } of row.seasonal.samples) {
    assert.equal(gapMinutes, date === '2027-10-01' ? 360 : 0)
    assert.equal(overlapMinutes, date === '2027-05-01' ? 360 : 0)
    const { heating, light, withSolar, commonTimer } = comparison
    const early =
      (date >= '2027-04-04' && date < '2027-05-01') || (date >= '2027-10-01' && date < '2027-10-03')
    assert.equal(heating.from, early ? '10:30' : '11:30')
    assert.equal(heating.until, early ? '14:30' : '15:30')
    assert.equal(heating.permission, 'unknown')
    assert.equal(heating.houseKWh, '16.45')
    assert.equal(heating.conditional.firstChargeKWh, '7.55')
    assert.equal(commonTimer.conditional.firstChargeKWh, '3.9')
    assert.equal(light.conditional.firstChargeKWh, '13.296398891967')
    if (date === '2027-06-12') assert.equal(withSolar.conditional.firstChargeKWh, '9.396398891967')
  }
}
assert.deepEqual(summary.resets, {
  records: 6,
  dailyPeriod: 3,
  annualPeriod: 3,
  dailyMention: 6,
  sourceConflict: 3,
  regulatedDaily: 3,
  unresolvedReset: 0,
  hoursHold: 1,
  controlled: 4,
  physical: 6,
  dailyExample: 5,
})
const resetRows = results.filter((r) => r.resets)
for (const period of ['P1D', 'P1Y']) {
  const cohort = resetRows.filter((r) => r.resets.period === period)
  assert.deepEqual(cohort.map((r) => r.controlledLoadBlocks).sort(), [1, 3, null])
  for (const row of cohort) {
    const r = row.resets
    const daily = period === 'P1D'
    assert.equal(row.endpoint, 'agl')
    assert.equal(row.clock, 'LOCAL')
    assert.equal(row.unstudied, 'other')
    assert.ok(!row.study && !row.household && !row.midday && !row.seasonal)
    assert.deepEqual(row.pendingChecks, ['network-tariff'])
    assert.deepEqual(r.meterTypes, ['Type 4', 'Type 4a'])
    assert.equal(r.notes.fairUse, !daily)
    assert.equal(r.notes.separateCharges, daily)
    assert.equal(r.excessAUDPerKWh, daily ? '0.1787' : '0.178756')
    assert.equal(r.hoursHold, row.planId === 'AGL1175228MRE2@EME')
    assert.equal(row.timedExport.length, daily ? 2 : 0)
    assert.deepEqual(
      row.exportBands.map((b) => [
        b.windows?.[0].startTime,
        b.windows?.[0].endTime,
        b.rates[0].unitPrice,
      ]),
      daily
        ? [
            ['17:00', '20:59', '0.15'],
            ['21:00', '16:59', '0.00'],
          ]
        : row.controlledLoadBlocks
          ? []
          : [[undefined, undefined, '0.00']],
    )
    const { heating, withSolar } = r.samples
    assert.equal(r.sourceConflict, !daily)
    assert.equal(row.freeImport[0].period, period)
    assert.equal(heating.permission, 'unknown')
    assert.equal(heating.physicalInputKWh, '3.9')
    if (r.hoursHold) {
      assert.equal(heating.conditional, null)
      assert.equal(withSolar.conditional, null)
      continue
    }
    if (daily) assert.equal(r.regulated, null)
    else {
      assert.equal(r.regulated.dailyKWh, 24)
      assert.equal(r.regulated.basis, 'solar-sharer-2026-27')
      assert.equal(r.regulated.clock, 'LOCAL')
    }
    for (const sample of [heating, withSolar]) {
      assert.deepEqual(sample.allowance, { dailyKWh: 24 })
      assert.deepEqual(sample.conditional.first, sample.conditional.second)
    }
    assert.equal(heating.conditional.totalDeliveredKWh, '7.0395')
    assert.equal(withSolar.conditional.totalDeliveredKWh, '16.9605')
  }
}
assert.deepEqual(summary.volume, {
  records: 7,
  multipleBands: 2,
  regulatedDaily: 3,
  marketDaily: 2,
  managedMonthly: 2,
  controlled: 3,
  excess: 3,
  physical: 5,
  conditional: 5,
})
const volumeRows = results.filter((r) => r.volume)
for (const row of volumeRows) {
  const { product, daily, reason, samples, excess, circuit } = row.volume
  assert.ok(!row.study && !row.household && !row.midday && !row.seasonal && !row.resets)
  assert.equal(row.unstudied, 'other')
  assert.equal(row.screen, 'needs-confirmation')
  assert.equal(circuit, row.controlledLoadBlocks ? 'with-controlled-load' : 'general')
  assert.ok(row.freeImport.every((t) => t.volume === null && t.unitPrice === '0.00'))
  if (row.endpoint === 'engie') {
    assert.equal(product, 'set-and-forget')
    assert.equal(row.clock, 'AEST')
    assert.equal(row.freeImport.length, 3)
    assert.equal(reason, 'monthly-allowance-and-retailer-control')
    assert.equal(samples, null)
    assert.equal(daily, null)
    assert.equal(excess, null)
    continue
  }
  const ovo = row.endpoint === 'ovo-energy'
  const charge = row.planId === 'ORI1202136MRE1@EME' || row.planId === 'ORI1202137MRE2@EME'
  assert.equal(row.freeImport[0].period, ovo ? 'P1D' : 'P1Y')
  assert.equal(row.timedExport.length, charge ? 2 : 0)
  assert.equal(row.clock, 'LOCAL')
  assert.equal(product, charge ? 'battery-charge' : 'solar-sharer')
  assert.equal(daily.basis, charge ? 'battery-charge' : 'solar-sharer-2026-27')
  assert.equal(daily.dailyKWh, charge ? 28 : 24)
  if (ovo) assert.equal(excess, null)
  else assert.equal(excess.audPerKWh, charge ? '0.4627273' : '0.17875')
  assert.equal(samples.solar10.conditional.firstChargeKWh, '9.396398891967')
  assert.equal(samples.solar5.conditional.firstChargeKWh, charge ? '11.346398891967' : '9.75')
  for (const sample of Object.values(samples)) assert.equal(sample.permission, 'unknown')
}
assert.deepEqual(summary.surplus, {
  records: 9,
  excluded: 6,
  compared: 9,
  gaps: 2,
  overlaps: 6,
  adjusted: 2,
  unresolved: 4,
})
const exportsOnly = results.filter((r) => r.surplus)
for (const row of exportsOnly) {
  assert.equal(row.unstudied, 'timed-export-only')
  assert.ok(!row.household && !row.study && !row.freeImport.length)
  const { product, january, june, importBasis, meterTypes } = row.surplus
  const flow = row.endpoint === 'flow-power'
  const ev = product === 'happy-hour-ev'
  const plus = product === 'happy-hour-plus'
  const fixed = row.endpoint === 'covau'
  assert.equal(row.screen, flow ? 'excluded' : 'needs-confirmation')
  assert.equal(importBasis, flow ? (ev ? 'adjusted' : 'unresolved') : 'published')
  if (flow) {
    assert.deepEqual(meterTypes, [ev ? 'Type 4' : 'Type 0'])
    assert.deepEqual(row.pilotVetoes, ev ? ['Owner declines market exposure'] : [])
    assert.deepEqual(
      row.pilotExclusions.map((r) => r.code),
      ev ? [] : ['meter'],
    )
    assert.deepEqual(
      row.exportBands.map((b) => b.period),
      ev ? ['P1D', 'P1D', 'P1D'] : ['P1D', 'P1Y', 'P1Y'],
    )
  }
  for (const sample of [january, june]) {
    const summer = sample === january
    assert.equal(sample.from, flow ? '17:30' : fixed ? (summer ? '16:30' : '15:30') : '16:00')
    assert.equal(sample.until, flow ? '21:30' : fixed ? (summer ? '23:30' : '22:30') : '23:00')
    assert.equal(sample.noonBasis, product === 'easyev' ? 'all-other-times-wording' : 'listed')
    assert.equal(sample.noon.directCreditAUD, '0')
    assert.equal(sample.at16.directPermission, 'unknown')
    assert.equal(sample.at16.storedPermission, 'unknown')
    assert.equal(
      sample.at16.shiftGainAUD,
      flow ? (plus ? '0.361' : '0.315875') : fixed && summer ? '0.01805' : '-0.00195',
    )
    assert.equal(
      sample.after14500Wh?.shiftGainAUD,
      flow ? (plus ? '0.24025' : '0.21525') : undefined,
    )
    assert.equal(sample.after15000Wh?.shiftGainAUD, flow ? '0.09025' : undefined)
  }
}
const both = results.filter((r) => !r.household && r.freeImport.length && r.timedExport.length)
assert.deepEqual(both.map((r) => r.endpoint).sort(), [
  'agl',
  'agl',
  'agl',
  'flow-power',
  'flow-power',
  'origin',
  'origin',
])
assert.ok(both.every((r) => !r.surplus))
assert.deepEqual(summary.combined, {
  records: 7,
  exportComparisons: 7,
  excluded: 2,
  conflictingHours: 1,
  withRefill10kW: 4,
  withRefill5kW: 2,
})
assert.deepEqual(
  results.filter((r) => r.combined),
  both,
)
for (const row of both) {
  const { reason, samples, exportOnly, product, importBasis, meterTypes } = row.combined
  const flow = row.endpoint === 'flow-power'
  const origin = row.endpoint === 'origin'
  const ev = row.planId === 'FP11199377MRE1@EME'
  const conflict = row.planId === 'AGL1175228MRE2@EME'
  assert.equal(
    product,
    flow ? (ev ? '4free-ev' : '4free') : origin ? 'battery-charge' : 'three-for-free',
  )
  assert.equal(row.screen, flow ? 'excluded' : 'needs-confirmation')
  assert.equal(reason, flow ? 'excluded' : conflict ? 'conflicting-hours' : null)
  assert.equal(importBasis, flow ? (ev ? 'adjusted' : 'unresolved') : 'published')
  assert.equal(row.freeImport[0].status, flow ? 'verify' : 'listed')
  assert.equal(row.freeImport[0].volume, flow ? 32 : origin ? null : 24)
  if (flow) {
    assert.deepEqual(meterTypes, [ev ? 'Type 4' : 'Type 0'])
    assert.deepEqual(
      row.pilotExclusions.map((r) => r.code),
      ev ? [] : ['meter'],
    )
    assert.deepEqual(row.pilotVetoes, ev ? ['Owner declines market exposure'] : [])
  }
  assert.equal(exportOnly.schedule.from, flow ? '17:30' : origin ? '18:00' : '17:00')
  assert.equal(exportOnly.schedule.until, flow ? '21:30' : '21:00')
  assert.deepEqual(
    exportOnly.cases.map((c) => c.comparison.shiftGainAUD),
    flow
      ? ['0.1805', '0.120125', '0.045125']
      : origin
        ? ['0.079275', '0.047075', '0.007075', '0.069275', '0.037075', '-0.002925']
        : ['0.135375'],
  )
  if (reason) {
    assert.equal(samples, null)
    continue
  }
  const { solar10, solar5, smallerBattery } = samples
  const prior = origin
    ? row.volume.samples.solar10.conditional
    : row.resets.samples.withSolar.conditional.first
  assert.equal(solar10.keep.gridForHomeKWh, prior.firstChargeKWh)
  assert.equal(solar10.evening.gridForHomeKWh, '10.396398891967')
  assert.equal(solar10.evening.storedSolarExportKWh, '0.9025')
  assert.equal(solar5.keep.shortfallKWh, origin ? '0' : '1.44075')
  assert.equal(solar5.evening?.gridForHomeKWh, origin ? '12.346398891967' : undefined)
  assert.equal(smallerBattery.reason, 'storage-room')
  assert.equal(smallerBattery.direct.directSolarKWh, '1')
  assert.equal(smallerBattery.evening, null)
}
assert.deepEqual(summary.unmatchedEvidence, {
  importOnly: 57,
  exportOnly: 9,
  both: 7,
  withoutStudy: 0,
  physicalImports: 60,
  conditionalImports: 55,
  exportComparisons: 16,
})
const amberRows = results.filter((r) => r.amber)
assert.deepEqual(
  amberRows.map((r) => r.planId),
  ['AMB1127898SRE1@EME'],
)
const [amber] = amberRows
assert.equal(amber.screen, 'excluded')
assert.deepEqual(amber.pilotVetoes, ['Owner declines market exposure'])
assert.deepEqual(
  amber.pilotExclusions.map((r) => r.code),
  ['meter'],
)
assert.equal(amber.freeImport[0].status, 'verify')
assert.equal(amber.freeImport[0].unitPrice, '0.00')
assert.equal(amber.amber.pilotSource, '/brand')
assert.deepEqual(amber.amber.meterTypes, ['Type 0'])
const { fixed, samples } = amber.amber
assert.equal(fixed.marketExposure, false)
assert.equal(fixed.regulated.dailyKWh, 24)
assert.equal(fixed.excessAUDPerKWh, '0.178756')
assert.equal(fixed.retailerCreditAUDPerKWh, '0.00')
for (const [sample, shortfall] of [
  [samples.batteryOnly, '8.48025'],
  [samples.solar5, '1.44075'],
  [samples.solar10, '0'],
  [samples.lighterLoad, '0'],
  [samples.justShort, '0.005775'],
]) {
  assert.equal(sample.permission, 'unknown')
  assert.equal(sample.gridCharging, 'ask')
  assert.equal(sample.conditional.firstShortfallKWh, shortfall)
  assert.equal(sample.conditional.secondShortfallKWh, shortfall)
}
const featured = results.filter(hasWindow)
assert.equal(featured.filter((r) => r.screen === 'excluded').length, 12)
assert.equal(featured.filter((r) => r.screen === 'needs-confirmation').length, 78)
assert.equal(results.filter((r) => r.usage === 'time-of-use').length, 345)
assert.equal(featured.filter((r) => r.usage === 'time-of-use').length, 86)
const singles = featured.filter((r) => r.usage === 'single-rate')
assert.equal(singles.length, 4)
assert.ok(
  singles.every((r) => r.endpoint === 'flow-power' && !r.freeImport.length && r.timedExport.length),
)

// Probe the recurring access gate separately from the expanded sale-only route.
const evRows = featured.filter(
  (r) => r.surplus?.product === 'happy-hour-ev' || r.combined?.product === '4free-ev',
)
assert.equal(evRows.length, 3)
for (const row of evRows) {
  const { endpoint, planId, lastUpdated } = row
  const { capture } = captures.find((item) => item.capture.sha256 === row.sha256)
  const selection = {
    scope: {
      endpoint,
      planId,
      lastUpdated,
      postcode: study.postcode,
      distributor: study.distributor,
    },
    family: row.surplus ? 'happy-hour' : 'flow-4free',
    controlledLoad: false,
    fairUseExampleKWh: null,
    accessReview: {
      eligibilitySha256: 'f41bfeaded07eeb5ba7a7b87b069411b833d9168e1910c92ece912f9d6793deb',
      additionalRequirements: row.surplus ? ['ev', 'existing-customer'] : ['ev'],
    },
  }
  const probe = buildCatalogue(at, [{ capture, selection }], [])
  const result = compareHome(probe, {
    at,
    home: { postcode: study.postcode, solar: true, battery: true },
  })
  const offer = result.versions[probe.versions[0].key]
  assert.ok(offer.checks.includes('requires-ev'), planId)
  assert.equal(offer.checks.includes('closed-to-new-customers'), !!row.surplus)
  assert.equal(offer.eligibility, 'needs-confirmation')
  assert.equal(offer.facts.retailer.evening.dailyOrder, null)
  assert.equal(offer.summer.purchasesAUD, null)
}

// Compare the full household outcomes, including holds and unrounded amounts,
// against the portable selection used for worker parity. Source digests differ.
const portable = studyCoverage(
  at,
  population(inputs.map((i) => i.capture)),
  inputs.map(({ selection, capture }) => ({ selection, sha256: capture.sha256 })),
)
assert.deepEqual(summary.householdAssumptions, portable.householdAssumptions)
for (const row of results) {
  assert.equal(row.trace.code, 'missing-terms', row.planId)
  for (const w of row.windows) assert.equal(w.action.permission, null, row.planId)
  if (!row.household) continue
  const match = portable.results.find(
    (r) =>
      r.endpoint === row.endpoint && r.planId === row.planId && r.lastUpdated === row.lastUpdated,
  )
  assert.deepEqual(row.household, match?.household, row.planId)
  assert.equal(row.household.eligibility, 'needs-confirmation')
  assert.equal(row.household.gridPermission, 'unknown')
  assert.equal(row.household.storedExportPermission, 'unknown')
}

function amount(a) {
  return a.status === 'indicative' ? Number(a.value).toFixed(2) : a.reasons.join(', ')
}

if (process.argv.includes('--dated')) {
  // Measure additions against the pinned study without changing either frozen selection.
  const reduced = [...studyDatedInputs(), ...studySubscriptionInputs()]
  const sources = reduced.map(({ selection }) => {
    const { endpoint, planId, lastUpdated } = selection.scope
    const row = featured.find((r) => r.endpoint === endpoint && r.planId === planId)
    assert.ok(row && !row.household && row.lastUpdated === lastUpdated, planId)
    const source = captures.find(
      ({ capture }) =>
        capture.endpoint === endpoint &&
        capture.listing.planId === planId &&
        capture.sha256 === row.sha256,
    )
    assert.ok(source, planId)
    const reviewed = { ...selection }
    if (selection.family === 'managed-subscription') {
      // Classify before selection. The review pin comes from the independent
      // volume study, never from the capture being projected.
      assert.equal(row.volume.reason, 'monthly-allowance-and-retailer-control')
      const pin = subscriptionReviews.find(
        (r) => r.planId === planId && r.lastUpdated === lastUpdated,
      )
      assert.ok(pin)
      reviewed.subscriptionSha256 = pin.sha256
    }
    if (selection.solarSharerSha256 !== undefined) {
      const rule = row.resets?.regulated ?? row.volume?.daily ?? row.amber?.fixed?.regulated
      if (row.midday) {
        const fixed = ['covau', 'sumo-power', 'tango'].includes(endpoint)
        assert.equal(row.midday.clock, fixed ? 'AEST' : 'LOCAL')
        assert.equal(row.midday.samples.heating.from, fixed ? '11:30' : '12:00')
        assert.equal(row.midday.samples.heating.until, fixed ? '14:30' : '15:00')
      } else assert.equal(rule?.basis, 'solar-sharer-2026-27', planId)
      const pin = [...solarSharerReviews, ...amberReviews].find(
        (r) =>
          r.endpoint === endpoint &&
          r.planId === planId &&
          r.lastUpdated === lastUpdated &&
          r.distributor === selection.scope.distributor,
      )
      assert.ok(pin, planId)
      assert.equal(pin.sha256, row.sha256)
      reviewed.solarSharerSha256 = pin.sha256
      if (row.amber) {
        assert.equal(row.amber.fixed.marketExposure, false)
        reviewed.fixedPriceSha256 = pin.sha256
      }
      reviewed.excessBand = pin.excessBand
      if (pin.eligibilitySha256)
        reviewed.accessReview = {
          eligibilitySha256: pin.eligibilitySha256,
          additionalRequirements: [],
        }
    }
    if (selection.family === 'seasonal-timer') {
      assert.ok(row.seasonal.smartMeter && row.seasonal.termsAEST)
      assert.ok(row.seasonal.bands.every((b) => b.hoursMatch))
      reviewed.conflictingHoursSha256 = {
        'ENG1118353SRE1@EME': 'e7b315edd7c36ce5d9e6bcbf805ff62617c0cf7271f38a8a0f257ca4a2fb2b46',
        'ENG1118354SRE1@EME': 'd0c3a036b27ac5d843ba742fd4b603abe9c1c89ebf0f86666176dfb25e96b7b2',
        'ENG1118355SRE3@EME': 'c4103f5b1b30a5ae722a1f319f975366bbe0be83d80ce2bf25842db750783bb2',
        'ENG1118356SRE3@EME': '1d39a78ea11c2f7ad79a5681162e09c2b9f6d7a4b6ce9faced5476433b8f3352',
        'ENG1118357SRE2@EME': 'f42696b3e4893c9d90495c8f1f473e9c6da7e10dc6561092596037b34517078e',
        'ENG1118358SRE2@EME': 'bbe949a1bb1cc942a3a4e26f01a6a72c8ee83efa462a4baa1cf4327f1db95db9',
        'ENG1118352SRE2@EME': '6923a02752250ce0d6784c9ed976d198e09c2d7041a95dbc693d7fc8ec2cec1a',
        'ENG1118351SRE2@EME': '1f6dfcec73308462c68fa74a39056556d53cfb6a5c3d6f9b2120e453f220de63',
      }[planId]
    }
    if (endpoint === 'lumo') reviewed.primaryLoadSha256 = lumoPrimaryLoad[planId]
    if (
      selection.family === 'easyev' ||
      selection.family === 'linked-sale' ||
      selection.family === 'flow-sale'
    ) {
      const product = row.combined?.product ?? row.surplus?.product
      if (selection.family === 'flow-sale' && selection.accessReview)
        reviewed.accessReview = {
          ...selection.accessReview,
          eligibilitySha256: 'f41bfeaded07eeb5ba7a7b87b069411b833d9168e1910c92ece912f9d6793deb',
        }
      assert.ok(product)
      const pin = (row.combined ? combinedReviews : exportReviews).find(
        (r) =>
          r.product === product &&
          r.endpoint === endpoint &&
          r.planId === planId &&
          r.lastUpdated === lastUpdated &&
          r.distributor === selection.scope.distributor,
      )
      assert.equal(pin?.sha256, row.sha256, planId)
      reviewed.marketTermsSha256 = pin.sha256
    } else if (selection.marketTermsSha256 !== undefined) {
      // Reviewed full market responses, separate from standing reviews.
      reviewed.marketTermsSha256 = {
        'DIA1122059MRE2@EME': 'f11d7296260586bac3c554305c3c9e491dab01dcbd8a58226b23937e02413d6a',
        'DIA1122060MRE2@EME': 'aadf3a750ce23eed5cf191723819068cb63a83e3e1f7ebc203b90a3b97b86c71',
        'KOG1221648MRE1@EME': '377531521e919bbb1d1f98952394be2c12908d6ab5a1fab4f593b150faefb72e',
        'KOG1221651MRE1@EME': 'db1aec0eac14b9dab87babad0e9f1bf8d2d78af75c626a23c1fa40422a7797e8',
        'PSH1221610MRE1@EME': 'fc9764ee854dc122a2e9ec3edf5949107788e260daedf7b7e394a9ca27d7b386',
        'PSH1221649MRE1@EME': '93b8f1a9b85498374382f5ebced0f7d5190b9eb24bb0bbbe35c46d50a5684799',
      }[planId]
      assert.equal(reviewed.marketTermsSha256, row.sha256, planId)
    }
    if (endpoint === 'globird' && selection.conflictingHoursSha256 !== undefined) {
      assert.equal(row.midday.reason, 'conflicting-hours')
      // Reviewed archive incentive and scope, independent of the reduced text.
      reviewed.conflictingHoursSha256 = {
        'GLO1176090MRE3@EME': 'e23aa742103a793f6239f649132dc35c155ad4e9072cf49a52900807a55026ab',
        'GLO1176091MRE3@EME': 'fb7e891ccd1d40271e3d34b9f16aafee3a5e19e1d67813b926605ef90094610a',
        'GLO1176090MRE2@EME': '06e2d9a0dbf56a71b023a8f6c5bb5638e6058a2b65f1676eb60b0d10059bd39d',
        'GLO1176091MRE2@EME': '96e535711f08b26ae6dccb276d9699fea1fef9b64b64db793bc843967c7cfc37',
      }[planId]
    }
    return { capture: source.capture, selection: reviewed }
  })
  const run = (entries, solar = true, battery = true) => {
    const catalogue = buildCatalogue(at, entries, [])
    const { versions } = compareHome(catalogue, {
      at,
      home: { postcode: '5000', solar, battery },
    })
    assert.equal(Object.keys(versions).length, entries.length)
    return catalogue.versions.map(({ key }) => {
      // Reduced inputs omit unrelated prices and have different capture keys.
      const { facts, ...outcome } = versions[key]
      if (outcome.status === 'unsupported' || facts.family === 'flow-sale') {
        const { key: _key, ...terms } = facts
        return { ...terms, ...outcome }
      }
      assert.ok(outcome.datedExamples, facts.planId)
      return {
        planId: facts.planId,
        lastUpdated: facts.lastUpdated,
        effectiveFrom: facts.effectiveFrom,
        effectiveTo: facts.effectiveTo,
        offerType: facts.offerType,
        controlledLoad: facts.controlledLoad,
        controlledLoadBlocks: facts.controlledLoadBlocks,
        controlledLoadDates: facts.controlledLoadDates,
        timedControlledLoadBlocks: facts.timedControlledLoadBlocks,
        homeBusinessOnly: facts.homeBusinessOnly,
        listedClock: facts.listedClock,
        listedWindows: facts.listedWindows,
        ...((outcome.exampleKind === 'surplus' ||
          outcome.consecutiveDays ||
          (facts.offerType === 'MARKET' && !facts.freeWindow?.hoursHold)) && {
          retailer: facts.retailer,
        }),
        fixedOffer: facts.fixedOffer,
        meterTypes: facts.meterTypes,
        freeWindow: facts.freeWindow,
        ...outcome,
      }
    })
  }
  if (process.argv.includes('--national')) {
    const recurring = targets
      .filter((t) => featured.some((r) => r.sha256 === t.sha256))
      .map(({ selection, sha256 }) => ({
        selection,
        capture: captures.find((r) => r.capture.sha256 === sha256).capture,
      }))
    assert.equal(recurring.length, 17)
    const { nationwide } = await import('../discovery/nationwide.mjs')
    await nationwide([...recurring, ...sources])
  }
  const rows = run(sources)
  assert.deepEqual(rows, run(reduced))
  for (const [solar, battery] of [
    [true, false],
    [false, true],
    [false, false],
  ]) {
    const visit = run(sources, solar, battery)
    assert.deepEqual(visit, run(reduced, solar, battery))
    assert.deepEqual(
      visit.map((r) => r.planId),
      rows.map((r) => r.planId),
    )
    for (const row of visit.filter((r) => r.exampleKind === 'tiered-sale')) {
      assert.equal(row.comparisonOnly, true)
      const day = row.datedExamples.june
      if (!solar || row.requires.includes('ev')) assert.equal(day.status, 'inapplicable')
      else {
        assert.equal(day.status, 'indicative')
        assert.equal(day.cases.length, 1)
        assert.equal(day.cases[0].storedHold, 'no-battery')
      }
    }
  }
  const timers = rows.filter((r) => r.exampleKind === 'timer')
  assert.equal(timers.length, 8)
  assert.equal(timers.filter((r) => r.homeBusinessOnly).length, 4)
  for (const row of timers) {
    const audit = seasonalRows.find((r) => r.planId === row.planId).seasonal
    assert.equal(Boolean(row.homeBusinessOnly), audit.homeBusinessOnly)
    assert.equal(row.checks.includes('home-business-only'), audit.homeBusinessOnly)
    assert.equal(row.controlledLoad, audit.circuit === 'with-controlled-load')
    assert.equal(row.datedExamples.length, audit.samples.length)
    for (const { date, comparison } of audit.samples) {
      const day = row.datedExamples.find((d) => d.date === date)
      assert.equal(day.reason, 'conflicting-hours')
      // The study tests a hypothetical shared allowance. Only compare the
      // independent hardware and useful inputs with the household response.
      for (const [actual, expected] of [
        [day.following, comparison.withSolar],
        [day.fixed, comparison.solarCommonTimer],
      ]) {
        assert.deepEqual(actual, { ...expected, assumedDailyKWh: null, conditional: null })
      }
    }
  }
  const charging = rows.filter((r) => r.exampleKind === 'charging')
  const indicative = charging.filter((r) => r.datedExamples.saturday.status === 'indicative')
  const held = charging.filter((r) => r.datedExamples.saturday.status === 'held')
  assert.equal(charging.length, 47)
  assert.equal(indicative.length, 43)
  const pairs = charging.filter((r) => r.consecutiveDays)
  assert.equal(pairs.length, 22)
  const batteryIncluded = pairs.filter(
    (r) => r.consecutiveDays.solarSharer?.retailerBatteryCharging === 'included-in-primary-load',
  )
  assert.equal(batteryIncluded.length, 5)
  assert.ok(batteryIncluded.every((r) => r.gridPermission === 'unknown'))
  for (const row of pairs) {
    assert.equal(row.consecutiveDays.status, 'indicative')
    assert.equal(row.consecutiveDays.totalDeliveredKWh, '16.9605')
    const audit = featured.find((r) => r.planId === row.planId)
    if (audit.midday) {
      // Preserve each listed clock. Check the protected local hours separately.
      assert.equal(row.freeWindow.clock, audit.midday.clock)
      assert.equal(row.datedExamples.saturday.from, '12:00')
      assert.equal(row.datedExamples.saturday.until, '15:00')
      assert.equal(row.consecutiveDays.solarSharer.dailyKWh, 24)
      assert.equal(row.consecutiveDays.solarSharer.clock, 'LOCAL')
      const review = solarSharerReviews.find((r) => r.sha256 === audit.sha256)
      assert.equal(row.consecutiveDays.solarSharer.retailerDailyKWh, review.retailerDailyKWh)
      assert.equal(
        row.consecutiveDays.solarSharer.retailerBatteryCharging,
        review.retailerBatteryCharging,
      )
      assert.equal(
        row.consecutiveDays.solarSharer.billingPeriodAverageKWhPerDay,
        review.billingPeriodAverageKWhPerDay,
      )
      continue
    }
    if (audit.amber) {
      assert.equal(row.fixedOffer.marketExposure, fixed.marketExposure)
      assert.equal(row.fixedOffer.smartShift, fixed.smartShift)
      assert.equal(row.retailer.audPerKWh, fixed.retailerCreditAUDPerKWh)
      assert.equal(row.freeWindow.excessAUDPerKWh, fixed.excessAUDPerKWh)
      assert.deepEqual(row.consecutiveDays.solarSharer, fixed.regulated)
      assert.deepEqual(row.consecutiveDays.first, samples.solar10.conditional.first)
      assert.deepEqual(row.consecutiveDays.second, samples.solar10.conditional.second)
      assert.equal(row.eligibility, 'needs-confirmation')
      assert.ok(row.checks.includes('meter-conflict'))
      continue
    }
    assert.deepEqual(row.consecutiveDays.solarSharer, audit.resets?.regulated ?? audit.volume.daily)
    const excess = audit.volume?.excess
    assert.deepEqual(
      row.freeWindow.namedExcess,
      excess ? { band: excess.band, audPerKWh: excess.audPerKWh } : undefined,
    )
    assert.equal(
      row.datedExamples.saturday.firstChargeKWh,
      audit.resets
        ? audit.resets.samples.withSolar.conditional.first.firstChargeKWh
        : audit.volume.samples.solar10.conditional.firstChargeKWh,
    )
  }
  const markets = indicative.filter((r) => r.offerType === 'MARKET')
  assert.equal(markets.length, 6)
  for (const r of markets) {
    const audit = featured.find((a) => a.planId === r.planId)
    assert.equal(r.consecutiveDays, undefined)
    assert.equal(r.freeWindow.reviewedSolarSharer, undefined)
    assert.equal(
      r.datedExamples.saturday.firstChargeKWh,
      audit.midday.samples.withSolar.conditional.firstChargeKWh,
    )
  }
  assert.deepEqual(
    held.map((r) => r.planId),
    ['GLO1176090MRE3@EME', 'GLO1176091MRE3@EME', 'GLO1176090MRE2@EME', 'GLO1176091MRE2@EME'],
  )
  for (const conflict of held) {
    assert.equal(conflict.offerType, 'MARKET')
    assert.deepEqual(conflict.freeWindow.hoursHold, {
      reason: 'conflicting-hours',
      incentiveFrom: conflict.planId.endsWith('MRE2@EME') ? '23:00' : '11:00',
      incentiveUntil: '14:00',
    })
    assert.equal(conflict.datedExamples.saturday.physicalInputKWh, '15.6')
    for (const sample of Object.values(conflict.datedExamples)) {
      assert.equal(sample.reason, 'conflicting-hours')
      assert.equal(sample.assumedDailyKWh, null)
      assert.ok(!('firstChargeKWh' in sample))
    }
  }
  const sales = rows.filter((r) => r.exampleKind === 'surplus')
  assert.equal(sales.length, 3)
  for (const row of sales) {
    const audit = featured.find((r) => r.planId === row.planId).surplus
    for (const month of ['january', 'june']) {
      const sample = row.datedExamples[month]
      const expected = audit[month]
      assert.equal(sample.status, 'indicative')
      assert.deepEqual(
        [sample.date, sample.from, sample.until],
        [expected.date, expected.from, expected.until],
      )
      for (const field of ['directCreditAUD', 'storedCreditAUD', 'shiftGainAUD'])
        assert.equal(sample[field], expected.at16[field])
      if (audit.product === 'easyev') {
        assert.equal(row.retailer.gapMinutes, expected.gapMinutes)
        assert.equal(row.retailer.listedOutside.audPerKWh, expected.outsideAUDPerKWh)
        assert.equal(row.retailer.outsideAUDPerKWh, null)
        for (const check of audit.review.checks) assert.ok(row.checks.includes(check))
      }
    }
  }
  const linked = rows.filter((r) => r.exampleKind === 'linked-sale')
  assert.equal(linked.length, 5)
  for (const row of linked) {
    const audit = featured.find((r) => r.planId === row.planId).combined
    assert.equal(row.gridPermission, 'unknown')
    assert.equal(row.datedExamples.june.retailerBatteryCharging, 'product-guidance')
    const { charging, spareSale, alternatives, balance } = row.datedExamples.june
    assert.equal(balance, audit.exportOnly.balance)
    assert.equal(spareSale.status, 'indicative')
    assert.equal(spareSale.cases.length, audit.exportOnly.cases.length)
    for (const [index, expected] of audit.exportOnly.cases.entries()) {
      const actual = spareSale.cases[index]
      assert.equal(actual.directAUDPerKWh, expected.directAUDPerKWh)
      assert.equal(actual.remainingWh, expected.remainingWh)
      for (const field of ['directCreditAUD', 'storedCreditAUD', 'shiftGainAUD'])
        assert.equal(actual[field], expected.comparison[field])
    }
    if (audit.reason) {
      assert.equal(charging.reason, 'conflicting-hours')
      assert.equal(charging.conditional, null)
      assert.equal(alternatives.reason, audit.reason)
      assert.deepEqual(alternatives.cases, [])
    } else {
      const { status, cases, ...flows } = alternatives
      assert.equal(status, 'indicative')
      assert.deepEqual(flows, audit.samples.solar10)
      assert.deepEqual(cases, spareSale.cases)
      assert.equal(charging.conditional.firstChargeKWh, flows.keep.gridForHomeKWh)
    }
  }
  const tiered = rows.filter((r) => r.exampleKind === 'tiered-sale')
  assert.equal(tiered.length, 8)
  for (const row of tiered) {
    const source = featured.find((r) => r.planId === row.planId)
    assert.equal(row.product, source.surplus?.product ?? source.combined.product)
    assert.equal(row.pilotScreen.status, source.screen)
    assert.equal(
      row.pilotScreen.reason,
      source.pilotVetoes.length ? 'market-exposure-veto' : source.pilotExclusions[0].code,
    )
    assert.equal(row.purchases, null)
    assert.equal(row.comparisonOnly, true)
    assert.equal(row.checks.includes('requires-ev'), row.product.endsWith('-ev'))
    for (const month of ['january', 'june']) {
      const day = row.datedExamples[month]
      const audit = source.surplus?.[month]
      const expected = audit
        ? [audit.at16, audit.after14500Wh, audit.after15000Wh]
        : source.combined.exportOnly.cases.map((c) => c.comparison)
      assert.equal(day.status, 'indicative')
      assert.deepEqual(
        day.cases.map((c) => c.remainingWh),
        [15000, 500, 0],
      )
      assert.deepEqual(
        day.cases.map((c) => c.shiftGainAUD),
        expected.map((c) => c.shiftGainAUD),
      )
    }
  }
  const unsupported = rows.filter((r) => r.status === 'unsupported')
  assert.deepEqual(
    unsupported.map((r) => [r.planId, r.timedControlledLoadBlocks]),
    [
      ['ENG1230062MRE1@EME', 0],
      ['ENG1230061MRE1@EME', 3],
    ],
  )
  for (const row of unsupported) {
    assert.equal(row.reason, 'monthly-allowance-and-retailer-control')
    assert.equal(row.annualAUD.status, 'held')
    assert.ok(!('datedExamples' in row))
  }
  const recurring = summary.withWindows.householdExamples
  // Exactly one outcome per window, including unsupported and historical rows.
  const ids = featured
    .filter((r) => r.household)
    .concat(rows)
    .map((r) => r.planId)
  assert.deepEqual(ids.sort(), featured.map((r) => r.planId).sort())
  console.log({
    windows: featured.length,
    recurring,
    dated: charging.length + sales.length + timers.length + linked.length + tiered.length,
    comparisonOnly: tiered.length,
    linked: linked.length,
    linkedWithRefill: linked.filter((r) => r.datedExamples.june.alternatives.evening).length,
    heldTimers: timers.length,
    unsupported: unsupported.length,
    charging: charging.length,
    indicativeCharging: indicative.length,
    heldCharging: held.length,
    reviewedPairs: pairs.length,
    retailerIncludesBattery: batteryIncluded.length,
    sales: sales.length,
    remaining: featured.length - recurring - rows.length,
  })
} else if (process.argv.includes('--historical')) {
  // Only the cross-check needs the earlier discovery archive.
  const { discoveryCaptures } = await import('../discovery/captures.mjs')
  const { matchHistorical } = await import('./historical.ts')
  const report = matchHistorical(discoveryCaptures(), study)
  assert.equal(report.discovery.at, '2026-12-25T00:00:00Z')
  assert.equal(report.discovery.region.captures, 71)
  assert.equal(report.discovery.withWindows.captures, 13)
  assert.equal(report.discovery.withWindows.householdExamples, 4)
  assert.equal(report.discovery.withWindows.datedExamples, 9)
  assert.deepEqual(report.matches.map((r) => r.endpoint + '/' + r.planId).sort(), [
    'alinta/ALI1138361SRE2@EME',
    'covau/COV1117615MRE3@EME',
    'covau/COV1117999SRE1@EME',
    'future-x/FXP1125577SRE1@EME',
    'globird/GLO1128317SRE2@EME',
    'lumo/LUM1116702SRE3@EME',
    'powershop/PSH1221650SRE1@EME',
    'radian/IOR1219569MRE1@EME',
    'radian/IOR1219570MRE1@EME',
  ])
  for (const r of report.matches) {
    assert.equal(r.discoveryScreen.status, 'needs-confirmation')
    assert.equal(r.studyScreen.status, 'needs-confirmation')
    assert.ok(r.meterTypes?.includes('Type 4'))
    if (r.endpoint === 'radian') {
      assert.deepEqual(r.meterTypes, ['Type 4'])
      assert.equal(r.midday.shape, 'weekend-15kWh')
      assert.equal(r.midday.notes.generalOnlyMention, true)
      assert.equal(r.midday.notes.dailyMention, true)
      assert.equal(r.midday.excessAUDPerKWh, '0.072727')
      assert.equal(r.midday.samples.mondayWindow, false)
      assert.equal(r.midday.samples.heating.conditional.firstChargeKWh, '0')
      assert.equal(r.controlledLoadBlocks, r.planId === 'IOR1219570MRE1@EME' ? 3 : null)
    } else if (r.planId === 'COV1117615MRE3@EME') {
      assert.equal(r.surplus.product, 'evmax')
      assert.equal(r.surplus.january.at16.shiftGainAUD, '0.01805')
      assert.equal(r.surplus.june.at16.shiftGainAUD, '-0.00195')
    } else {
      assert.equal(r.midday.shape, 'daily-24kWh')
      assert.equal(r.midday.samples.mondayWindow, true)
      assert.equal(r.midday.samples.heating.from, r.endpoint === 'covau' ? '11:30' : '12:00')
      assert.equal(r.midday.samples.heating.conditional.firstChargeKWh, '3.9')
    }
  }
  console.log(JSON.stringify({ fingerprint, ...report }, null, 2))
} else if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ fingerprint, ...summary, omitted, results }, null, 2))
} else {
  console.log('26 December 2026 · SA Power Networks · Adelaide 5000 ·', at)
  console.log('57 expired, including eight with windows')
  console.log(
    JSON.stringify(
      {
        scope: summary.scope,
        inDate: summary.inDate,
        withWindows: summary.withWindows,
        withoutHousehold: summary.withoutHousehold,
        unmatchedEvidence: summary.unmatchedEvidence,
        midday: summary.midday,
        seasonal: summary.seasonal,
        resets: summary.resets,
        volume: summary.volume,
        surplus: summary.surplus,
        combined: summary.combined,
      },
      null,
      2,
    ),
  )
  console.log(
    'P7 screen · 8 kW solar and 13.5 kWh usable · 78 windows need confirmation, 12 excluded',
  )
  console.log(
    'June Saturday · general use · assumed daily reset and house first · no battery rights confirmed',
  )
  for (const shape of ['daily-24kWh', 'weekend-15kWh']) {
    const { light, heating, withSolar } = results.find(
      (r) => r.midday?.shape === shape && r.midday.samples?.heating.conditional,
    ).midday.samples
    console.log(
      shape,
      '· conditional first-tier charging in kWh · light',
      light.conditional.firstChargeKWh,
      '· heating',
      heating.conditional.firstChargeKWh,
      '· heating with June solar',
      withSolar.conditional.firstChargeKWh,
    )
  }
  console.log('Seasonal AEST · Adelaide hours · 4.7 kW heating · conditional general use in kWh')
  for (const { date, comparison, gapMinutes, overlapMinutes } of seasonalRows[0].seasonal.samples) {
    const { heating, withSolar, commonTimer, solarCommonTimer } = comparison
    console.log(
      date,
      heating.from + '–' + heating.until,
      '· heating inside / outside',
      heating.houseKWh,
      '/',
      heating.outsideHouseKWh,
      '· charging with adjusted timer / fixed 11:30–14:30',
      heating.conditional.firstChargeKWh,
      '/',
      commonTimer.conditional.firstChargeKWh,
      '· adjusted / fixed with solar',
      withSolar.conditional.firstChargeKWh,
      '/',
      solarCommonTimer.conditional.firstChargeKWh,
      '· schedule gap / overlap in minutes',
      gapMinutes,
      '/',
      overlapMinutes,
    )
  }
  console.log('12–13 June · noon–15:00 Adelaide · general use only · permissions unknown')
  for (const row of resetRows) {
    const { period, reason, regulated } = row.resets
    console.log(
      row.planId,
      '· source',
      period,
      '· controlled load blocks',
      row.controlledLoadBlocks ?? 0,
      '· excess AUD/kWh',
      row.resets.excessAUDPerKWh,
      '·',
      reason ?? (regulated ? 'verified Solar Sharer daily allowance' : 'daily wording agrees'),
    )
  }
  const { heating, withSolar } = resetRows.find((r) => r.resets.regulated).resets.samples
  console.log(
    'Solar Sharer · 24 kWh each day · conditional grid input by day and total delivered later (kWh)',
  )
  for (const [home, sample] of [
    ['Battery only', heating],
    ['With solar', withSolar],
  ]) {
    const { first, second, totalDeliveredKWh } = sample.conditional
    console.log(
      home,
      '·',
      first.firstChargeKWh,
      '/',
      second.firstChargeKWh,
      '· delivered',
      totalDeliveredKWh,
    )
  }
  console.log('12 June · no listed volume · general use only · permissions unknown')
  for (const {
    planId,
    volume: { reason, daily, samples, excess },
  } of volumeRows) {
    if (reason) console.log(planId, '·', reason)
    else
      console.log(
        planId,
        '·',
        daily.basis,
        daily.from + '–' + daily.until,
        daily.dailyKWh,
        'kWh/day · excess AUD/kWh',
        excess?.audPerKWh ?? 'unknown',
        '· conditional grid refill with 10 / 5 kW solar (kWh)',
        samples.solar10.conditional.firstChargeKWh,
        '/',
        samples.solar5.conditional.firstChargeKWh,
      )
  }
  console.log(
    'One spare kWh at 16:00 vs 20:30 Adelaide · conditional change in credit AUD · rights unknown',
  )
  for (const {
    planId,
    screen,
    surplus: { january, june, importBasis, review },
  } of exportsOnly) {
    console.log(
      planId,
      screen,
      '· imports',
      importBasis,
      '· January / June',
      ...[january, june].map((s) => s.from + '–' + s.until + ' ' + s.at16.shiftGainAUD),
      ...(january.after15000Wh ? ['· after 15 kWh', january.after15000Wh.shiftGainAUD] : []),
      '·',
      review.checks.join(', '),
    )
  }
  console.log('June · replace 1 kWh morning solar with free charging for home use · rights unknown')
  for (const {
    planId,
    combined: { reason, samples, exportOnly },
  } of both) {
    console.log(
      planId,
      reason ??
        'grid kWh for home · 10 kW ' +
          samples.solar10.evening.gridForHomeKWh +
          ' · 5 kW ' +
          (samples.solar5.evening?.gridForHomeKWh ?? samples.solar5.reason),
      '· independent gain AUD at 20:30 if already spare ·',
      exportOnly.balance,
      ...exportOnly.cases.map(
        ({ remainingWh, directAUDPerKWh, comparison }) =>
          (remainingWh === null ? '' : remainingWh + ' Wh remaining, ') +
          'direct ' +
          directAUDPerKWh +
          ' → ' +
          comparison.shiftGainAUD,
      ),
    )
  }
  console.log(
    amber.planId,
    '· pilot excluded on brand and meter · reviewed fixed Solar Sharer, no wholesale exposure or SmartShift, zero retailer credit · confirm smart meter, opt-in and charging rights',
  )
  console.log('12–13 June · noon–15:00 Adelaide · 24 kWh/day shared · 12 kWh later demand each day')
  for (const key of ['batteryOnly', 'solar5', 'solar10', 'lighterLoad', 'justShort']) {
    const s = samples[key]
    console.log(
      key,
      '· load kW',
      s.middayKW,
      '· conditional daily grid charge kWh',
      s.conditional.first.firstChargeKWh,
      '· daily shortfall kWh',
      s.conditional.firstShortfallKWh,
    )
  }
  console.log('P9 Balanced · 10 kW solar and 32 kWh usable · indicative AUD per day / year')
  for (const row of results) {
    const h = row.household
    if (!h) continue
    console.log(
      row.endpoint,
      row.planId,
      hasWindow(row) ? row.usage : 'no recognised window',
      h.family,
      '· summer',
      amount(h.summer.netAUD),
      '· winter',
      amount(h.winter.netAUD),
      '· annual',
      amount(h.annualAUD),
    )
  }
}
