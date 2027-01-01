import { z } from 'zod'
import type { NormalisedOffer } from '../offer.ts'
import { approval, common } from './decisions.ts'

// Both timed exercises require a test decision and an explicit clock.
// Keep the conflict order, tax treatment, and origin rules in each adapter.
export const testApproval = approval.extend({ kind: z.literal('test') })
export const timedFields = {
  purpose: z.literal('test'),
  qualification: z.literal('/electricityContract/eligibility/0'),
  clock: z.enum(['AEST', 'LOCAL']),
  windowEnd: z.literal('inclusive'),
  reset: z.literal('contract-midnight'),
  stacking: z.literal('no-other-benefits'),
}

/** Allow one document to cover several topics but require a citation for each. */
export function requiredEvidence(topics: readonly string[]) {
  return common.shape.evidence.refine(
    (docs) => topics.every((topic) => docs.some((doc) => doc.sections.includes(topic))),
    'Missing evidence section',
  )
}

const days = z.tuple([
  z.literal('MON'),
  z.literal('TUE'),
  z.literal('WED'),
  z.literal('THU'),
  z.literal('FRI'),
  z.literal('SAT'),
  z.literal('SUN'),
])

/**
 * Require the exact all-week interval with its inclusive end minute. A weekday exception
 * would change the historical comparison.
 */
export function window(start: string, end: string) {
  return z.strictObject({ days, startTime: z.literal(start), endTime: z.literal(end) })
}
export const rate = z.strictObject({
  measureUnit: z.literal('KWH'),
  unitPrice: z
    .string()
    .regex(/^\d+(?:\.\d{1,18})?$/)
    .refine((v) => /[1-9]/.test(v)),
})
export const eligibility = z.tuple([
  z.strictObject({
    type: z.literal('EXISTING_SMART_METER'),
    description: z.string().trim().min(1),
  }),
])

/** Check the service assumptions common to the two SolarMax exercises
 * in review/timed.md and review/exports.md. Neither resolves fees or
 * authorises any benefit outside the reviewed component. */
export function supportedService(offer: NormalisedOffer) {
  const contract = offer.detail.electricityContract
  if (contract['timeZone'] !== 'AEST' || contract['pricingModel'] !== 'TIME_OF_USE') return false

  const payments = contract['paymentOption']
  if (!Array.isArray(payments) || !payments.includes('DIRECT_DEBIT')) return false
  if (!eligibility.safeParse(contract['eligibility']).success) return false

  return !offer.blockers.some(({ affects, path }) => {
    if (affects === 'benefits') return true
    return affects === 'total' && path !== '/electricityContract/fees'
  })
}

/** Only the reviewed meter qualification can be outstanding. An
 * additional condition would change the scope of the test approval. */
export function onlyQualification(
  outstanding: { status: string; code: string; path: string }[],
  path: string,
) {
  const [condition] = outstanding
  if (outstanding.length !== 1 || condition?.status !== 'needs-confirmation') return false
  return condition.code === 'qualifications' && condition.path === path
}
