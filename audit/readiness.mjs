// Offline P2 coverage before any scenario permissions or billing assumptions.
// Count each capture once per measure. A visible window can still be blocked.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { catalogue, root } from './discovery/catalogue.mjs'
import { page, parseDetail } from '../src/ingest/source.ts'
import { normalise } from '../src/offer.ts'
import { assessEligibility } from '../src/eligibility.ts'
import home from '../examples/home.json' with { type: 'json' }
import { scenarios } from '../examples/dispatch.ts'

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
console.log(
  JSON.stringify(
    {
      at,
      all: measure(offers),
      matchingGeography: measure(region),
      passingType4Checks: measure(eligible),
    },
    null,
    2,
  ),
)
