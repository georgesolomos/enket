// Offline P2 coverage before any scenario permissions or billing assumptions.
// Count each capture once per measure. A visible window can still be blocked.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { catalogue, root } from './discovery/catalogue.mjs'
import { page, parseDetail } from '../src/ingest/source.ts'
import { normalise } from '../src/offer.ts'
import { assessEligibility } from '../src/eligibility.ts'
import home from '../examples/home.json' with { type: 'json' }
import { policies, scenarios } from '../examples/dispatch.ts'
import { compareScenario } from '../src/comparison/compare.ts'
import { exportReport, importReport, limits } from '../src/report/files.ts'

const at = '2026-12-24T06:00:00Z'
const type4 = { ...home, site: { ...home.site, meterType: 'Type 4', smartMeter: true } }
const listings = new Map(
  catalogue().offers.map((p) => [p.endpoint + '-' + encodeURIComponent(p.planId) + '.json', p]),
)
const files = readdirSync(root).filter((f) => f.includes('%40') && f.endsWith('.json'))
assert.equal(files.length, 981, 'Requires the P1c discovery archive including pilots')
const offers = files.map((file) => {
  const listing = page.shape.data.shape.plans.element.parse(listings.get(file))
  return normalise(parseDetail(readFileSync(root + '/' + file), listing))
})

const free = (o) => o.interpretation.freeImport.length > 0
const timed = (o) => o.interpretation.timedExport.length > 0
const heldBeyondEntitlement = (o, side) =>
  o.blockers.some((b) => b.affects === side && b.code !== 'feed-in-entitlement')
function measure(rows) {
  const count = (predicate) => rows.filter(predicate).length
  return {
    captures: rows.length,
    free: count(free),
    timed: count(timed),
    both: count((o) => free(o) && timed(o)),
    either: count((o) => free(o) || timed(o)),
    freeWithoutImportHold: count((o) => free(o) && !heldBeyondEntitlement(o, 'imports')),
    timedWithoutOtherExportHold: count((o) => timed(o) && !heldBeyondEntitlement(o, 'exports')),
    feeHold: count((o) => o.blockers.some((b) => b.path === '/electricityContract/fees')),
    noHoldOutsideExports: count((o) => !o.blockers.some((b) => b.affects !== 'exports')),
    startsAfterScenario: Object.fromEntries(
      scenarios.map((s) => [
        s.id,
        count((o) => Date.parse(o.constraints.effectiveFrom) > Date.parse(s.start)),
      ]),
    ),
  }
}

const region = offers.filter(
  ({ constraints: c }) =>
    c.includedPostcodes?.includes(home.site.postcode) &&
    c.excludedPostcodes &&
    !c.excludedPostcodes.includes(home.site.postcode) &&
    c.distributors?.includes(home.site.distributor),
)
const eligible = offers.filter((o) => assessEligibility(o, type4, at).plan.status === 'eligible')
// Replay the same captures through the P6a evidence-only path. No action
// permissions or valid bill should appear as a result of projection.
const { rows } = compareScenario(
  { at, profile: type4, scenario: scenarios[1], policy: policies[1] },
  offers.map((offer) => ({ offer })),
)
assert.equal(rows.length, offers.length)
for (const [i, row] of rows.entries()) {
  const o = offers[i]
  assert.equal(row.evidence.planId, o.detail.planId)
  assert.equal(row.evidence.freeImport.length, o.interpretation.freeImport.length)
  for (const [j, feature] of row.evidence.freeImport.entries()) {
    const original = o.interpretation.freeImport[j]
    assert.deepEqual(feature.windows, original.windows)
    assert.equal(feature.unitPrice, original.unitPrice)
    assert.equal(feature.period, original.period ?? null)
    assert.equal(feature.volume, original.volume ?? null)
  }
  assert.deepEqual(row.evidence.timedExport, o.interpretation.timedExport)
  assert.equal(row.evidence.holds.length, o.blockers.length)
  assert.equal(row.day, null)
  assert.ok(!('bill' in row.result))
}
// Exercise the private format in bounded selections. These older discovery
// captures lack the P1b manifest, so do not invent snapshot or review IDs.
const input = { at, profile: type4, cases: [{ scenario: scenarios[1] }], policies: [policies[1]] }
for (let i = 0; i < offers.length; i += limits.offers) {
  const batch = offers.slice(i, i + limits.offers).map((offer) => ({ offer }))
  const { comparison } = importReport(exportReport(input, batch, at))
  assert.equal(comparison.offers.length, batch.length)
  for (const [j, offer] of comparison.offers.entries()) {
    const original = rows[i + j]
    assert.deepEqual(offer.evidence, original.evidence)
    assert.deepEqual(offer.screen, original.screen)
    assert.deepEqual(offer.policies[0].runs[0].result, original.result)
  }
}
console.log(
  JSON.stringify(
    {
      at,
      all: measure(offers),
      matchingGeography: measure(region),
      passingType4Checks: measure(eligible),
      comparison: {
        rows: rows.length,
        withWindows: rows.filter(({ evidence: e }) => e.freeImport.length || e.timedExport.length)
          .length,
        excluded: rows.filter((r) => r.screen.status === 'excluded').length,
        pending: rows.filter((r) => r.screen.status === 'needs-confirmation').length,
      },
    },
    null,
    2,
  ),
)
