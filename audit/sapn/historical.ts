// Offline reconciliation only. Preserve the two populations and the original
// screens. A match links evidence, never a household rule or a tariff approval.
import assert from 'node:assert/strict'
import { hasWindow, type DiscoveryCapture } from '../discovery/population.ts'
import { regionalCoverage } from './regional.ts'
import { checkStudyListing, outsideStudy, type studyCoverage } from './study.ts'

export function matchHistorical(
  captures: readonly DiscoveryCapture[],
  study: ReturnType<typeof studyCoverage>,
) {
  const discovery = regionalCoverage(captures)
  const { postcode, distributor, at, region, withWindows } = discovery
  assert.equal(study.postcode, postcode)
  assert.equal(study.distributor, distributor)
  const outstanding = discovery.results.filter((r) => hasWindow(r) && !r.household)
  const matches = outstanding.map((row) => {
    const { endpoint, planId, lastUpdated, sha256, effectiveFrom, effectiveTo } = row
    const id = endpoint + '/' + planId
    const original = captures.find(
      ({ capture }) => capture.endpoint === endpoint && capture.listing.planId === planId,
    )!
    // Discovery counts geography alone. Apply the study's additional checks
    // only to the join, without changing the 13/71 baseline.
    checkStudyListing(original)
    assert.equal(outsideStudy(original, Date.parse(at)), null, 'Outside discovery dates ' + id)
    const candidates = study.results.filter((r) => r.endpoint === endpoint && r.planId === planId)
    assert.equal(candidates.length, 1, 'Expected one in-date study record for ' + id)
    const later = candidates[0]!
    assert.equal(later.lastUpdated, lastUpdated, 'Changed revision ' + id)
    assert.equal(later.sha256, sha256, 'Changed response ' + id)
    assert.equal(later.effectiveFrom, effectiveFrom, 'Changed start ' + id)
    assert.equal(later.effectiveTo, effectiveTo, 'Changed end ' + id)
    assert.ok(hasWindow(later) && !later.household, 'Changed study cohort ' + id)
    return {
      endpoint,
      planId,
      lastUpdated,
      sha256,
      effectiveFrom,
      effectiveTo,
      meterTypes: original.offer.constraints.meterTypes,
      controlledLoadBlocks: row.controlledLoadBlocks,
      clock: row.clock,
      freeImport: row.freeImport,
      timedExport: row.timedExport,
      discoveryScreen: { status: row.screen, pendingChecks: row.pendingChecks },
      studyScreen: { status: later.screen, pendingChecks: later.pendingChecks },
      midday: later.midday,
      surplus: later.surplus,
    }
  })
  return {
    postcode,
    distributor,
    discovery: { at, region, withWindows },
    study: { at: study.at, inDate: study.inDate, withWindows: study.withWindows },
    matches,
  }
}
