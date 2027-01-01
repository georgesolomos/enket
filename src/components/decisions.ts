import { z } from 'zod'
import type { Listing } from '../ingest/source.ts'
import { canonical, hash } from '../ingest/store.ts'
import type { Profile } from '../profile.ts'

const label = z.string().trim().min(1)
const digest = z.string().regex(/^[a-f0-9]{64}$/)
const instant = z.iso.datetime()
const period = '/electricityContract/tariffPeriod/0'
export const singlePath = period + '/singleRate'

// These literals describe the only reviewed service configuration. Using them as defaults
// would silently answer questions for the household.
export const service = z.strictObject({
  customer: z.literal('existing'),
  controlledLoad: z.literal(false),
  delivery: z.literal('electronic'),
  payment: z.literal('direct-debit'),
  optionalServices: z.literal(false),
  benefitEnrolment: z.literal(false),
})
const scope = service.extend({
  distributor: label,
  postcode: z.string().regex(/^\d{4}$/),
  timeZone: label,
  meterType: z.literal('Type 4'),
  smartMeter: z.literal(true),
  networkTariff: label,
})
export const common = z.strictObject({
  id: label,
  purpose: z.enum(['test', 'human']),
  adapter: z.literal(1),
  detailVersion: z.literal(3),
  endpoint: label,
  planId: label,
  lastUpdated: z.iso.datetime({ offset: true }),
  sha256: digest,
  scope,
  signupFrom: instant,
  signupTo: instant,
  effectiveFrom: instant,
  effectiveTo: instant,
  evidence: z
    .array(
      z.strictObject({
        document: label,
        sha256: digest,
        retrievedAt: instant,
        sections: label.array().min(1),
      }),
    )
    .min(1),
  conflicts: z.array(z.strictObject({ issue: label, precedence: label })),
  rationale: label,
})
export const purchase = common.extend({ tax: z.literal('exclusive-assume-10-percent') })
const flat = purchase.extend({ clock: z.literal('LOCAL') })
const decision = z.discriminatedUnion('component', [
  flat.extend({
    component: z.literal('supply'),
    path: z.literal(period + '/dailySupplyCharge'),
    effect: z.literal('single-daily-supply'),
  }),
  flat.extend({
    component: z.literal('imports'),
    path: z.literal(singlePath + '/rates/0/unitPrice'),
    effect: z.literal('default-missing-kwh'),
  }),
])
export const approval = z.strictObject({
  kind: z.enum(['human', 'test']),
  state: z.enum(['approved', 'provisional', 'revoked']),
  reviewer: label,
  approvedAt: instant,
  expiresAt: instant,
  decisionSha256: digest,
})
const entry = z.strictObject({ decision, approval })
// Validate each component separately so a malformed import decision does
// not suppress an otherwise valid supply observation.
export const register = z.strictObject({
  format: z.literal('enket.components'),
  version: z.literal(1),
  supply: z.unknown().optional(),
  imports: z.unknown().optional(),
})
export type Mode = 'test' | 'human'
export type Component = 'supply' | 'imports'
export type ReadEvidence = (sha256: string) => Buffer
export type SourceKey = { endpoint: string; planId: string; lastUpdated: string; sha256: string }
type Context = {
  mode: Mode
  source: SourceKey
  at: string
  start: string
  end: string
  site: Profile['site']
  read: ReadEvidence
}

export type Archive = { listing: Listing & { endpoint: string }; raw: Buffer; archiveDate: string }

/**
 * Bind the review to exact bytes. Count age from UTC midnight because the archive has no
 * fetch time. Reject a future date without imposing a maximum age.
 */
export function archiveContext(archive: Archive, at: string) {
  const { listing, raw, archiveDate } = archive
  const { endpoint, planId, lastUpdated } = listing
  const validInstant = instant.safeParse(at).success
  const age = Date.parse(at) - Date.parse(z.iso.date().parse(archiveDate))
  return {
    source: { endpoint, planId, lastUpdated, sha256: hash(raw) },
    validInstant,
    stale: !validInstant || age < 0,
  }
}

function scopeMismatch(decision: z.infer<typeof common>, context: Context, now: number) {
  const { source, site } = context
  if (
    decision.endpoint !== source.endpoint ||
    decision.planId !== source.planId ||
    decision.lastUpdated !== source.lastUpdated ||
    decision.sha256 !== source.sha256
  )
    return 'source-mismatch'
  if (
    decision.scope.distributor !== site.distributor ||
    decision.scope.postcode !== site.postcode ||
    decision.scope.timeZone !== site.timeZone ||
    decision.scope.networkTariff !== site.networkTariff ||
    decision.scope.meterType !== site.meterType ||
    decision.scope.smartMeter !== site.smartMeter
  )
    return 'site-mismatch'
  if (
    now < Date.parse(decision.signupFrom) ||
    now >= Date.parse(decision.signupTo) ||
    Date.parse(context.start) < Date.parse(decision.effectiveFrom) ||
    Date.parse(context.end) > Date.parse(decision.effectiveTo)
  )
    return 'outside-validity'
  return null
}

/**
 * Require exactly one current approval for this purpose, component, source,
 * site and time range. Check every evidence document before using the terms.
 * Callers first validate their own component schemas.
 */
export function verifyRecords<
  D extends z.infer<typeof common> & { component: Component | 'exports' },
>(
  component: D['component'],
  records: { decision: D; approval: z.infer<typeof approval> }[],
  context: Context,
) {
  const { mode, read } = context
  if (
    ![context.at, context.start, context.end].every((t) => instant.safeParse(t).success) ||
    Date.parse(context.start) >= Date.parse(context.end)
  )
    return 'invalid-instant'

  const now = Date.parse(context.at)
  const ids = records.map((r) => r.decision.id)
  if (new Set(ids).size !== ids.length) return 'conflict'
  // Only a matching purpose can authorise this exercise. Expiry is exclusive.
  const current = records.filter(({ approval }) => {
    if (approval.kind !== mode || approval.state !== 'approved') return false
    return Date.parse(approval.approvedAt) <= now && now < Date.parse(approval.expiresAt)
  })
  if (!current.length) return 'no-current-approval'
  if (current.length !== 1) return 'conflict'

  const { decision, approval } = current[0]!
  if (
    decision.purpose !== mode ||
    decision.component !== component ||
    hash(canonical(decision)) !== approval.decisionSha256
  )
    return 'decision-mismatch'
  const mismatch = scopeMismatch(decision, context, now)
  if (mismatch) return mismatch

  for (const doc of decision.evidence) {
    if (Date.parse(doc.retrievedAt) > Date.parse(approval.approvedAt))
      return 'evidence-after-approval'
    try {
      if (hash(read(doc.sha256)) !== doc.sha256) return 'evidence-mismatch'
    } catch {
      return 'missing-evidence'
    }
  }
  return current[0]!
}

/**
 * Validate the selected component’s records independently. Return the scoped decision or
 * the reason it cannot be used, leaving unrelated components available for review.
 */
export function review(component: Component, records: unknown, context: Context) {
  const parsed = entry.array().safeParse(records === undefined ? [] : records)
  if (!parsed.success) return 'invalid-decision'
  const result = verifyRecords(component, parsed.data, context)
  if (typeof result === 'string') return result
  const { decision: d, approval: a } = result
  return {
    id: d.id,
    decisionSha256: a.decisionSha256,
    path: d.path,
    effect: d.effect,
    expiresAt: a.expiresAt,
    tax: d.tax,
  }
}
