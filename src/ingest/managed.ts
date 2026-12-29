import { z } from 'zod'
import { instant } from '../home/catalogue.ts'
import { buildCatalogue } from './catalogue.ts'
import { inspectCredit, observe, sameScope, type Capture, type Scope } from './credits.ts'
import { decisionScope, evidence, preserve, replay } from './history.ts'
import { load, verify, type Snapshot } from './snapshot.ts'
import { page } from './source.ts'
import { canonical, exclusive, put, read } from './store.ts'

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

function lookup(root: string, data: Snapshot, { endpoint, planId }: Scope) {
  const retailer = data.retailers[endpoint]
  if (!retailer?.lastSuccess) throw Error('No successful collection for ' + endpoint)
  const { lastSuccess, error } = retailer
  const entry = retailer.plans.find((p) => p.id === planId)
  if (!entry) {
    const status = retailer.deferred.includes(planId) ? 'deferred' : 'withdrawn'
    return { lastSuccess, error, status, capture: null }
  }
  const listing = retailer.pages
    .flatMap((ref) => page.parse(JSON.parse(read(root, ref.sha256).toString())).data.plans)
    .find((p) => p.planId === planId)
  if (!listing) throw Error('No listing for ' + planId)
  const { sha256, fetchedAt, url } = entry.detail
  const capture: Capture = { endpoint, listing, raw: read(root, sha256), sha256 }
  return { lastSuccess, error, fetchedAt, url, capture }
}

function inspect(root: string, scope: Scope, data: Snapshot, decisions: Decisions) {
  const { capture, ...collection } = lookup(root, data, scope)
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
      ...inspect(root, selection.scope, data, decisions),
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
