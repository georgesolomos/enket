// Private Node adapter. Only the local archive can supply human approvals.
// Neither entry point produces executable terms, a tariff or a total.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import { meterTrace, settle } from '../billing/bill.ts'
import { minuteMs } from '../billing/clock.ts'
import { displayAUD } from '../billing/money.ts'
import { compileSchedule } from '../billing/schedule.ts'
import { assessEligibility } from '../eligibility.ts'
import { detail, parseDetail, type Listing } from '../ingest/source.ts'
import { load, verify } from '../ingest/snapshot.ts'
import { hash, read } from '../ingest/store.ts'
import { missingUnit } from '../interpret/bands.ts'
import { normalise, type Blocker, type NormalisedOffer } from '../offer.ts'
import { profile } from '../profile.ts'
import {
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
const ageLimit = 7 * 86400000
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

// Apply the sole permitted delta on a copy. Re-normalisation must
// remove precisely the missing unit hold and preserve every other hold.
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
    return stop('unsupported-contract')
  if (trace.exportWh.some((wh) => wh !== 0)) return stop('exports')
  const duration = (Date.parse(end) - Date.parse(start)) / minuteMs
  if (
    duration <= 0 ||
    duration > 367 * 1440 ||
    trace.importWh.length !== trace.exportWh.length ||
    trace.importWh.length * trace.intervalMinutes !== duration
  )
    return stop('incomplete-trace')

  const reviewContext = { ...context, site: home.site, read: readEvidence }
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
  const importHold = typeof usage === 'string' ? usage : !change ? 'unsupported-unit-default' : null
  // Require independent approval even if the unrestricted synthetic
  // compiler would already be able to compute a component.
  if (typeof daily === 'string')
    schedule.blockers.push({ affects: 'supply', path: '/review', reason: daily })
  if (importHold)
    schedule.blockers.push({ affects: 'imports', path: '/review', reason: importHold })
  const result = settle(schedule, trace)
  const supply =
    typeof daily === 'string'
      ? held(daily)
      : result.bill.supplyAUD === null
        ? held('supply-blocked')
        : checked(daily, result.bill.supplyAUD)
  const imports =
    typeof usage === 'string'
      ? held(usage)
      : result.bill.importAUD === null
        ? held(importHold ?? 'imports-blocked')
        : checked(usage, result.bill.importAUD, [change!.hold])
  const remainingHolds = originalHolds.filter((b) => !imports.resolved.includes(b))
  for (const b of result.bill.blockers)
    if (b.path !== '/review' && !remainingHolds.some((h) => sameHold(b, h))) remainingHolds.push(b)
  const output = { ...context, supply, imports, remainingHolds, ...none }
  if (result.supply === null || result.imports === null) return output
  const subtotal = result.supply + result.imports
  return {
    ...output,
    subtotalExGST: displayAUD(subtotal, result.denominator, 12),
    subtotalWithAssumedGST: displayAUD(subtotal * 11n, result.denominator * 10n, 2),
  }
}

// Discovery has an archive date only. Treat its UTC midnight as the
// conservative age origin for this historical exercise, never as fetchedAt.
export function rehearseFlat(
  source: { listing: Listing & { endpoint: string }; raw: Buffer; archiveDate: string },
  at: string,
  input: unknown,
  records: unknown,
  readEvidence: ReadEvidence,
) {
  const { listing, raw } = source
  const { endpoint, planId, lastUpdated } = listing
  const age = Date.parse(instant.parse(at)) - Date.parse(z.iso.date().parse(source.archiveDate))
  return evaluate(
    'test',
    { endpoint, planId, lastUpdated, sha256: hash(raw) },
    raw,
    listing,
    at,
    input,
    records,
    readEvidence,
    age < 0 || age >= ageLimit ? 'stale-archive' : null,
  )
}

// Trusted local caller chooses the archive. Neither time, decisions nor
// evidence can be passed in through the household request.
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
  const records = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null
  const now = Date.now()
  const stale =
    retailer.error !== null ||
    [fetchedAt, retailer.lastSuccess].some(
      (t) =>
        !instant.safeParse(t).success || now < Date.parse(t!) || now - Date.parse(t!) >= ageLimit,
    )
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
