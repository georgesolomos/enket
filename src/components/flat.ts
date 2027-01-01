import { sourceAge } from '../freshness.ts'
// Private Node adapter. Only the local archive can supply human approvals.
// Neither entry point produces executable terms, a tariff or a total.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import { meterTrace, settle } from '../billing/bill.ts'
import { minuteMs } from '../billing/clock.ts'
import { displayAUD } from '../billing/money.ts'
import { billingRange, compileSchedule } from '../billing/schedule.ts'
import { assessEligibility } from '../eligibility.ts'
import { detail, parseDetail, type Listing } from '../ingest/source.ts'
import { load, verify } from '../ingest/snapshot.ts'
import { read } from '../ingest/store.ts'
import { missingUnit } from '../interpret/bands.ts'
import { normalise, type Blocker, type NormalisedOffer } from '../offer.ts'
import { profile } from '../profile.ts'
import {
  archiveContext,
  type Archive,
  register,
  review,
  service,
  singlePath,
  type Mode,
  type ReadEvidence,
  type SourceKey,
} from './decisions.ts'

const instant = z.iso.datetime()
const request = z.strictObject({
  profile,
  start: instant,
  end: instant,
  trace: meterTrace,
  conditions: z.unknown().optional(),
})
const single = z.strictObject({
  period: z.literal('P1D'),
  displayName: z.string().optional(),
  rates: z.tuple([z.strictObject({ unitPrice: z.string() })]),
})
type ResultDecision = Exclude<ReturnType<typeof review>, string>
function held(reason: string) {
  return {
    status: 'held' as const,
    reason,
    amountAUD: null,
    decision: null,
    resolved: [] as Blocker[],
  }
}
function checked(decision: ResultDecision, amountAUD: string, resolved: Blocker[] = []) {
  return { status: 'checked' as const, reason: null, amountAUD, decision, resolved }
}

function sameHold(a: Blocker, b: Blocker) {
  return a.affects === b.affects && a.path === b.path && a.code === b.code && a.reason === b.reason
}

// Rebuild the offer on a copy to prove that supplying the missing unit removes exactly one
// hold and leaves the original evidence intact.
function withImportUnit(offer: NormalisedOffer) {
  const block = single.safeParse(offer.detail.electricityContract.tariffPeriod[0]!['singleRate'])
  const hold = offer.blockers.find(
    (b) => b.affects === 'imports' && b.path === singlePath && !b.code && b.reason === missingUnit,
  )
  if (!block.success || !hold) return null

  const copy = structuredClone(offer.detail)
  copy.electricityContract.tariffPeriod[0]!['singleRate'] = {
    ...block.data,
    rates: [{ ...block.data.rates[0], measureUnit: 'KWH' }],
  }
  const adjusted = normalise(copy)
  const rest = offer.blockers.filter((b) => b !== hold)
  if (
    adjusted.blockers.length !== rest.length ||
    !adjusted.blockers.every((b, i) => sameHold(b, rest[i]!))
  )
    return null
  return { adjusted, hold }
}

function traceHold(
  data: NormalisedOffer['detail'],
  trace: z.infer<typeof request>['trace'],
  start: string,
  end: string,
) {
  const c = data.electricityContract
  const period = c.tariffPeriod[0]!
  if (
    c['timeZone'] !== 'LOCAL' ||
    c['pricingModel'] !== 'SINGLE_RATE' ||
    c.tariffPeriod.length !== 1 ||
    period.rateBlockUType !== 'singleRate' ||
    period['timeZone'] !== undefined ||
    !Array.isArray(c['paymentOption']) ||
    !c['paymentOption'].includes('DIRECT_DEBIT')
  )
    return 'unsupported-contract'
  if (trace.exportWh.some((wh) => wh !== 0)) return 'exports'
  const duration = (Date.parse(end) - Date.parse(start)) / minuteMs
  if (
    duration <= 0 ||
    duration > 367 * 1440 ||
    trace.importWh.length !== trace.exportWh.length ||
    trace.importWh.length * trace.intervalMinutes !== duration
  )
    return 'incomplete-trace'

  return null
}

function reviewedAmount(
  decision: ResultDecision | string,
  amountAUD: string | null,
  reason: string,
  resolved: Blocker[] = [],
) {
  if (typeof decision === 'string') return held(decision)
  if (amountAUD === null) return held(reason)
  return checked(decision, amountAUD, resolved)
}

function settleReviewed(
  schedule: ReturnType<typeof compileSchedule>,
  trace: z.infer<typeof request>['trace'],
  {
    daily,
    usage,
    change,
    originalHolds,
  }: {
    daily: ReturnType<typeof review>
    usage: ReturnType<typeof review>
    change: ReturnType<typeof withImportUnit>
    originalHolds: Blocker[]
  },
) {
  let importHold = change ? null : 'unsupported-unit-default'
  if (typeof usage === 'string') importHold = usage
  // Require independent approval even if the unrestricted synthetic
  // compiler would already be able to compute a component.
  if (typeof daily === 'string')
    schedule.blockers.push({ affects: 'supply', path: '/review', reason: daily })
  if (importHold)
    schedule.blockers.push({ affects: 'imports', path: '/review', reason: importHold })
  const result = settle(schedule, trace)
  const supply = reviewedAmount(daily, result.bill.supplyAUD, 'supply-blocked')
  const imports = reviewedAmount(
    usage,
    result.bill.importAUD,
    importHold ?? 'imports-blocked',
    change ? [change.hold] : [],
  )
  const remainingHolds = originalHolds.filter((b) => !imports.resolved.includes(b))
  for (const b of result.bill.blockers)
    if (b.path !== '/review' && !remainingHolds.some((h) => sameHold(b, h))) remainingHolds.push(b)
  return { result, supply, imports, remainingHolds }
}

/**
 * Require independent approval of each flat component. Keep the full
 * bill held even when both components support an indicative subtotal.
 */
function evaluate(
  mode: Mode,
  source: SourceKey,
  raw: Buffer,
  listing: Listing,
  at: string,
  input: unknown,
  records: unknown,
  readEvidence: ReadEvidence,
  sourceHold: string | null,
) {
  const { profile: home, start, end, trace, conditions } = request.parse(input)
  const data = parseDetail(raw, listing)
  const offer = normalise(data)
  const originalHolds = offer.blockers
  const answers = service.safeParse(conditions)
  const serviceChecks = answers.success
    ? []
    : answers.error.issues.map((issue) => issue.path[0] ?? 'conditions')
  const context = { mode, source, at, start, end, originalHolds, serviceChecks }
  const none = { subtotalExGST: null, subtotalWithAssumedGST: null, totalAUD: null }
  const stop = (reason: string) => ({
    ...context,
    ...none,
    supply: held(reason),
    imports: held(reason),
    remainingHolds: originalHolds,
  })
  if (sourceHold) return stop(sourceHold)

  const registered = register.safeParse(records)
  if (!registered.success) return stop('missing-or-invalid-register')
  if (!answers.success) return stop('unconfirmed-services')
  if (assessEligibility(offer, home, at).plan.status !== 'eligible') return stop('eligibility')
  if (!billingRange.safeParse({ start, end, timeZone: home.site.timeZone }).success)
    return stop('incomplete-trace')
  const hold = traceHold(data, trace, start, end)
  if (hold) return stop(hold)

  const reviewContext = { ...context, site: home.site, read: readEvidence }
  // Each approval covers one component. The decision on the missing
  // import unit cannot change which daily supply amount is supported.
  const daily = review('supply', registered.data.supply, reviewContext)
  const usage = review('imports', registered.data.imports, reviewContext)
  const change = typeof usage === 'string' ? null : withImportUnit(offer)

  const schedule = compileSchedule(
    change?.adjusted ?? offer,
    { start, end, timeZone: home.site.timeZone },
    {
      brand: data.brand,
      planId: data.planId,
      lastUpdated: data.lastUpdated,
      windowEnd: null,
      exportOption: 'disabled',
    },
  )
  if (!schedule.segments.length || schedule.blockers.some((b) => b.code === 'partial-contract-day'))
    return stop('incomplete-revision-day')
  const { result, supply, imports, remainingHolds } = settleReviewed(schedule, trace, {
    daily,
    usage,
    change,
    originalHolds,
  })
  const output = { ...context, supply, imports, remainingHolds, ...none }
  if (result.supply === null || result.imports === null) return output
  const subtotal = result.supply + result.imports
  return {
    ...output,
    subtotalExGST: displayAUD(subtotal, result.denominator, 12),
    subtotalWithAssumedGST: displayAUD(subtotal * 11n, result.denominator * 10n, 2),
  }
}

/**
 * Check supply and imports against a dated archive with test approvals. Other charges
 * remain unresolved even when both components support a subtotal.
 */
export function rehearseFlat(
  source: Archive,
  at: string,
  input: unknown,
  records: unknown,
  readEvidence: ReadEvidence,
) {
  const { listing, raw } = source
  const context = archiveContext(source, at)
  let hold = context.stale ? 'stale-archive' : null
  if (!context.validInstant) hold = 'invalid-instant'
  return evaluate('test', context.source, raw, listing, at, input, records, readEvidence, hold)
}

/**
 * Verify the current private snapshot before applying human approvals. Read time and
 * evidence from the local environment so a household request cannot supply its own
 * approval. A failed refresh or invalid observation withholds both amounts.
 */
export async function checkCachedFlat(
  root: string,
  endpoint: string,
  planId: string,
  input: unknown,
) {
  const snapshot = load(root)
  const retailer = snapshot?.data.retailers[endpoint]
  const entry = retailer?.plans.find((p) => p.id === planId)
  if (!snapshot || !retailer || !entry) throw Error('No current capture')
  await verify(root, snapshot.id)
  if (load(root)?.id !== snapshot.id) throw Error('Snapshot changed during verification')
  const { sha256, fetchedAt } = entry.detail
  const raw = read(root, sha256)
  const listing = detail.parse(JSON.parse(raw.toString()).data)
  const path = join(root, 'components', sha256 + '.json')
  let records: unknown = null
  if (existsSync(path)) {
    const bytes = readFileSync(path)
    try {
      records = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
    } catch {
      /* An unreadable decision grants no authority. */
    }
  }
  const now = Date.now()
  const stale =
    retailer.error !== null ||
    [fetchedAt, retailer.lastSuccess].some((t) => sourceAge(t, now).stale)
  return evaluate(
    'human',
    { endpoint, planId, lastUpdated: listing.lastUpdated, sha256 },
    raw,
    listing,
    new Date(now).toISOString(),
    input,
    records,
    (digest) => read(root, digest),
    stale ? 'stale-capture' : null,
  )
}
