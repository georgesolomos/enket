// Offline regression against the December discovery archive only.
import assert from 'node:assert/strict'
import { discoveryCaptures } from '../discovery/captures.mjs'
import { hasWindow } from '../discovery/population.ts'
import { regionalCoverage } from './regional.ts'

const report = regionalCoverage(discoveryCaptures())
const { discovery, region, withWindows, unstudied, results } = report
assert.deepEqual(discovery, { captures: 981, free: 131, timed: 105, both: 22, either: 214 })
assert.deepEqual(region, {
  captures: 71,
  free: 12,
  timed: 3,
  both: 2,
  either: 13,
  studies: 3,
  hardware: 3,
  conditionalBlocks: 2,
  householdExamples: 5,
  datedExamples: 9,
  indicativeSummer: 4,
  indicativeWinter: 4,
  indicativeAnnual: 2,
  confirmedPermissions: 0,
  pricedBills: 0,
})
assert.deepEqual(withWindows, {
  ...region,
  captures: 13,
  householdExamples: 4,
  indicativeSummer: 3,
  indicativeWinter: 3,
})
assert.deepEqual(unstudied, { 'daily-24kWh': 7, 'weekend-15kWh': 2, 'timed-export-only': 1 })
for (const row of results) {
  if (hasWindow(row)) assert.equal(row.screen, 'needs-confirmation', row.planId)
  assert.equal(row.trace.code, 'missing-terms', row.planId)
  for (const w of row.windows) assert.equal(w.action.permission, null, row.planId)
  if (row.dated) {
    assert.equal(row.dated.eligibility, 'needs-confirmation')
    assert.equal(row.dated.gridPermission, 'unknown')
    assert.equal(row.dated.storedExportPermission, 'unknown')
    if (row.dated.exampleKind === 'surplus') {
      assert.equal(row.planId, 'COV1117615MRE3@EME')
      assert.equal(row.dated.directExportPermission, 'unknown')
      const { january, june } = row.dated.datedExamples
      assert.equal(january.shiftGainAUD, '0.01805')
      assert.equal(june.shiftGainAUD, '-0.00195')
      continue
    }
    const { monday, saturday } = row.dated.datedExamples
    if (row.dated.facts.family === 'radian') assert.equal(monday.reason, 'no-window')
    else {
      assert.equal(monday.firstChargeKWh, '9.396398891967')
      for (const example of [monday, saturday]) {
        assert.equal(example.from, row.endpoint === 'covau' ? '11:30' : '12:00')
        assert.equal(example.until, row.endpoint === 'covau' ? '14:30' : '15:00')
        assert.equal(example.assumedDailyKWh, 24)
      }
    }
    assert.equal(saturday.firstChargeKWh, '9.396398891967')
  }
  if (row.household) {
    assert.equal(row.household.gridPermission, 'unknown')
    assert.equal(row.household.storedExportPermission, 'unknown')
  }
}

function datedOutcome({ exampleKind, datedExamples }) {
  if (exampleKind === 'surplus') {
    const { january, june } = datedExamples
    return `1 spare solar kWh · waiting from 16:00 to 20:30 Adelaide changes credit by ${january.shiftGainAUD} AUD in January and ${june.shiftGainAUD} AUD in June if eligible · net held`
  }
  const { monday, saturday } = datedExamples
  const days = monday.reason === 'no-window' ? 'Monday no window · Saturday' : 'Monday and Saturday'
  return `${days} ${saturday.from}–${saturday.until} Adelaide · ${saturday.firstChargeKWh} kWh indicative grid input · net held`
}

function amount(a) {
  return a.status === 'indicative' ? Number(a.value).toFixed(2) : a.reasons.join(', ')
}

// Show the source's literal end minutes, units and prices. Keep the
// converted Adelaide timers in the separate household examples.
function bands(row) {
  const buying = row.freeImport.length > 0
  const prices = buying ? row.importBands : row.exportBands
  return prices
    .map((b) => {
      const rates = b.rates
        .map((r) => (r.volume === null ? '' : r.volume + ' kWh at ') + r.unitPrice)
        .join(' / ')
      const times = b.windows.map((w) => w.startTime + '–' + w.endTime).join(', ')
      return times + ' ' + row.clock + ' · ' + rates + ' AUD/kWh'
    })
    .join(' · ')
}

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(report, null, 2))
} else {
  console.log('Historical Adelaide 5000 · SA Power Networks · discovery captures only')
  console.log(JSON.stringify({ discovery, region, withWindows, unstudied }, null, 2))
  console.log('P7 independent bounds · 8 kW solar and 13.5 kWh usable')
  console.log('P9 Balanced · 10 kW solar and 32 kWh usable · indicative AUD per day / year')
  console.log('All thirteen need confirmation. Source hours below retain the listed final minute.')
  for (const r of results.filter(hasWindow)) {
    const h = r.household
    const circuit = r.controlledLoadBlocks ? ' · controlled load listed' : ''
    const measures = r.windows.map((w) => {
      const limit = w.hardware ? w.hardware.wh + ' Wh' : w.reason
      return [w.clock, w.kind, limit, w.status].join(' ')
    })
    const outcome = h
      ? [
          h.family,
          'summer ' + amount(h.summer.netAUD),
          'winter ' + amount(h.winter.netAUD),
          'annual ' + amount(h.annualAUD),
        ].join(' · ')
      : r.dated
        ? datedOutcome(r.dated)
        : 'Evidence only · no household rule for this revision'
    console.log(r.endpoint, r.planId + circuit)
    if (r.unstudied) {
      console.log(' ', r.unstudied, '· no pinned study ·', bands(r))
    } else console.log(' ', measures.join(' / '))
    console.log(' ', outcome)
  }
}
