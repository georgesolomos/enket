import { z } from 'zod'

export const instant = z.iso.datetime({ offset: true })
export const price = z.string().regex(/^\d+(?:\.\d{1,18})?$/)
const digest = z.string().regex(/^[0-9a-f]{64}$/)
const dates = z
  .strictObject({ from: z.iso.date(), through: z.iso.date() })
  .refine(({ from, through }) => from <= through)

// Daily Adelaide local hours. Only schedules verified against these exact
// intervals by the private builder enter this first set of household rules.
const purchases = z.strictObject({
  midnightTo6: price,
  peak: price, // 06–10 and 16–24
  shoulder: price, // 10–11 and 15–16
  midday: price, // 11–15
  unit: z.enum(['KWH', 'assumed-KWH']),
})
const retailer = z.discriminatedUnion('basis', [
  z.strictObject({
    basis: z.literal('corrected'),
    audPerKWh: price,
    gst: z.literal('excluded'),
    applies: z.literal('revision'),
  }),
  z.strictObject({
    basis: z.literal('listed'),
    audPerKWh: price.nullable(),
    applies: dates.nullable(),
  }),
  z.strictObject({
    basis: z.literal('unresolved'),
    reason: z.enum(['missing-retailer', 'ambiguous-retailer', 'unsupported-retailer']),
  }),
])
const identity = z.strictObject({
  key: digest,
  endpoint: z.string().regex(/^[a-z0-9-]+$/),
  planId: z.string().regex(/^[A-Z0-9]+@EME$/),
  lastUpdated: instant,
  effectiveFrom: instant,
  effectiveTo: instant.nullable(),
  supplyAUD: price.nullable(),
})
const fixed = identity
  .extend({
    family: z.enum(['free4', 'anytime']),
    controlledLoad: z.boolean(),
    purchases: purchases.nullable(),
    fairUseExampleKWh: z.literal(24).nullable(),
    retailer,
    government: z.array(
      z.strictObject({
        scheme: z.literal('PREMIUM'),
        audPerKWh: price.nullable(),
        applies: dates.nullable(),
      }),
    ),
  })
  .refine(({ family, purchases: p, controlledLoad, fairUseExampleKWh }) => {
    if (family === 'anytime')
      return (
        !controlledLoad &&
        fairUseExampleKWh === null &&
        (!p || (p.peak === p.midday && p.midday === p.shoulder && p.shoulder === p.midnightTo6))
      )
    return (
      !p ||
      (p.unit === 'KWH' &&
        Number(p.midday) === 0 &&
        Number(p.peak) > 0 &&
        Number(p.shoulder) > 0 &&
        Number(p.midnightTo6) > 0)
    )
  })
// Only the reviewed Adelaide schedule. The estimated import figure must
// never occupy a fixed-price field, including for single-rate Happy Hour.
const adjusted = identity
  .extend({
    family: z.enum(['flow-4free', 'happy-hour']),
    controlledLoad: z.literal(false),
    fairUseExampleKWh: z.null(),
    purchases: z.null(),
    government: z.tuple([]),
    importBasis: z.enum(['adjusted', 'unresolved']),
    usage: z.enum(['TIME_OF_USE', 'SINGLE_RATE']),
    requires: z.tuple([z.literal('solar'), z.literal('battery'), z.literal('smart-meter')]),
    freeWindow: z
      .strictObject({
        from: z.literal('11:00'),
        until: z.literal('15:00'),
        hourlyKWh: z.literal(8).nullable(),
        totalKWh: z.literal(32).nullable(),
      })
      .or(z.literal('none'))
      .nullable(),
    retailer: z.strictObject({
      basis: z.literal('timed'),
      outsideAUDPerKWh: price.regex(/^0+(?:\.0+)?$/).nullable(),
      evening: z
        .strictObject({
          from: z.literal('17:30'),
          until: z.literal('21:30'),
          firstKWh: z.literal(15),
          firstAUDPerKWh: price.nullable(),
          tailAUDPerKWh: price.nullable(),
          dailyOrder: z.literal('volume-first').nullable(),
        })
        .nullable(),
    }),
  })
  .refine((v) =>
    v.family === 'flow-4free'
      ? v.usage === 'TIME_OF_USE' && v.freeWindow !== 'none'
      : v.freeWindow === null || v.freeWindow === 'none',
  )
const version = z
  .union([fixed, adjusted])
  .refine((v) => v.effectiveTo === null || Date.parse(v.effectiveFrom) < Date.parse(v.effectiveTo))
export type AdjustedVersion = z.infer<typeof adjusted>
export type AdjustedTerms = Omit<AdjustedVersion, keyof z.infer<typeof identity>>
export const catalogue = z
  .strictObject({
    schema: z.literal('home-2'),
    rulesId: z.literal('adelaide-2'),
    catalogueId: digest,
    observedAt: instant,
    postcode: z.literal('5000'),
    distributor: z.literal('SA Power Networks'),
    versions: z.array(version).min(1),
  })
  .refine(
    ({ versions }) =>
      new Set(versions.map((v) => v.key)).size === versions.length &&
      new Set(versions.map((v) => [v.endpoint, v.planId, v.lastUpdated].join('/'))).size ===
        versions.length,
    'Duplicate catalogue revision',
  )
export type Catalogue = z.infer<typeof catalogue>
export type Version = z.infer<typeof version>
