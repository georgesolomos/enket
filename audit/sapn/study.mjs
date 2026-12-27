// No collection, prototype, corrections or supplementary quote.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { archivedInputs, studyAt } from '../../test/archived-fixture.ts'
import { hasWindow, population } from '../discovery/population.ts'
import { loadStudy, studyCoverage } from './study.ts'

const root = '.enket/p8a3'
const fingerprint = 'ce0ccec8bf7d36a534800a9018946c1cd5754e2e037294c78011bd7eb94606f6'
const inputs = archivedInputs()
const { at, captures, targets } = loadStudy(
  root,
  readFileSync(root + '/capture.json'),
  fingerprint,
  inputs.map((i) => i.selection),
)
assert.equal(at, studyAt)
const { omitted, results, ...summary } = studyCoverage(at, captures, targets)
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
  indicativeWinter: 11,
  indicativeAnnual: 5,
  confirmedPermissions: 0,
  pricedBills: 0,
})
assert.deepEqual(summary.withWindows, {
  ...summary.inDate,
  captures: 90,
  householdExamples: 17,
  indicativeSummer: 10,
  indicativeWinter: 9,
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
  resetConflict: 3,
  hoursHold: 1,
  controlled: 4,
  physical: 6,
  dailyExample: 5,
  alternatives: 3,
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
    assert.equal(heating.daily.permission, 'unknown')
    assert.equal(heating.daily.physicalInputKWh, '3.9')
    if (r.hoursHold) {
      assert.equal(heating.daily.conditional, null)
      assert.equal(withSolar.daily.conditional, null)
      continue
    }
    assert.equal(heating.daily.conditional.totalDeliveredKWh, '7.0395')
    assert.equal(withSolar.daily.conditional.totalDeliveredKWh, '16.9605')
    if (!daily) {
      assert.equal(heating.sharedFull.conditional.second.excessHouseKWh, '8.1')
      assert.equal(heating.sharedFull.conditional.totalDeliveredKWh, '3.51975')
      assert.equal(withSolar.sharedFull.conditional.second.unusedKWh, '0.407202216066')
      assert.equal(heating.sharedSpent.conditional.totalDeliveredKWh, '0')
    }
  }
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

if (process.argv.includes('--json')) {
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
        midday: summary.midday,
        seasonal: summary.seasonal,
        resets: summary.resets,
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
    const { period, reason, conflict } = row.resets
    console.log(
      row.planId,
      period,
      '· controlled load blocks',
      row.controlledLoadBlocks ?? 0,
      '· excess AUD/kWh',
      row.resets.excessAUDPerKWh,
      '·',
      reason ?? (conflict ? 'daily wording conflicts with period' : 'daily wording agrees'),
    )
  }
  const { heating, withSolar } = resetRows.find((r) => r.resets.conflict).resets.samples
  console.log('Conditional first-tier grid input by day and total delivered later (kWh)')
  for (const [home, sample] of [
    ['Battery only', heating],
    ['With solar', withSolar],
  ]) {
    for (const [label, pair] of [
      ['Daily', sample.daily],
      ['Shared, 24 kWh left', sample.sharedFull],
      ['Shared, exhausted', sample.sharedSpent],
    ]) {
      const { first, second, totalDeliveredKWh } = pair.conditional
      console.log(
        home,
        '·',
        label,
        '·',
        first.firstChargeKWh,
        '/',
        second.firstChargeKWh,
        '· delivered',
        totalDeliveredKWh,
      )
    }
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
