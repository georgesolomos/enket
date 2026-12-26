import { z } from 'zod'
import { priceUnits } from '../billing/money.ts'

export const instant = z.iso.datetime({ offset: true })
export const price = z.string().regex(/^\d+(?:\.\d{1,18})?$/)
const digest = z.string().regex(/^[0-9a-f]{64}$/)
const dates = z
  .strictObject({ from: z.iso.date(), through: z.iso.date() })
  .refine(({ from, through }) => from <= through)

// Daily contract hours. Only schedules verified against these exact
// intervals by the private builder enter this first set of household rules.
// Hours in the comments below describe Free 4. Future X is flat.
// GloBird peak is 16–23. ZEROHERO starts its free period at noon.
const purchases = z.strictObject({
  midnightTo6: price,
  peak: price, // 06–10 and 16–24
  shoulder: price, // 10–11 and 15–16
  midday: price, // 11–15
  unit: z.enum(['KWH', 'assumed-KWH']),
})
const observedRetailer = z.discriminatedUnion('basis', [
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
const retailer = z.discriminatedUnion('basis', [
  z.strictObject({
    basis: z.literal('corrected'),
    audPerKWh: price,
    gst: z.literal('excluded'),
    applies: z.literal('revision'),
  }),
  ...observedRetailer.options,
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
const requires = z.tuple([z.literal('solar'), z.literal('battery'), z.literal('smart-meter')])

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
    requires,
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
const globirdPurchases = purchases
  .refine(
    (p) =>
      p.unit === 'KWH' &&
      Number(p.midday) === 0 &&
      Number(p.peak) > 0 &&
      Number(p.shoulder) > 0 &&
      p.shoulder === p.midnightTo6,
  )
  .nullable()
// ZEROHERO has three midday hours (12–15), peak 16–23 and the same
// shoulder price at all other times. Keep the two benefits out of base rates.
const benefitHours = { from: z.literal('18:00'), until: z.literal('21:00') }
const zerohero = identity
  .extend({
    family: z.literal('zerohero'),
    controlledLoad: z.boolean(),
    requires,
    vpp: z.strictObject({
      participation: z.literal('optional'),
      signUpCheckbox: z.literal('required'),
      connection: z.literal('separate-inverter-details'),
      selfScheduling: z.literal(true),
      eventCredit: z.literal('excluded'),
    }),
    fairUseExampleKWh: z.null(),
    government: z.tuple([]),
    purchases: globirdPurchases,
    noonWindow: z
      .strictObject({
        from: z.literal('12:00'),
        until: z.literal('15:00'),
        listedDailyKWh: z.literal(50).nullable(),
        excessAUDPerKWh: price.nullable(),
        conflictingPeriodDays: z.literal(28),
      })
      .nullable(),
    retailer: z.strictObject({
      basis: z.literal('timed'),
      outsideAUDPerKWh: price.regex(/^0+(?:\.0+)?$/).nullable(),
      base: z.strictObject({
        from: z.literal('16:00'),
        until: z.literal('23:00'),
        audPerKWh: price.nullable(),
      }),
      inclusive: z
        .strictObject({ ...benefitHours, firstKWh: z.literal(15), audPerKWh: z.literal('0.10') })
        .nullable(),
    }),
    lowImport: z
      .strictObject({
        ...benefitHours,
        audPerDay: z.literal('1'),
        maxKWhPerHour: z.literal('0.03'),
      })
      .nullable(),
  })
  .refine((v) => (v.purchases === null) === (v.noonWindow === null))
export type ZeroheroVersion = z.infer<typeof zerohero>
export type ZeroheroTerms = Omit<ZeroheroVersion, keyof z.infer<typeof identity>>
// FOUR4FREE has no generation or storage prerequisite. Only the
// general-use circuit supplies the repeated days, even on the CL version.
const four4free = identity
  .extend({
    family: z.literal('four4free'),
    controlledLoad: z.boolean(),
    fairUseExampleKWh: z.null(),
    government: z.tuple([]),
    purchases: globirdPurchases,
    freeWindow: z
      .strictObject({
        from: z.literal('11:00'),
        until: z.literal('15:00'),
        listedDailyKWh: z.literal(30).nullable(),
        excessAUDPerKWh: price,
      })
      .nullable(),
    payment: z.strictObject({
      basis: z.literal('gross-supply-and-usage'),
      onTimePercent: z.literal(2).nullable(),
      additionalOnTimeDebitPercent: z.literal(1).nullable(),
    }),
    signupNote: z
      .strictObject({
        aud: price,
        afterDays: z.int().positive(),
        treatment: z.literal('excluded'),
      })
      .nullable(),
    retailer: z
      .strictObject({
        basis: z.literal('timed'),
        listedPeriod: z.literal('P1Y').nullable(),
        listedOutside: z
          .strictObject({
            from: z.literal('23:00'),
            until: z.literal('24:00'),
            audPerKWh: price.regex(/^0+(?:\.0+)?$/),
          })
          .nullable(),
        outsideAUDPerKWh: price.regex(/^0+(?:\.0+)?$/).nullable(),
        evening: z
          .strictObject({
            from: z.literal('16:00'),
            until: z.literal('23:00'),
            firstKWh: z.literal(30),
            firstAUDPerKWh: price.nullable(),
            tailAUDPerKWh: price.nullable(),
            dailyOrder: z.literal('volume-first').nullable(),
          })
          .nullable(),
      })
      .refine(
        (r) => r.outsideAUDPerKWh === null || r.outsideAUDPerKWh === r.listedOutside?.audPerKWh,
      ),
  })
  .refine((v) => (v.purchases === null) === (v.freeWindow === null))
export type Four4freeVersion = z.infer<typeof four4free>
export type Four4freeTerms = Omit<Four4freeVersion, keyof z.infer<typeof identity>>
// SolarMax contract hours. The site-local alternative remains a hypothesis.
export const solarMaxPurchases = purchases.refine(
  (p) =>
    p.unit === 'KWH' &&
    priceUnits(p.midday) === 0n &&
    priceUnits(p.peak)! > priceUnits(p.shoulder)! &&
    priceUnits(p.shoulder)! > priceUnits(p.midnightTo6)! &&
    priceUnits(p.midnightTo6)! > 0n,
  { when: ({ issues }) => issues.length === 0 },
)
const solarmax = identity
  .extend({
    family: z.literal('solarmax'),
    controlledLoad: z.literal(false),
    fairUseExampleKWh: z.null(),
    government: z.tuple([]),
    listedClock: z.literal('AEST'),
    clockPrecedence: z.literal('unresolved'),
    purchases: solarMaxPurchases.nullable(),
    freeWindow: z
      .strictObject({
        from: z.literal('11:00'),
        until: z.literal('14:00'),
        listedDailyKWh: z.literal(50).nullable(),
        excessAUDPerKWh: price,
      })
      .nullable(),
    retailer: z
      .strictObject({
        basis: z.literal('timed'),
        applies: dates.nullable(),
        outsideAUDPerKWh: price.nullable(),
        evening: z
          .strictObject({
            ...benefitHours,
            firstKWh: z.literal(30),
            firstAUDPerKWh: price.nullable(),
            tailAUDPerKWh: price.nullable(),
            dailyOrder: z.literal('volume-first').nullable(),
          })
          .nullable(),
      })
      .refine((r) => r.applies !== null || (r.outsideAUDPerKWh === null && r.evening === null)),
  })
  .refine((v) =>
    v.purchases ? v.purchases.shoulder === v.freeWindow?.excessAUDPerKWh : v.freeWindow === null,
  )
export type SolarMaxVersion = z.infer<typeof solarmax>
export type SolarMaxTerms = Omit<SolarMaxVersion, keyof z.infer<typeof identity>>
// Dodo uses the Free 4 peak hours but buys the 11 am hour at shoulder.
// Neither a zero price nor the other circuit establishes a daily allowance.
export const dodoPurchases = purchases.refine(
  (p) =>
    p.unit === 'KWH' &&
    priceUnits(p.midday) === 0n &&
    priceUnits(p.peak)! > priceUnits(p.midnightTo6)! &&
    priceUnits(p.midnightTo6)! > priceUnits(p.shoulder)! &&
    priceUnits(p.shoulder)! > 0n,
  { when: ({ issues }) => issues.length === 0 },
)
const dodo = identity
  .extend({
    family: z.literal('dodo'),
    controlledLoad: z.boolean(),
    meterTypes: z.tuple([z.literal('Type 4'), z.literal('Type 4a')]),
    fairUseExampleKWh: z.null(),
    purchases: dodoPurchases.nullable(),
    freeWindow: z
      .strictObject({
        from: z.literal('12:00'),
        until: z.literal('15:00'),
        listedDailyKWh: z.literal(24).nullable(),
        excessAUDPerKWh: price.nullable(),
      })
      .nullable(),
    retailer: observedRetailer,
    government: z.tuple([]),
    creditLimits: z.strictObject({ panelsKW: z.literal(10), inverterKW: z.literal(10) }).nullable(),
  })
  .refine(({ purchases: p, freeWindow: w, controlledLoad }) => {
    if (!p || !w) return p === null && w === null
    if (controlledLoad) return w.listedDailyKWh === null && w.excessAUDPerKWh === null
    return w.excessAUDPerKWh === null || w.excessAUDPerKWh === p.shoulder
  })
export type DodoTerms = Omit<z.infer<typeof dodo>, keyof z.infer<typeof identity>>
const version = z
  .union([fixed, adjusted, zerohero, four4free, solarmax, dodo])
  .refine((v) => v.effectiveTo === null || Date.parse(v.effectiveFrom) < Date.parse(v.effectiveTo))
export type AdjustedVersion = z.infer<typeof adjusted>
export type AdjustedTerms = Omit<AdjustedVersion, keyof z.infer<typeof identity>>
export const catalogue = z
  .strictObject({
    schema: z.literal('home-6'),
    rulesId: z.literal('adelaide-6'),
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
