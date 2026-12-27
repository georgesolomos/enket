// Offline 26 December study. Only the pinned manifest identifies the original
// response bytes. A matching reduced example supplies the selection, never data.
import assert from 'node:assert/strict'
import { z } from 'zod'
import type { Selection } from '../../src/ingest/catalogue.ts'
import { page } from '../../src/ingest/source.ts'
import { hash, read } from '../../src/ingest/store.ts'
import {
  hasWindow,
  matchesGeography,
  population,
  visibility,
  type DiscoveryCapture,
} from '../discovery/population.ts'
import {
  counts,
  date,
  distributor,
  hardwarePilot,
  postcode,
  replay,
  unstudiedShapes,
  type Target,
} from './regional.ts'
import { middayCounts, middayEvidence } from './midday.ts'
import { seasonalCounts, seasonalEvidence } from './seasonal.ts'
import { resetCounts, resetEvidence } from './resets.ts'
import { volumeCounts, volumeEvidence } from './volume.ts'
import { surplusCounts, surplusEvidence } from './surplus.ts'
import { combinedCounts, combinedEvidence } from './combined.ts'
import { amberEvidence } from './amber.ts'
import { studies } from './windows.ts'

const refs = z.record(z.string(), z.object({ sha256: z.string() }))
const manifest = z.object({
  format: z.literal('private-sa-study'),
  network: z.literal(distributor),
  started: z.iso.datetime(),
  pages: refs,
  details: refs,
  failures: z.array(z.never()),
})
const geography = z.object({ distributors: z.array(z.string()) })

export function loadStudy(
  root: string,
  bytes: Buffer,
  fingerprint: string,
  selections: readonly Selection[],
) {
  assert.equal(hash(bytes), fingerprint, 'Changed SA study manifest')
  const { started, pages, details } = manifest.parse(JSON.parse(bytes.toString()))
  // Use only accepted pages. The original run retained rejected pagination attempts separately.
  const sources = Object.entries(pages).flatMap(([key, ref]) => {
    const endpoint = key.split(':')[0]!
    const { data } = page.parse(JSON.parse(read(root, ref.sha256).toString()))
    return data.plans.flatMap((listing) => {
      if (
        listing.customerType !== 'RESIDENTIAL' ||
        listing.fuelType !== 'ELECTRICITY' ||
        !geography.safeParse(listing['geography']).data?.distributors.includes(distributor)
      )
        return []
      const detail = details[endpoint + '/' + listing.planId]
      assert.ok(detail, 'Missing study detail')
      return [{ endpoint, listing, raw: read(root, detail.sha256) }]
    })
  })
  const captures = population(sources)
  assert.equal(captures.length, Object.keys(details).length, 'Unmatched study detail')
  for (const item of captures) checkStudyListing(item)
  const targets = selections.map((selection) => {
    const { endpoint, planId } = selection.scope
    const ref = details[endpoint + '/' + planId]
    assert.ok(ref, 'Missing worked revision')
    return { selection, sha256: ref.sha256 }
  })
  return { at: started, captures, targets }
}

export function checkStudyListing({ capture: { listing }, offer: { detail } }: DiscoveryCapture) {
  for (const field of ['geography', 'effectiveFrom', 'effectiveTo', 'type'])
    assert.deepEqual(detail[field], listing[field], 'Study mismatch ' + field)
}

export function outsideStudy({ offer }: DiscoveryCapture, now: number) {
  if (!matchesGeography(offer, postcode, distributor)) return 'geography'
  const { effectiveFrom: start, effectiveTo: end } = offer.constraints
  if (!start || end === 'invalid' || (end && Date.parse(end) <= Date.parse(start)))
    return 'unknown-dates'
  if (Date.parse(start) > now) return 'future'
  if (end && Date.parse(end) <= now) return 'expired'
  return null
}

export function studyCoverage(
  at: string,
  captures: readonly DiscoveryCapture[],
  targets: readonly Target[],
) {
  const now = Date.parse(z.iso.datetime({ offset: true }).parse(at))
  const omitted = []
  const inDate: DiscoveryCapture[] = []
  for (const item of captures) {
    const reason = outsideStudy(item, now)
    if (!reason) inDate.push(item)
    else {
      const {
        capture: {
          endpoint,
          sha256,
          listing: { planId, lastUpdated },
        },
        offer: { constraints, interpretation },
      } = item
      omitted.push({
        endpoint,
        planId,
        lastUpdated,
        sha256,
        effectiveFrom: constraints.effectiveFrom,
        effectiveTo: constraints.effectiveTo,
        reason,
        window: hasWindow(interpretation),
      })
    }
  }
  const { assumptions, results: rows, screens } = replay(at, inDate, studies, targets)
  const results = rows.map((row, i) => {
    const { offer } = inDate[i]!
    const model = offer.detail.electricityContract['pricingModel']
    const usage =
      model === 'TIME_OF_USE' || model === 'TIME_OF_USE_CONT_LOAD'
        ? 'time-of-use'
        : model === 'SINGLE_RATE' || model === 'SINGLE_RATE_CONT_LOAD'
          ? 'single-rate'
          : null
    const screen = screens[i]!
    const skip = row.household || row.study
    const excluded = row.screen === 'excluded'
    const resets = skip ? null : resetEvidence(inDate[i]!, at, excluded)
    const volume = skip ? null : volumeEvidence(inDate[i]!, at, excluded)
    return {
      ...row,
      midday: skip ? null : middayEvidence(offer, at, excluded),
      seasonal: skip ? null : seasonalEvidence(offer, at, excluded),
      resets,
      volume,
      surplus: skip ? null : surplusEvidence(inDate[i]!),
      combined: skip ? null : combinedEvidence(inDate[i]!, at, { excluded, resets, volume }),
      amber: skip ? null : amberEvidence(inDate[i]!, at),
      usage,
      pilotVetoes: screen.vetoes,
      pilotExclusions: screen.plan.reasons.filter((r) => r.status === 'ineligible'),
    }
  })
  const featured = results.filter(hasWindow)
  const unmatched = featured.filter((r) => !r.household)
  // Combined records already have an import outcome (including a hold).
  // Count by revision, even when two studies contribute to one answer.
  const imports = unmatched.filter((r) => r.freeImport.length)
  const exports = unmatched.filter((r) => r.timedExport.length)
  const both = imports.filter((r) => r.timedExport.length)
  const physical = imports.filter(
    (r) =>
      r.midday?.samples ||
      r.seasonal?.samples?.every((s) => s.comparison) ||
      r.resets?.samples ||
      r.volume?.samples ||
      r.amber?.samples,
  )
  const conditional = physical.filter(
    (r) =>
      r.midday?.samples?.heating.conditional ||
      r.seasonal?.samples?.every((s) => s.comparison?.heating.conditional) ||
      r.resets?.samples?.heating.conditional ||
      r.volume?.samples?.solar10.conditional ||
      r.amber?.samples?.batteryOnly.conditional,
  )
  return {
    at,
    date,
    postcode,
    distributor,
    scope: visibility(captures.map(({ offer }) => offer.interpretation)),
    inDate: counts(results),
    withWindows: counts(featured),
    withoutHousehold: { ...visibility(unmatched), unstudied: unstudiedShapes(unmatched) },
    unmatchedEvidence: {
      importOnly: imports.length - both.length,
      exportOnly: exports.length - both.length,
      both: both.length,
      withoutStudy: unmatched.filter(
        (r) =>
          !r.midday &&
          !r.seasonal &&
          !r.resets &&
          !r.volume &&
          !r.amber &&
          !r.surplus &&
          !r.combined,
      ).length,
      physicalImports: physical.length,
      conditionalImports: conditional.length,
      exportComparisons: exports.filter(
        (r) => (r.surplus?.january && r.surplus.june) || r.combined?.exportOnly,
      ).length,
    },
    midday: middayCounts(unmatched),
    seasonal: seasonalCounts(unmatched),
    resets: resetCounts(unmatched),
    volume: volumeCounts(unmatched),
    surplus: surplusCounts(unmatched),
    combined: combinedCounts(unmatched),
    hardwarePilot,
    householdAssumptions: assumptions,
    omitted,
    results,
  }
}
