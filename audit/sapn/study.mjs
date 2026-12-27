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
      },
      null,
      2,
    ),
  )
  console.log(
    'P7 screen · 8 kW solar and 13.5 kWh usable · 78 windows need confirmation, 12 excluded',
  )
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
