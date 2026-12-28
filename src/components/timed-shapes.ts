import { z } from 'zod'
import { approval, common } from './decisions.ts'

// Both timed exercises require a test decision and an explicit clock.
// Keep the conflict order, tax treatment and origin rules in each adapter.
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
