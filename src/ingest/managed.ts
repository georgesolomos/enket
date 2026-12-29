import { regionalOutcome, regionalPin } from './regional.ts'
import { z } from 'zod'
import { observedRetailer, type Catalogue } from '../home/terms.ts'
import type { CreditReview, Observations } from '../home/validity.ts'
import { instant } from '../home/catalogue.ts'
import { buildCatalogue } from './catalogue.ts'
import { inspectCredit, observe, sameScope, type Capture, type Scope } from './credits.ts'
import { decisionScope, evidence, preserve, replay } from './history.ts'
import { load, retailerStatus, verify, type Snapshot } from './snapshot.ts'
import { page } from './source.ts'
import { canonical, exclusive, hash, put, read } from './store.ts'

const selection = z.strictObject({
  scope: decisionScope.extend({
    endpoint: z.literal('ovo-energy'),
    distributor: z.literal('SA Power Networks'),
    postcode: z.literal('5000'),
  }),
  family: z.literal('free4'),
  controlledLoad: z.boolean(),
  fairUseExampleKWh: z.literal(24).nullable(),
})
type Decisions = ReturnType<typeof replay>

function lookup(root: string, data: Snapshot, { endpoint, planId }: Scope, at: string) {
  const retailer = data.retailers[endpoint]
  if (!retailer?.lastSuccess) throw Error('No successful collection for ' + endpoint)
  const { lastSuccess, error } = retailer
  const freshness = retailerStatus(retailer, Date.parse(at))
  const entry = retailer.plans.find((p) => p.id === planId)
  const listing = retailer.pages
    .flatMap((ref) => page.parse(JSON.parse(read(root, ref.sha256).toString())).data.plans)
    .find((p) => p.planId === planId)
  if (!entry) {
    let status = 'withdrawn'
    if (listing) status = 'outside-residential'
    if (retailer.deferred.includes(planId)) status = 'deferred'
    return { freshness, lastSuccess, error, status, capture: null }
  }
  if (!listing) throw Error('No listing for ' + planId)
  const { sha256, fetchedAt, url } = entry.detail
  const capture: Capture = { endpoint, listing, raw: read(root, sha256), sha256 }
  return { freshness, lastSuccess, error, fetchedAt, url, capture }
}

function inspect(root: string, scope: Scope, data: Snapshot, decisions: Decisions, at: string) {
  const { capture, ...collection } = lookup(root, data, scope, at)
  const event = decisions.active.find((a) => a.field === 'retailer' && sameScope(a.scope, scope))
  const approval = event ? { ...event, original: evidence(root, event).credits } : null
  const info = { scope, ...collection, approval }
  if (!capture) return { capture: null, report: info }
  const source = observe(capture, scope)
  const current = preserve(root, capture, scope)
  const fields = { ...info, current, listed: source.credits }
  if (!sameScope(scope, source.scope))
    return { capture: null, report: { ...fields, status: 'new-revision' } }
  const { status, retailer } = inspectCredit(source, decisions.credits)
  return { capture, report: { ...fields, status, effective: retailer } }
}

// A later journal event already known at replay must shorten the offline grant.
// Unknown future actions can only reach a household through another release.
function releaseEvidence(
  pilot: Catalogue,
  rows: ReturnType<typeof inspect>[],
  decisions: Decisions,
) {
  const observations: Observations = {}
  const creditReviews: CreditReview[] = []
  const sources: string[] = []
  const selected = new Map<string, (typeof rows)[number]>()
  for (const row of rows) {
    if (!row.capture) continue
    const key = hash(canonical([row.report.scope, row.capture.sha256]))
    if (selected.has(key)) throw Error('Duplicate detail capture')
    selected.set(key, row)
  }
  for (const version of pilot.versions) {
    const match = selected.get(version.key)
    if (!match) throw Error('Missing scoped detail capture')
    const { capture, report } = match
    if (!capture || !('fetchedAt' in report) || !report.fetchedAt)
      throw Error('Missing detail capture')
    const { key } = version
    observations[key] = { observedAt: report.fetchedAt, failed: report.error !== null }
    sources.push(capture.sha256)
    const grant = report.approval
    if (!grant) continue
    const end = decisions.events.find(
      (e) =>
        (e.action === 'revoke' && e.decision === grant.id) ||
        (e.action === 'approve' && e.supersedes === grant.id),
    )
    const fallback = observedRetailer.parse(
      inspectCredit(observe(capture, report.scope), []).retailer,
    )
    creditReviews.push({ key, from: grant.at, until: end?.at ?? grant.expires, fallback })
  }
  return { observations, creditReviews, sources }
}

/**
 * Build a private Free 4 comparison from a verified snapshot and one journal head.
 * Keep last success separate from decision time. An empty selection after withdrawal
 * yields no catalogue. Return an immutable receipt for later inspection.
 */
export function managedBuild(root: string, input: unknown, at: string) {
  const selections = z.array(selection).min(1).parse(input)
  return exclusive(root, async () => {
    const { snapshot } = await verify(root)
    const { data } = load(root, snapshot)!
    if (Date.parse(instant.parse(at)) < Date.parse(data.createdAt))
      throw Error('Build before snapshot')
    const decisions = replay(root, at)
    const rows = selections.map((selection) => ({
      selection,
      ...inspect(root, selection.scope, data, decisions, at),
    }))
    const inputs = rows.flatMap(({ selection, capture }) =>
      capture ? [{ selection, capture }] : [],
    )
    const reports = rows.map((row) => row.report)
    const observedAt = reports[0]!.lastSuccess
    const catalogue = inputs.length ? buildCatalogue(observedAt, inputs, decisions.credits) : null
    const result = {
      format: 'enket.managed.1',
      at,
      snapshot,
      revision: decisions.revision,
      selections,
      reports,
      catalogue,
      releaseEvidence: catalogue ? releaseEvidence(catalogue, rows, decisions) : null,
    }
    return { receipt: put(root, Buffer.from(canonical(result))), ...result }
  })
}

/** Recover the exact private report, source pins and catalogue even after withdrawal. */
export function receipt(root: string, id: string) {
  const result = JSON.parse(read(root, id).toString())
  if (result.format !== 'enket.managed.1') throw Error('Wrong receipt')
  return result
}

/** Inspect one exact regional target and one local example date against the current
 * collection. No active finding means no managed entitlement. Keep the receipt private.
 */
export function managedRegion(root: string, input: unknown, at: string) {
  const { scope, date } = z.strictObject({ scope: decisionScope, date: z.iso.date() }).parse(input)
  return exclusive(root, async () => {
    const { snapshot } = await verify(root)
    const { data } = load(root, snapshot)!
    if (Date.parse(instant.parse(at)) < Date.parse(data.createdAt))
      throw Error('Build before snapshot')
    const { active, revision } = replay(root, at)
    const { capture, ...collection } = lookup(root, data, scope, at)
    const approval = active.find((a) => a.field !== 'retailer' && sameScope(a.scope, scope))
    const info = {
      format: 'enket.managed.1',
      snapshot,
      revision,
      at,
      date,
      scope,
      ...collection,
      approval,
    }
    const save = (report: unknown) => ({
      receipt: put(root, Buffer.from(canonical(report))),
      report,
    })
    if (!capture) return save(info)
    const current = preserve(root, capture, scope)
    const source = observe(capture, scope)
    const row = { ...info, current, listed: source.detail.electricityContract }
    if (!sameScope(source.scope, scope)) return save({ ...row, status: 'new-revision' })
    if (!approval || approval.field === 'retailer') return save({ ...row, status: 'unreviewed' })
    const original = evidence(root, approval)
    return save({
      ...row,
      original: original.detail.electricityContract,
      ...regionalOutcome(original, source, regionalPin(scope, approval.sha256, approval), date),
    })
  })
}
