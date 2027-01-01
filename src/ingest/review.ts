import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import { canonical, hash, read, atomic, exclusive } from './store.ts'
import { load, retailerStatus, type Snapshot } from './snapshot.ts'
import { detail, type Detail } from './source.ts'

const nonempty = z.string().trim().min(1).max(1000)
const finding = z.strictObject({
  feature: z.enum([
    'free-import',
    'premium-export',
    'low-import',
    'event',
    'grid-charge',
    'battery-export',
    'vpp-enrolment',
    'retailer-control',
    'eligibility',
    'other',
  ]),
  status: z.enum(['required', 'optional', 'conditional', 'excluded', 'stated', 'unclear']),
  interpretation: nonempty,
  evidence: z
    .array(z.strictObject({ pointer: nonempty, quote: nonempty }))
    .min(1)
    .max(12),
})
export const proposal = z.strictObject({
  format: z.literal('enket.proposal'),
  version: z.literal(1),
  reviewId: z.string().regex(/^[a-f0-9]{64}$/),
  findings: z.array(finding).max(60),
  questions: z.array(nonempty).max(40),
})
const decision = z.strictObject({
  approvedAt: z.iso.datetime(),
  expiresAt: z.iso.datetime().nullable(),
  proposal,
})
type Proposal = z.infer<typeof proposal>
// Preserve the near-zero boundary during grouping, including equality.
// The positive Victorian tier in audit/discovery/regional.md illustrates
// why $0.000001 cannot be treated as ordinary pricing or rounded to zero.
const nearZeroAUD = 0.000001
// A grouping marker cannot serve as a verbatim quotation from a plan.
const priceMarker = '[positive rate]'
const tariff = /^\/electricityContract\/(tariffPeriod|solarFeedInTariff)\/\d+\//
const priceField = /\/(rates\/\d+\/unitPrice|dailySupplyCharge)$/
const prose =
  /\/(terms|variation|eligibility|description|information|displayName|incentives|discounts|fees|additionalFeeInformation)(\/|$)/

/**
 * Separate price, wording and schedule changes for reviewers. Replacing ordinary positive
 * prices with a marker lets them share a review. Preserve zero, negative and near-zero
 * values because a price change can create or remove a free window.
 */
export function analyse(endpoint: string, d: Detail) {
  const prices: Record<string, string> = {}
  const wording: Record<string, unknown> = {}
  const schedule: Record<string, unknown> = {}

  function project(v: unknown, path: string): unknown {
    if (Array.isArray(v)) return v.map((item, i) => project(item, path + '/' + i))
    if (v && typeof v === 'object')
      return Object.fromEntries(
        Object.entries(v).map(([k, item]) => [
          k,
          project(item, path + '/' + k.replaceAll('~', '~0').replaceAll('/', '~1')),
        ]),
      )
    if (
      tariff.test(path) &&
      priceField.test(path) &&
      typeof v === 'string' &&
      /^-?\d+(\.\d+)?$/.test(v)
    ) {
      prices[path] = v
      if (Number(v) > nearZeroAUD) return priceMarker
    }
    if (prose.test(path)) wording[path] = v
    else if (tariff.test(path) || path.endsWith('/timeZone')) schedule[path] = v
    return v
  }
  const { planId, lastUpdated, effectiveFrom, ...terms } = d
  const evidence = project(terms, '')
  const reviewId = hash(canonical({ version: 1, endpoint, evidence }))
  return {
    reviewId,
    evidence,
    prices: hash(canonical(prices)),
    wording: hash(canonical(wording)),
    schedule: hash(canonical(schedule)),
  }
}
// Triage aid only. Network-specific approvals still depend on the entire projection.
function groupWording(d: Detail) {
  const { incentives, eligibility, discounts, terms, variation } = d.electricityContract
  return hash(canonical({ incentives, eligibility, discounts, terms, variation }))
}
type Scope = ReturnType<typeof analyse>
type Member = { fetchedAt: string; planId: string; url: string; sha256: string; changes: string[] }
type Job = {
  reviewId: string
  wordingGroup: string
  endpoint: string
  name: string
  plans: Member[]
  state: 'pending' | 'approved' | 'expired' | 'stale'
}
function file(root: string, id: string) {
  return join(root, 'approved', id + '.json')
}

// Decode each RFC 6901 token only after splitting on literal slashes.
// A reviewer can quote a source string but never an inherited property.
function evidenceAt(evidence: unknown, pointer: string) {
  const invalidEscape = /~(?![01])/.test(pointer)
  if (!pointer.startsWith('/') || invalidEscape) throw Error('Invalid JSON pointer')
  let target = evidence
  for (const token of pointer.slice(1).split('/')) {
    const key = token.replaceAll('~1', '/').replaceAll('~0', '~')
    if (!target || typeof target !== 'object' || !Object.hasOwn(target, key))
      throw Error('Unknown evidence pointer ' + pointer)
    target = (target as Record<string, unknown>)[key]
  }
  return target
}

function validate(scope: Pick<Scope, 'reviewId' | 'evidence'>, input: unknown) {
  const result = proposal.parse(input)
  if (result.reviewId !== scope.reviewId) throw Error('Review mismatch')
  if (!result.findings.length && !result.questions.length) throw Error('Empty proposal')
  for (const item of result.findings) {
    for (const { pointer, quote } of item.evidence) {
      const target = evidenceAt(scope.evidence, pointer)
      if (typeof target !== 'string' || target === priceMarker || !target.includes(quote))
        throw Error('Unmatched quote at ' + pointer)
    }
  }
  return result
}

/**
 * Treat a failed refresh as stale even if the previous approval has time left. Revalidate
 * the saved proposal against this evidence before returning notes from a current approval.
 */
export function reviewStatus(root: string, scope: Scope, stale: boolean, now = new Date()) {
  const path = file(root, scope.reviewId)
  if (stale) return { state: 'stale' as const }
  if (!existsSync(path)) return { state: 'pending' as const }
  const approval = decision.parse(JSON.parse(readFileSync(path, 'utf8')))
  validate(scope, approval.proposal)
  if (approval.expiresAt && Date.parse(approval.expiresAt) <= now.getTime())
    return { state: 'expired' as const }
  return {
    state: 'approved' as const,
    expiresAt: approval.expiresAt,
    notes: approval.proposal.findings,
  }
}

type Entry = Snapshot['retailers'][string]['plans'][number]

function changesSince(
  root: string,
  endpoint: string,
  prev: Entry | undefined,
  current: Entry,
  scope: Scope,
) {
  if (!prev) return ['new']
  if (prev.detail.sha256 === current.detail.sha256)
    return prev.listingHash === current.listingHash ? [] : ['listing']
  const before = analyse(
    endpoint,
    detail.parse(JSON.parse(read(root, prev.detail.sha256).toString()).data),
  )
  const changes: string[] = []
  for (const field of ['prices', 'schedule', 'wording'] as const)
    if (before[field] !== scope[field]) changes.push(field)
  if (
    before.reviewId !== scope.reviewId &&
    !changes.some((c) => c === 'schedule' || c === 'wording')
  )
    changes.push('context')
  return changes.length ? changes : ['metadata']
}

function index(root: string, now: Date, requested?: string) {
  const current = load(root)
  if (!current) throw Error('No snapshot')
  const parent = current.data.parent ? load(root, current.data.parent)?.data : null
  const jobs = new Map<string, Job>()
  let evidence: unknown
  const retailers = Object.entries(current.data.retailers).map(([endpoint, r]) => ({
    endpoint,
    ...retailerStatus(r, now.getTime()),
  }))
  for (const { endpoint, stale } of retailers) {
    const r = current.data.retailers[endpoint]!
    const old = new Map(parent?.retailers[endpoint]?.plans.map((p) => [p.id, p]))
    for (const p of r.plans) {
      const d = detail.parse(JSON.parse(read(root, p.detail.sha256).toString()).data)
      const scope = analyse(endpoint, d)
      const { reviewId } = scope
      if (requested && reviewId !== requested) continue
      if (requested) evidence = scope.evidence
      let job = jobs.get(reviewId)
      if (!job) {
        const { state } = reviewStatus(root, scope, stale, now)
        job = {
          reviewId,
          wordingGroup: groupWording(d),
          endpoint,
          name: d.displayName,
          plans: [],
          state,
        }
        jobs.set(reviewId, job)
      }
      const changes = changesSince(root, endpoint, old.get(p.id), p, scope)
      job.plans.push({
        fetchedAt: p.detail.fetchedAt,
        planId: p.id,
        url: p.detail.url,
        sha256: p.detail.sha256,
        changes,
      })
    }
  }
  return { snapshot: current.id, retailers, jobs: [...jobs.values()], evidence }
}

/**
 * Group the latest captured plans by review ID. Compare each with its parent snapshot so
 * reviewers can distinguish changed rates from changed conditions.
 */
export function queue(root: string, now = new Date()) {
  const { snapshot, jobs, retailers } = index(root, now)
  return { format: 'enket.queue', version: 1, snapshot, retailers, jobs }
}

/**
 * Return one private review job with its source evidence. Reject a missing or stale job so
 * reviewers cannot approve a superseded capture by ID alone.
 */
export function task(root: string, id: string) {
  if (!/^[a-f0-9]{64}$/.test(id)) throw Error('Invalid review ID')
  const { snapshot, jobs, evidence } = index(root, new Date(), id)
  const job = jobs[0]
  if (!job || job.state === 'stale')
    throw Error('Review is absent or retailer refresh failed or went stale')
  return { format: 'enket.task', version: 1, snapshot, ...job, evidence }
}

/**
 * Validate proposal scope and quoted evidence against the current task without writing an
 * approval. An open question is allowed at this stage.
 */
export function check(root: string, input: unknown): Proposal {
  const parsed = proposal.parse(input)
  return validate(task(root, parsed.reviewId), parsed)
}

/**
 * Recheck the proposal under the writer lock. Only an explicit reviewer limit ends
 * matching notes by date. Open questions or unclear findings prevent approval.
 */
export function approve(root: string, input: unknown, expiresAt: string | null = null) {
  return exclusive(root, async () => {
    const result = check(root, input)
    if (result.questions.length || result.findings.some((f) => f.status === 'unclear'))
      throw Error('Resolve unanswered questions before approval')
    const record = decision.parse({
      approvedAt: new Date().toISOString(),
      expiresAt,
      proposal: result,
    })
    if (expiresAt && Date.parse(expiresAt) <= Date.now())
      throw Error('Approval must expire in the future')
    atomic(file(root, result.reviewId), record)
    return { approved: result.reviewId, expiresAt }
  })
}
