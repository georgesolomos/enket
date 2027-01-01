import { z } from 'zod'
import { windows as sourceWindows } from '../interpret/bands.ts'
import { checkCode } from '../eligibility.ts'

// Private v1 file limits. Keep labels and decimal strings bounded
// before validating links and converting any prices to exact units.
export const maxLabelLength = 1024
export const maxPriceLength = 80

export const instant = z.iso.datetime({ offset: true })
export const label = z.string().min(1).max(maxLabelLength)
export const path = label.regex(/^\/[A-Za-z0-9/]+$/)
export const amount = z
  .string()
  .max(maxPriceLength)
  .regex(/^-?\d+(?:\.\d+)?$/)
export const revision = z.strictObject({ brand: label, planId: label, lastUpdated: instant })
export const hold = z.strictObject({
  affects: z.enum(['imports', 'exports', 'supply', 'benefits', 'total']),
  path,
  reason: label,
  code: z.enum([
    'review',
    'feed-in-entitlement',
    'tier',
    'revision-mismatch',
    'revision-start',
    'revision-end',
    'unknown-clock',
    'partial-contract-day',
  ]),
})
const boundary = z
  .string()
  .regex(/^(?:\d\d-\d\d|invalid)$/)
  .nullable()
const season = { path, startDate: boundary, endDate: boundary }
const windows = z.array(sourceWindows.element.strict()).min(1)
const windowTerms = {
  ...season,
  period: z
    .string()
    .regex(/^(?:day|unrecognised|P(?=\d)(?:\d+Y)?(?:\d+M)?(?:\d+W)?(?:\d+D)?)$/)
    .nullable(),
}
const price = {
  unitPrice: amount,
  measureUnit: z.literal('KWH').nullable(),
  volume: z.number().positive().nullable(),
}
export const basis = z.enum(['published', 'adjusted', 'wholesale', 'unresolved'])
// Only export evidence can have absolute dates as well as MM-DD
// seasons. An expired credit cannot recur automatically next year.
const pricing = (direction: 'imports' | 'exports') =>
  z.strictObject({
    basis,
    source: path,
    bands: z.array(
      z.strictObject({
        ...windowTerms,
        ...(direction === 'exports'
          ? { startDate: boundary.or(z.iso.date()), endDate: boundary.or(z.iso.date()) }
          : {}),
        windows: windows.nullable(),
        rates: z.array(z.strictObject({ path, ...price })).min(1),
      }),
    ),
  })
const local = z.string().regex(/^\d{1,2}(?::\d\d)?[ap]m$/i)
const times = { path, fromLocal: local, toLocal: local }
const term = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('hourly-cap'), path, kWhPerHour: amount }),
  z.strictObject({
    kind: z.literal('inclusive-export'),
    ...times,
    centsPerKWh: amount,
    dailyKWh: amount,
  }),
  z.strictObject({
    kind: z.literal('low-import'),
    ...times,
    audPerDay: amount,
    maxKWhPerHour: amount,
  }),
])

export const evidence = revision.extend({
  effectiveFrom: instant.nullable(),
  effectiveTo: instant.or(z.literal('invalid')).nullable(),
  clock: z.enum(['LOCAL', 'AEST']).nullable(),
  category: basis,
  fixed: z.boolean().nullable(),
  variationPresent: z.boolean(),
  supply: z.array(z.strictObject({ ...season, dailyAUD: amount.nullable(), single: z.boolean() })),
  imports: pricing('imports'),
  exports: pricing('exports'),
  freeImport: z.array(
    z.strictObject({
      ...windowTerms,
      windows,
      ...price,
      unitPrice: amount.regex(/^-?0+(?:\.0+)?$/),
      status: z.enum(['listed', 'verify']),
    }),
  ),
  timedExport: z.array(path),
  leads: z.array(
    z.strictObject({
      path,
      kind: z.enum(['event', 'vpp', 'low-import', 'premium-export', 'free-import']),
    }),
  ),
  unverifiedTerms: z.array(term),
  vpp: z.strictObject({
    participation: z.enum(['not-indicated', 'optional', 'assumed-required']),
    basis: z.enum(['manual', 'vpp-label', 'offer-text']).nullable(),
  }),
  holds: z.array(hold),
})

const status = z.enum(['eligible', 'ineligible', 'needs-confirmation'])
const checks = z.strictObject({
  status,
  reasons: z.array(z.strictObject({ path, code: checkCode, status })),
})
export const effort = z.array(
  z.strictObject({
    kind: z.enum(['market', 'schedule', 'demand', 'threshold', 'events', 'control']),
    appliesTo: z.enum(['imports', 'exports', 'benefit', 'eligibility']),
    paths: z.array(path),
    action: label,
    fit: label,
  }),
)
export const screen = z.strictObject({
  status: z.enum(['excluded', 'needs-confirmation', 'shortlisted']),
  plan: checks,
  benefits: z.array(
    checks.extend({ kind: z.enum(['solarFeedInTariff', 'incentives', 'discounts']), path }),
  ),
  effort,
  vetoes: z.array(label),
  questions: z.array(label),
  dispatchHold: label.nullable(),
})
