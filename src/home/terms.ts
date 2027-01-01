import { z } from 'zod'
import { priceUnits } from '../billing/money.ts'

export const instant = z.iso.datetime({ offset: true })
export const price = z.string().regex(/^\d+(?:\.\d{1,18})?$/)
export const positivePrice = price.regex(/[1-9]/)
// The household model converts whole quantities to hundredths before scaling.
const quantity = z
  .int()
  .positive()
  .max(Math.floor(Number.MAX_SAFE_INTEGER / 100))
const digest = z.string().regex(/^[0-9a-f]{64}$/)
const dates = z
  .strictObject({ from: z.iso.date(), through: z.iso.date() })
  .refine(({ from, through }) => from <= through)

// These fields represent verified purchase bands. The hours below apply to Free 4. Other
// families can share the fields with different schedules or a flat price.
const purchases = z.strictObject({
  midnightTo6: price,
  peak: price, // 06–10 and 16–24
  shoulder: price, // 10–11 and 15–16
  midday: price, // 11–15
  unit: z.enum(['KWH', 'assumed-KWH']),
})

/**
 * Use one rate in every time band so moving demand cannot change its price. Preserve
 * whether the kWh unit was stated or assumed.
 */
export function flatPurchases(rate: string, unit: z.infer<typeof purchases>['unit']) {
  return { peak: rate, midday: rate, shoulder: rate, midnightTo6: rate, unit }
}

/**
 * Identify families whose import model is fixed by the catalogue even if prices are
 * missing. Offers with explicit usage types need their own classification.
 */
export function fixedSingleRate(family: Version['family']) {
  return family === 'anytime' || family === 'agl-standing'
}
function flat(p: z.infer<typeof purchases>) {
  return p.peak === p.midday && p.midday === p.shoulder && p.shoulder === p.midnightTo6
}
export const observedRetailer = z.discriminatedUnion('basis', [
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
const listedVpp = z.strictObject({
  participation: z.enum(['not-indicated', 'optional', 'assumed-required']),
})
export const fixed = identity
  .extend({
    family: z.enum(['free4', 'anytime']),
    vpp: listedVpp,
    controlledLoad: z.boolean(),
    purchases: purchases.nullable(),
    fairUseExampleKWh: z.literal(24).nullable(),
    retailer,
    government: z.array(
      z
        .strictObject({
          scheme: z.literal('PREMIUM'),
          basis: z.literal('unresolved'),
          reason: z.literal('unsupported-government'),
        })
        .or(
          z.strictObject({
            scheme: z.literal('PREMIUM'),
            audPerKWh: price.nullable(),
            applies: dates.nullable(),
          }),
        ),
    ),
  })
  .refine(({ family, purchases: p, controlledLoad, fairUseExampleKWh }) => {
    if (family === 'anytime')
      return !controlledLoad && fairUseExampleKWh === null && (!p || flat(p))
    if (!p) return true
    if (p.unit !== 'KWH' || Number(p.midday) !== 0) return false
    return Number(p.peak) > 0 && Number(p.shoulder) > 0 && Number(p.midnightTo6) > 0
  })
const requires = z.tuple([z.literal('solar'), z.literal('battery'), z.literal('smart-meter')])

// Only the reviewed Adelaide schedule. The estimated import figure must
// never occupy a fixed-price field, including for single-rate Happy Hour.
export const adjusted = identity
  .extend({
    family: z.enum(['flow-4free', 'happy-hour']),
    vpp: listedVpp,
    controlledLoad: z.literal(false),
    fairUseExampleKWh: z.null(),
    purchases: z.null(),
    government: z.tuple([]),
    importBasis: z.enum(['adjusted', 'unresolved']),
    usage: z.enum(['TIME_OF_USE', 'SINGLE_RATE']),
    requires: requires.rest(z.enum(['ev', 'existing-customer'])),
    freeWindow: z
      .strictObject({
        from: z.literal('11:00'),
        until: z.literal('15:00'),
        hourlyKWh: quantity.nullable(),
        totalKWh: quantity.nullable(),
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
          firstKWh: quantity,
          firstAUDPerKWh: price.nullable(),
          tailAUDPerKWh: price.nullable(),
          dailyOrder: z.literal('volume-first').nullable(),
        })
        .nullable(),
    }),
  })
  .refine((v) => {
    if (v.endpoint !== 'flow-power') return false
    const standard = v.requires.length === 3
    const vehicle = v.requires[3] === 'ev'
    if (v.family === 'flow-4free') {
      if (v.usage !== 'TIME_OF_USE' || v.freeWindow === 'none') return false
      return standard || (vehicle && v.requires.length === 4)
    }

    // Only the Happy Hour EV variant requires an existing account.
    if (v.freeWindow !== null && v.freeWindow !== 'none') return false
    if (standard) return true
    return vehicle && v.requires[4] === 'existing-customer' && v.requires.length === 5
  })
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
export const zerohero = identity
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
        listedDailyKWh: quantity.nullable(),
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
        .strictObject({ ...benefitHours, firstKWh: quantity, audPerKWh: positivePrice })
        .nullable(),
    }),
    lowImport: z
      .strictObject({
        ...benefitHours,
        audPerDay: positivePrice,
        maxKWhPerHour: z.literal('0.03'),
      })
      .nullable(),
  })
  .refine((v) => (v.purchases === null) === (v.noonWindow === null))
export type ZeroheroVersion = z.infer<typeof zerohero>
export type ZeroheroTerms = Omit<ZeroheroVersion, keyof z.infer<typeof identity>>
// Apply both discounts to the same gross bill. Either percentage can
// be missing. Only the sum of published percentages is bounded here.
const four4freePayment = z
  .strictObject({
    basis: z.literal('gross-supply-and-usage'),
    onTimePercent: z.int().min(0).max(100).nullable(),
    additionalOnTimeDebitPercent: z.int().min(0).max(100).nullable(),
  })
  .refine((p) => (p.onTimePercent ?? 0) + (p.additionalOnTimeDebitPercent ?? 0) <= 100)

// The reviewed 23:00–24:00 zero cannot establish a daytime rate.
// Keep the listed hour and any supported outside price separate.
const four4freeExports = z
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
        firstKWh: quantity,
        firstAUDPerKWh: price.nullable(),
        tailAUDPerKWh: price.nullable(),
        dailyOrder: z.literal('volume-first').nullable(),
      })
      .nullable(),
  })
  .refine((r) => r.outsideAUDPerKWh === null || r.outsideAUDPerKWh === r.listedOutside?.audPerKWh)

// FOUR4FREE can serve a home without solar or storage. The separate circuit cannot supply a
// general-use battery refill.
export const four4free = identity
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
        listedDailyKWh: quantity.nullable(),
        excessAUDPerKWh: price,
      })
      .nullable(),
    payment: four4freePayment,
    signupNote: z
      .strictObject({
        aud: price,
        afterDays: z.int().positive(),
        treatment: z.literal('excluded'),
      })
      .nullable(),
    retailer: four4freeExports,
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
export const solarmax = identity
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
        listedDailyKWh: quantity.nullable(),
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
            firstKWh: quantity,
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

export const dodo = identity
  .extend({
    family: z.literal('dodo'),
    endpoint: z.literal('dodo'),
    controlledLoad: z.boolean(),
    meterTypes: z.tuple([z.literal('Type 4'), z.literal('Type 4a')]),
    fairUseExampleKWh: z.null(),
    purchases: dodoPurchases.nullable(),
    freeWindow: z
      .strictObject({
        from: z.literal('12:00'),
        until: z.literal('15:00'),
        listedDailyKWh: quantity.nullable(),
        reviewedSolarSharer: z.boolean(),
        excessAUDPerKWh: price.nullable(),
      })
      .nullable(),
    retailer: observedRetailer,
    government: z.tuple([]),
    creditLimits: z.strictObject({ panelsKW: quantity, inverterKW: quantity }).nullable(),
  })
  .refine((v) => {
    const { purchases: p, freeWindow: w, controlledLoad } = v
    if (!p || !w) return p === null && w === null
    if (controlledLoad) return w.listedDailyKWh === null && w.excessAUDPerKWh === null
    const completeTier = w.listedDailyKWh !== null && w.excessAUDPerKWh !== null
    if (w.reviewedSolarSharer && !completeTier) return false
    return w.excessAUDPerKWh === null || w.excessAUDPerKWh === p.shoulder
  })
export type DodoTerms = Omit<z.infer<typeof dodo>, keyof z.infer<typeof identity>>

// Repeating days have no annual meter counter. A single price can represent
// both blocks only when they agree at full source precision.
export const annualBlocks = z.strictObject({
  firstKWh: quantity,
  firstAUDPerKWh: price,
  tailAUDPerKWh: price,
  unit: purchases.shape.unit,
})

/**
 * A repeating day has no annual volume counter. Treat both blocks as one rate only when
 * their prices agree at full precision and are positive.
 */
export function equalAnnualPrice(b: z.infer<typeof annualBlocks>) {
  const first = priceUnits(b.firstAUDPerKWh)!
  return first > 0n && first === priceUnits(b.tailAUDPerKWh)
}
export const aglMeters = z.tuple([
  z.literal('Type 4'),
  z.literal('Type 4a'),
  z.literal('Type 5'),
  z.literal('Type 6'),
])
export const aglStanding = identity
  .extend({
    family: z.literal('agl-standing'),
    endpoint: z.literal('agl'),
    controlledLoad: z.literal(false),
    meterTypes: aglMeters,
    fairUseExampleKWh: z.null(),
    annualBlocks: annualBlocks.nullable(),
    purchases: purchases.refine(flat).nullable(),
    greenPower: z
      .strictObject({ audPerKWh: positivePrice, treatment: z.literal('excluded') })
      .nullable(),
    retailer: observedRetailer,
    government: z.tuple([]),
  })
  .refine(
    ({ annualBlocks, purchases, greenPower }) => {
      if (!purchases) return true
      if (!annualBlocks || !greenPower || !equalAnnualPrice(annualBlocks)) return false
      return purchases.peak === annualBlocks.firstAUDPerKWh && purchases.unit === annualBlocks.unit
    },
    { when: ({ issues }) => issues.length === 0 },
  )
export type AglStandingTerms = Omit<z.infer<typeof aglStanding>, keyof z.infer<typeof identity>> &
  Pick<z.infer<typeof aglStanding>, 'endpoint' | 'planId' | 'lastUpdated'>

// The three Battery Earner revisions share general hours. A separate
// circuit is evidence for the household to check, never a refill source.
export const eveningHours = z.strictObject({ from: z.literal('17:00'), until: z.literal('21:00') })
export const originPurchases = purchases
  .extend({ peakWindow: eveningHours })
  .refine(
    (p) =>
      p.unit === 'KWH' &&
      p.midday === p.shoulder &&
      p.shoulder === p.midnightTo6 &&
      priceUnits(p.peak)! > priceUnits(p.midday)! &&
      priceUnits(p.midday)! > 0n,
    { when: ({ issues }) => issues.length === 0 },
  )
const circuit = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('flat'), supplyAUD: price, audPerKWh: price }),
  z.strictObject({
    kind: z.literal('timed'),
    applies: dates,
    supplyAUD: price,
    daytime: z.strictObject({
      from: z.literal('09:30'),
      until: z.literal('16:30'),
      audPerKWh: price,
    }),
    overnight: z.strictObject({
      from: z.literal('23:30'),
      until: z.literal('06:30'),
      audPerKWh: price,
    }),
    outsideAUDPerKWh: price,
  }),
])
export const origin = identity
  .extend({
    family: z.literal('origin'),
    endpoint: z.literal('origin'),
    controlledLoad: z.boolean(),
    circuit: circuit.nullable(),
    meterTypes: z.tuple([z.literal('Type 4'), z.literal('Type 4a')]),
    inverterOrExportLimitKW: quantity,
    government: z.tuple([]),
    fairUseExampleKWh: z.null(),
    purchases: originPurchases.nullable(),
    retailer: z.strictObject({
      basis: z.literal('timed'),
      pricing: z.literal('single-per-window'),
      outsideAUDPerKWh: price.nullable(),
      evening: eveningHours.extend({ audPerKWh: price.nullable() }).nullable(),
    }),
  })
  .refine((v) => v.controlledLoad || !v.circuit)
export type OriginVersion = z.infer<typeof origin>
export type OriginTerms = Omit<OriginVersion, keyof z.infer<typeof identity>>

// Independent dated examples only. Keep the EME weekend tier separate
// from every all-week purchase schedule and from controlled load.
const dated = identity.extend({
  purchases: z.null(),
  fairUseExampleKWh: z.null(),
  retailer,
  government: fixed.shape.government,
  controlledLoad: z.boolean(),
})
const chargingTier = z.strictObject({
  circuit: z.literal('general'),
  period: z.literal('P1D'),
  firstAUDPerKWh: price.regex(/^0+(?:\.0+)?$/),
  excessAUDPerKWh: positivePrice.nullable(),
  assumption: z.literal('shared-daily-house-first').nullable(),
})
function supportedTier(
  w: Pick<z.infer<typeof chargingTier>, 'assumption' | 'excessAUDPerKWh'> & {
    listedDailyKWh: number | null
  },
) {
  return !w.assumption || (w.listedDailyKWh !== null && w.excessAUDPerKWh !== null)
}
export const radian = dated.extend({
  family: z.literal('radian'),
  endpoint: z.literal('radian'),
  meterTypes: z.tuple([z.literal('Type 4')]),
  freeWindow: chargingTier
    .extend({
      clock: z.literal('LOCAL'),
      season: z.strictObject({ from: z.literal('08-01'), through: z.literal('07-31') }),
      days: z.tuple([z.literal('SAT'), z.literal('SUN')]),
      from: z.literal('10:00'),
      until: z.literal('16:00'),
      listedDailyKWh: quantity.nullable(),
    })
    .refine(supportedTier),
})
export type RadianVersion = z.infer<typeof radian>

// A reviewed noon window carries its own access checks and source identity.
// No family label or permission is inferred from the endpoint name.
export const dailyEndpoint = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
const allWeek = z.tuple([
  z.literal('MON'),
  z.literal('TUE'),
  z.literal('WED'),
  z.literal('THU'),
  z.literal('FRI'),
  z.literal('SAT'),
  z.literal('SUN'),
])
// Amber standing offer exception in audit/sapn/solar-sharer.md. Keep
// the listed billing interval distinct from the retailer clarification.
const fixedOfferReview = z
  .strictObject({
    marketExposure: z.literal(false),
    smartShift: z.literal(false),
    retailerApp: z.literal(false),
    subscription: z.literal(false),
    optIn: z.literal('required'),
    listedBilling: z.literal('P1M'),
    retailerBilling: z.literal('quarterly'),
  })
  .nullable()
  .optional()

// Keep disputed incentive times visible alongside the noon listing.
// An unverified incentive supplies no alternative hours.
const dailyHoursHold = z
  .discriminatedUnion('reason', [
    z.strictObject({
      reason: z.literal('conflicting-hours'),
      incentiveFrom: z.enum(['11:00', '23:00']),
      incentiveUntil: z.literal('14:00'),
    }),
    z.strictObject({ reason: z.literal('unverified-hours') }),
  ])
  .nullable()

const dailyFacts = dated.extend({
  family: z.literal('daily-24kWh'),
  endpoint: dailyEndpoint,
  offerType: z.enum(['STANDING', 'MARKET']),
  meterTypes: z.array(z.string()),
  // Null keeps the published window for a physical example pending review.
  fixedOffer: fixedOfferReview,
  controlledLoadBlocks: z.int().nonnegative(),
  controlledLoadDates: dates.optional(),
  freeWindow: chargingTier
    .extend({
      period: z.enum(['P1D', 'P1Y']),
      // An annual block is never a published daily allowance.
      listedBlockKWh: z.literal(24).optional(),
      reviewedSolarSharer: z.boolean().optional(),
      reviewedMarketTerms: z.boolean().optional(),
      // A reviewed reference to another band is separate from an inline tier.
      namedExcess: z
        .strictObject({
          band: z.literal('Solar Soak'),
          audPerKWh: price,
        })
        .nullable()
        .optional(),
      clock: z.enum(['LOCAL', 'AEST']),
      season: z.strictObject({ from: z.string(), through: z.string() }),
      days: allWeek,
      hoursHold: dailyHoursHold,
      from: z.literal('12:00'),
      until: z.literal('15:00'),
      listedDailyKWh: z.literal(24).nullable(),
    })
    .refine(supportedTier),
})
export type DailyVersion = z.infer<typeof dailyFacts>
export const daily = dailyFacts.refine((v) => {
  if (v.fixedOffer === undefined) return true
  const r = v.retailer
  if (v.government.length) return false
  return v.fixedOffer
    ? r.basis === 'listed' && r.audPerKWh === '0.00' && r.applies === null
    : r.basis === 'unresolved' && r.reason === 'unsupported-retailer'
})
export type ChargingVersion = RadianVersion | DailyVersion

// Two complementary daily rates for one export sensitivity. The EV import
// allowance gives no evidence about the volume eligible to earn a credit.
export const evMaxFields = z.strictObject({
  family: z.literal('evmax'),
  endpoint: z.literal('covau'),
  controlledLoad: z.literal(false),
  meterTypes: z.tuple([z.literal('Type 4'), z.literal('Type 4a')]),
  purchases: z.null(),
  fairUseExampleKWh: z.null(),
  government: z.tuple([]),
  retailer: z.strictObject({
    basis: z.literal('timed'),
    clock: z.literal('AEST'),
    period: z.literal('P1D'),
    days: allWeek,
    applies: dates.nullable(),
    from: z.literal('16:00'),
    until: z.literal('23:00'),
    audPerKWh: price.nullable(),
    outsideAUDPerKWh: z.literal('0.00').nullable(),
  }),
})
export const evMax = identity.extend(evMaxFields.shape)
// The late zero is a single listed hour. It cannot supply the missing
// midnight to 16:00 rate or establish a daily export allowance.
export const easyEV = identity.extend({
  family: z.literal('easyev'),
  endpoint: z.literal('globird'),
  offerType: z.literal('MARKET'),
  effectiveTo: z.null(),
  controlledLoad: z.boolean(),
  meterTypes: z.tuple([z.literal('Type 4')]),
  requires: z.tuple([z.literal('smart-meter'), z.literal('ev-at-home')]),
  purchases: z.null(),
  fairUseExampleKWh: z.null(),
  government: z.tuple([]),
  retailer: z.strictObject({
    basis: z.literal('timed'),
    clock: z.literal('LOCAL'),
    period: z.literal('P1Y'),
    days: allWeek,
    applies: z.literal('revision'),
    from: z.literal('16:00'),
    until: z.literal('23:00'),
    audPerKWh: price.nullable(),
    listedOutside: z.strictObject({
      from: z.literal('23:00'),
      until: z.literal('24:00'),
      audPerKWh: z.literal('0.00').nullable(),
    }),
    gapMinutes: z.literal(960),
    outsideAUDPerKWh: z.null(),
  }),
})
export type SurplusVersion = z.infer<typeof evMax> | z.infer<typeof easyEV>

// A residential listing can still be restricted to home businesses.
// The shorter meter lists belong to specific revisions, not a new season.
const timerBand = z.strictObject({
  period: z.literal('P1D'),
  listedBlockKWh: z.literal(24),
  firstAUDPerKWh: z.literal('0.00'),
  excessAUDPerKWh: positivePrice,
})
export const seasonalTimer = dated
  .extend({
    family: z.literal('seasonal-timer'),
    endpoint: z.literal('engie'),
    offerType: z.literal('STANDING'),
    homeBusinessOnly: z.literal(true).optional(),
    effectiveTo: z.null(),
    supplyAUD: z.null(),
    meterTypes: z.union([
      z.tuple([z.literal('Type 4'), z.literal('Type 4a')]),
      z.tuple([
        z.literal('Type 4'),
        z.literal('Type 4a'),
        z.literal('Type 5'),
        z.literal('Type 6'),
      ]),
    ]),
    timedControlledLoadBlocks: z.union([z.literal(0), z.literal(3)]),
    listedClock: z.literal('AEST'),
    listedWindows: z.tuple([
      timerBand.extend({
        season: z.strictObject({ from: z.literal('10-01'), through: z.literal('04-30') }),
        from: z.literal('11:00'),
        until: z.literal('15:00'),
      }),
      timerBand.extend({
        season: z.strictObject({ from: z.literal('05-01'), through: z.literal('09-30') }),
        from: z.literal('12:00'),
        until: z.literal('16:00'),
      }),
    ]),
  })
  .refine((v) => v.controlledLoad === Boolean(v.timedControlledLoadBlocks))
export type TimerVersion = z.infer<typeof seasonalTimer>
// A dated market offer can answer both questions independently. Only one
// reference has an exact hours hold, even though the listings share a title.
const linked = identity.extend({
  family: z.literal('linked-sale'),
  offerType: z.literal('MARKET'),
  effectiveTo: z.null(),
  controlledLoad: z.boolean(),
  controlledLoadBlocks: z.union([z.literal(0), z.literal(1), z.literal(3)]),
  meterTypes: z.tuple([z.literal('Type 4'), z.literal('Type 4a')]),
  purchases: z.null(),
  fairUseExampleKWh: z.null(),
  government: z.tuple([]),
})
const linkedWindow = z.strictObject({
  clock: z.literal('LOCAL'),
  days: allWeek,
  until: z.literal('15:00'),
  firstAUDPerKWh: z.literal('0.00'),
})
const linkedFeed = z.strictObject({
  basis: z.literal('timed'),
  clock: z.literal('LOCAL'),
  days: allWeek,
  until: z.literal('21:00'),
  period: z.literal('P1Y'),
})
export const linkedSale = z
  .discriminatedUnion('endpoint', [
    linked.extend({
      endpoint: z.literal('agl'),
      inverterOrExportLimitKVAPerPhase: quantity,
      freeWindow: linkedWindow.extend({
        from: z.literal('12:00'),
        period: z.literal('P1D'),
        listedBlockKWh: quantity,
        excessAUDPerKWh: positivePrice,
        hoursHold: z
          .strictObject({
            reason: z.literal('conflicting-hours'),
            productFrom: z.literal('11:00'),
            productUntil: z.literal('14:00'),
          })
          .nullable(),
      }),
      retailer: linkedFeed.extend({
        from: z.literal('17:00'),
        // Linked sales only sample 12 June. No credit outside its dates.
        applies: dates.refine((d) => d.from <= '2027-06-12' && d.through >= '2027-06-12'),
        audPerKWh: price.nullable(),
        outsideAUDPerKWh: z.literal('0.00').nullable(),
      }),
    }),
    linked.extend({
      endpoint: z.literal('origin'),
      freeWindow: linkedWindow.extend({
        from: z.literal('11:00'),
        period: z.literal('P1Y'),
        listedBlockKWh: z.null(),
        reviewedDailyKWh: quantity,
        namedExcess: z.strictObject({
          band: z.literal('Overnight'),
          audPerKWh: positivePrice,
        }),
        hoursHold: z.null(),
      }),
      retailer: linkedFeed.extend({
        from: z.literal('18:00'),
        applies: z.literal('revision'),
        audPerKWh: price.nullable(),
        listedOutsideAUDPerKWh: price,
        describedOutsideAndExcessAUDPerKWh: price,
        outsideAUDPerKWh: z.null(),
        billingPeriodAverageKWhPerDay: z.literal(10),
      }),
    }),
  ])
  .refine((v) => v.controlledLoad === Boolean(v.controlledLoadBlocks))
  .refine(
    (v) =>
      v.endpoint === 'agl' ||
      priceUnits(v.retailer.listedOutsideAUDPerKWh) !==
        priceUnits(v.retailer.describedOutsideAndExcessAUDPerKWh),
    { when: ({ issues }) => issues.length === 0 },
  )
export type LinkedVersion = z.infer<typeof linkedSale>

// These reviews support a sale comparison even when access is blocked. They cannot establish
// a free refill or a purchase price.
const flowSaleFacts = identity.extend({
  family: z.literal('flow-sale'),
  endpoint: z.literal('flow-power'),
  offerType: z.literal('MARKET'),
  product: z.enum(['happy-hour', 'happy-hour-ev', 'happy-hour-plus', '4free', '4free-ev']),
  effectiveTo: instant,
  usage: z.enum(['TIME_OF_USE', 'SINGLE_RATE']),
  meterTypes: z.tuple([z.enum(['Type 0', 'Type 4'])]),
  requires: z.array(z.enum(['solar', 'battery', 'smart-meter', 'ev', 'existing-customer'])),
  joinBy: z.iso.date().nullable(),
  controlledLoad: z.literal(false),
  fairUseExampleKWh: z.null(),
  purchases: z.null(),
  government: z.tuple([]),
  importBasis: z.enum(['adjusted', 'unresolved']),
  freeWindow: z
    .strictObject({
      from: z.literal('11:00'),
      until: z.literal('15:00'),
      hourlyKWh: quantity,
      totalKWh: quantity,
      hourlyCarry: z.literal(false),
      status: z.literal('unverified'),
    })
    .nullable(),
  retailer: z.strictObject({
    basis: z.literal('timed'),
    clock: z.literal('LOCAL'),
    days: allWeek,
    from: z.literal('17:30'),
    until: z.literal('21:30'),
    firstPeriod: z.literal('P1D'),
    tailPeriod: z.enum(['P1D', 'P1Y']),
    outsidePeriod: z.enum(['P1D', 'P1Y']),
    firstKWh: z.literal(15),
    firstAUDPerKWh: price.nullable(),
    tailAUDPerKWh: price.nullable(),
    outsideAUDPerKWh: z.literal('0.00').nullable(),
    dailyOrder: z.literal('volume-first'),
  }),
})

type SaleFacts = z.infer<typeof flowSaleFacts>

// An EV sale has independent equipment requirements. A standard Type 0
// listing cannot establish a household's meter or a fixed purchase price.
function saleEquipment(offer: SaleFacts) {
  const vehicle = offer.product.endsWith('-ev')
  const closed = offer.product === 'happy-hour' || offer.product === 'happy-hour-ev'
  const access = vehicle ? ['solar', 'battery', 'smart-meter', 'ev'] : []
  if (closed) access.push('existing-customer')
  return (
    offer.requires.length === access.length &&
    access.every((item, i) => offer.requires[i] === item) &&
    offer.meterTypes[0] === (vehicle ? 'Type 4' : 'Type 0') &&
    offer.importBasis === (vehicle ? 'adjusted' : 'unresolved')
  )
}

function saleSchedule(offer: SaleFacts) {
  const four = offer.product === '4free' || offer.product === '4free-ev'
  const period = four || offer.product === 'happy-hour-ev' ? 'P1D' : 'P1Y'
  return (
    Boolean(offer.freeWindow) === four &&
    (!four || offer.usage === 'TIME_OF_USE') &&
    offer.retailer.tailPeriod === period &&
    offer.retailer.outsidePeriod === period
  )
}

export const flowSale = flowSaleFacts
  .refine(saleEquipment)
  .refine(saleSchedule)
  .refine((v) => Boolean(v.joinBy) === (v.product === 'happy-hour-plus'))
  .refine((v) => !v.joinBy || Date.parse(v.joinBy) < Date.parse(v.effectiveTo))
export type FlowSaleVersion = z.infer<typeof flowSale>

export type DatedVersion =
  | FlowSaleVersion
  | LinkedVersion
  | ChargingVersion
  | SurplusVersion
  | TimerVersion

// These general-use bands describe a subscription. Never let a selected
// revision enter the independent charging or recurring purchase models.
export const subscription = identity
  .extend({
    family: z.literal('managed-subscription'),
    endpoint: z.literal('engie'),
    offerType: z.literal('MARKET'),
    effectiveTo: z.null(),
    controlledLoad: z.boolean(),
    timedControlledLoadBlocks: z.union([z.literal(0), z.literal(3)]),
    meterTypes: z.tuple([z.literal('Type 4'), z.literal('Type 4a')]),
    requires,
    listedClock: z.literal('AEST'),
    listedZeroBands: z.literal(3),
    government: z.tuple([]),
    fairUseExampleKWh: z.null(),
    purchases: z.null(),
    supplyAUD: positivePrice,
    retailer: z.strictObject({
      basis: z.literal('listed'),
      audPerKWh: z.literal('0.00'),
      applies: z.null(),
    }),
    subscription: z.strictObject({
      feePeriod: z.literal('weekly'),
      gridAllowance: z.literal('monthly'),
      includesVppCharging: z.literal(true),
      carryForward: z.literal('until-anniversary'),
      fairUseBufferPercent: z.int().min(0).max(100),
    }),
    vpp: z.strictObject({
      participation: z.literal('required'),
      retailerControl: z.literal('required'),
      retailerActions: z.tuple([z.literal('grid-charge'), z.literal('pause'), z.literal('export')]),
      backupReserve: z.literal('confirm-for-system'),
      selfScheduling: z.literal(false),
    }),
  })
  .refine((v) => v.controlledLoad === Boolean(v.timedControlledLoadBlocks))
export type SubscriptionVersion = z.infer<typeof subscription>

// One supplementary quote, with no archive identity, availability dates or
// circuit evidence. Only the supplied hours and prices belong to this key.
export const referenceKey = z.union([digest, z.literal('agl-battery-rewards-5000')])
const quote = z
  .strictObject({
    key: referenceKey,
    family: z.literal('agl-rewards'),
    source: z.literal('supplementary-quote'),
    postcode: z.literal('5000'),
    distributor: z.literal('SA Power Networks'),
    usage: z.literal('TIME_OF_USE'),
    requires: z.tuple([z.literal('battery'), z.literal('digital-meter')]),
    purchaseGST: z.literal('included'),
    supplyAUD: price.nullable(),
    purchases: z
      .strictObject({
        unit: z.literal('KWH'),
        peak: price,
        morningPeak: z.strictObject({ from: z.literal('06:00'), until: z.literal('10:00') }),
        peakWindow: z.strictObject({ from: z.literal('15:00'), until: z.literal('01:00') }),
        oneTo6: price,
        midday: price,
        refillWindow: z.strictObject({ from: z.literal('10:00'), until: z.literal('15:00') }),
      })
      .nullable(),
    retailer: z.strictObject({
      basis: z.literal('timed'),
      pricing: z.literal('single-per-window'),
      outsideAUDPerKWh: price.nullable(),
      evening: eveningHours.extend({ audPerKWh: price.nullable() }).nullable(),
    }),
    inverterOrExportLimitKVAPerPhase: quantity,
    vpp: z.strictObject({ enrolment: z.literal('separate'), selfScheduling: z.literal(true) }),
  })
  .refine(
    ({ purchases: p }) =>
      !p ||
      (priceUnits(p.peak)! > priceUnits(p.oneTo6)! &&
        priceUnits(p.oneTo6)! > priceUnits(p.midday)! &&
        priceUnits(p.midday)! > 0n),
    { when: ({ issues }) => issues.length === 0 },
  )
export type Quote = z.infer<typeof quote>

// Family validation precedes the effective-date and release checks.
const version = z
  .union([
    fixed,
    adjusted,
    zerohero,
    four4free,
    solarmax,
    dodo,
    aglStanding,
    origin,
    radian,
    daily,
    evMax,
    easyEV,
    linkedSale,
    flowSale,
    seasonalTimer,
    subscription,
  ])
  .refine((v) => v.endpoint !== 'amber' || v.family === 'daily-24kWh')
  .refine((v) => v.effectiveTo === null || Date.parse(v.effectiveFrom) < Date.parse(v.effectiveTo))
export type AdjustedVersion = z.infer<typeof adjusted>
export type AdjustedTerms = Omit<AdjustedVersion, keyof z.infer<typeof identity>>
export const release = { schema: 'home-39', rulesId: 'adelaide-39', version: 39 } as const
export const adelaideTerms = z
  .strictObject({
    schema: z.literal(release.schema),
    rulesId: z.literal(release.rulesId),
    catalogueId: digest,
    observedAt: instant,
    postcode: z.literal('5000'),
    distributor: z.literal('SA Power Networks'),
    versions: z.array(version),
    quote: quote.nullable(),
  })
  .refine(({ versions, quote }) => versions.length > 0 || quote !== null, 'Empty catalogue')
  .refine(({ versions }) => {
    const keys = new Set(versions.map((v) => v.key))
    const revisions = new Set(versions.map((v) => [v.endpoint, v.planId, v.lastUpdated].join('/')))
    return keys.size === versions.length && revisions.size === versions.length
  }, 'Duplicate catalogue revision')
/** Supported regional shapes before checking the exact release evidence. */
export type Catalogue = z.infer<typeof adelaideTerms>
export type Version = z.infer<typeof version>
export type SeasonalVersion = Exclude<Version, DatedVersion | SubscriptionVersion>
export type Offer = SeasonalVersion | Quote
