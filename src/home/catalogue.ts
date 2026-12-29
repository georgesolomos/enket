import { z } from 'zod'
import { adjustedAccess, flowSaleReview, isFlowSaleId } from './access.ts'
import { dailyRevision } from './pilot-daily.ts'
import { priceUnits } from '../billing/money.ts'

export const instant = z.iso.datetime({ offset: true })
export const price = z.string().regex(/^\d+(?:\.\d{1,18})?$/)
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
const listedVpp = z.strictObject({
  participation: z.enum(['not-indicated', 'optional', 'assumed-required']),
})
const fixed = identity
  .extend({
    family: z.enum(['free4', 'anytime']),
    vpp: listedVpp,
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
      return !controlledLoad && fairUseExampleKWh === null && (!p || flat(p))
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
  .refine((v) => {
    const access = adjustedAccess(v)
    return (
      v.endpoint === 'flow-power' &&
      access !== undefined &&
      v.requires.length === access.length &&
      access.every((item, i) => v.requires[i] === item) &&
      (v.family === 'flow-4free'
        ? v.freeWindow !== 'none'
        : v.freeWindow === null || v.freeWindow === 'none')
    )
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
// FOUR4FREE can serve a home without solar or storage. The separate circuit cannot supply a
// general-use battery refill.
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

/**
 * Select the reviewed SA standing revision for the requested circuit. The builder also
 * checks the captured bytes before applying its allowance.
 */
export function dodoRevision(controlledLoad: boolean) {
  return controlledLoad
    ? {
        planId: 'DOD1212809SRE1@EME',
        lastUpdated: '2026-10-20T02:44:24.439Z',
        effectiveFrom: '2026-10-20T00:00:00.000Z',
      }
    : {
        planId: 'DOD1110329SRE1@EME',
        lastUpdated: '2026-06-30T14:07:35.996Z',
        effectiveFrom: '2026-07-01T00:00:00.000Z',
      }
}
const dodo = identity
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
        listedDailyKWh: z.literal(24).nullable(),
        reviewedSolarSharer: z.boolean(),
        excessAUDPerKWh: price.nullable(),
      })
      .nullable(),
    retailer: observedRetailer,
    government: z.tuple([]),
    creditLimits: z.strictObject({ panelsKW: z.literal(10), inverterKW: z.literal(10) }).nullable(),
  })
  .refine((v) => {
    const { purchases: p, freeWindow: w, controlledLoad } = v
    const revision = dodoRevision(controlledLoad)
    if (
      v.planId !== revision.planId ||
      v.lastUpdated !== revision.lastUpdated ||
      v.effectiveFrom !== revision.effectiveFrom ||
      v.effectiveTo !== null
    )
      return false
    if (!p || !w) return p === null && w === null
    if (controlledLoad) return w.listedDailyKWh === null && w.excessAUDPerKWh === null
    return (
      (!w.reviewedSolarSharer || (w.listedDailyKWh === 24 && w.excessAUDPerKWh !== null)) &&
      (w.excessAUDPerKWh === null || w.excessAUDPerKWh === p.shoulder)
    )
  })
export type DodoTerms = Omit<z.infer<typeof dodo>, keyof z.infer<typeof identity>>

// Repeating days have no annual meter counter. A single price can represent
// both blocks only when they agree at full source precision.
export const annualBlocks = z.strictObject({
  firstKWh: z.literal(4000),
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
export const aglStandingRevision = z.object({
  endpoint: z.literal('agl'),
  planId: z.literal('AGL15385SRE34@EME'),
  lastUpdated: z.literal('2026-12-09T01:02:51.843Z'),
})
export const aglMeters = z.tuple([
  z.literal('Type 4'),
  z.literal('Type 4a'),
  z.literal('Type 5'),
  z.literal('Type 6'),
])
const aglStanding = identity
  .extend({
    family: z.literal('agl-standing'),
    ...aglStandingRevision.shape,
    controlledLoad: z.literal(false),
    meterTypes: aglMeters,
    fairUseExampleKWh: z.null(),
    annualBlocks: annualBlocks.nullable(),
    purchases: purchases.refine(flat).nullable(),
    greenPower: z
      .strictObject({ audPerKWh: z.literal('0.011'), treatment: z.literal('excluded') })
      .nullable(),
    retailer: observedRetailer,
    government: z.tuple([]),
  })
  .refine(
    ({ annualBlocks: b, purchases: p, greenPower }) =>
      !p ||
      (!!b &&
        !!greenPower &&
        equalAnnualPrice(b) &&
        p.peak === b.firstAUDPerKWh &&
        p.unit === b.unit),
    { when: ({ issues }) => issues.length === 0 },
  )
export type AglStandingTerms = Omit<z.infer<typeof aglStanding>, keyof z.infer<typeof identity>> &
  z.infer<typeof aglStandingRevision>

// The three Battery Earner revisions share general hours. A separate
// circuit is evidence for the household to check, never a refill source.
const eveningHours = z.strictObject({ from: z.literal('17:00'), until: z.literal('21:00') })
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
export const originRevisions = [
  { planId: 'ORI1214874MRE1@EME', lastUpdated: '2026-10-27T02:32:35.800Z', kind: 'general' },
  { planId: 'ORI1206310MRE1@EME', lastUpdated: '2026-10-27T02:32:35.846Z', kind: 'flat' },
  { planId: 'ORI1214875MRE1@EME', lastUpdated: '2026-10-27T02:32:35.766Z', kind: 'timed' },
] as const
const origin = identity
  .extend({
    family: z.literal('origin'),
    endpoint: z.literal('origin'),
    controlledLoad: z.boolean(),
    circuit: circuit.nullable(),
    meterTypes: z.tuple([z.literal('Type 4'), z.literal('Type 4a')]),
    inverterOrExportLimitKW: z.literal(50),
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
  .refine((v) =>
    originRevisions.some(
      (r) =>
        r.planId === v.planId &&
        r.lastUpdated === v.lastUpdated &&
        v.controlledLoad === (r.kind !== 'general') &&
        (!v.circuit || v.circuit.kind === r.kind),
    ),
  )
export type OriginVersion = z.infer<typeof origin>
export type OriginTerms = Omit<OriginVersion, keyof z.infer<typeof identity>>

// Independent dated examples only. Keep the EME weekend tier separate
// from every all-week purchase schedule and from controlled load.
const radianRevisions = [
  { planId: 'IOR1219569MRE1@EME', lastUpdated: '2026-11-18T04:53:15.978Z', controlledLoad: false },
  { planId: 'IOR1219570MRE1@EME', lastUpdated: '2026-11-18T04:53:16.438Z', controlledLoad: true },
] as const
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
  excessAUDPerKWh: price.refine((p) => priceUnits(p)! > 0n).nullable(),
  assumption: z.literal('shared-daily-house-first').nullable(),
})
function supportedTier(
  w: Pick<z.infer<typeof chargingTier>, 'assumption' | 'excessAUDPerKWh'> & {
    listedDailyKWh: number | null
  },
) {
  return !w.assumption || (w.listedDailyKWh !== null && w.excessAUDPerKWh !== null)
}
const radian = dated
  .extend({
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
        listedDailyKWh: z.literal(15).nullable(),
      })
      .refine(supportedTier),
  })
  .refine((v) =>
    radianRevisions.some(
      (r) =>
        r.planId === v.planId &&
        r.lastUpdated === v.lastUpdated &&
        r.controlledLoad === v.controlledLoad,
    ),
  )
export type RadianVersion = z.infer<typeof radian>

export const dailyEndpoint = z.enum([
  '1st-energy',
  'agl',
  'alinta',
  'amber',
  'covau',
  'diamond',
  'energyaustralia',
  'flow-power',
  'future-x',
  'globird',
  'kogan',
  'lumo',
  'origin',
  'ovo-energy',
  'powershop',
  'red-energy',
  'sumo-power',
  'tango',
])
const allWeek = z.tuple([
  z.literal('MON'),
  z.literal('TUE'),
  z.literal('WED'),
  z.literal('THU'),
  z.literal('FRI'),
  z.literal('SAT'),
  z.literal('SUN'),
])
const dailyFacts = dated.extend({
  family: z.literal('daily-24kWh'),
  endpoint: dailyEndpoint,
  offerType: z.enum(['STANDING', 'MARKET']),
  meterTypes: z.array(z.string()),
  // Only the independently reviewed exception can replace the brand screen.
  // Null keeps the published window for a physical example pending review.
  fixedOffer: z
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
    .optional(),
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
      hoursHold: z
        .discriminatedUnion('reason', [
          z.strictObject({
            reason: z.literal('conflicting-hours'),
            incentiveFrom: z.enum(['11:00', '23:00']),
            incentiveUntil: z.literal('14:00'),
          }),
          z.strictObject({ reason: z.literal('unverified-hours') }),
        ])
        .nullable(),
      from: z.literal('12:00'),
      until: z.literal('15:00'),
      listedDailyKWh: z.literal(24).nullable(),
    })
    .refine(supportedTier),
})
export type DailyVersion = z.infer<typeof dailyFacts>
const daily = dailyFacts.refine((v) => {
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
    applies: dates.refine((d) => d.from >= '2026-07-01' && d.through <= '2030-06-30').nullable(),
    from: z.literal('16:00'),
    until: z.literal('23:00'),
    audPerKWh: z.literal('0.02').nullable(),
    outsideAUDPerKWh: z.literal('0.00').nullable(),
  }),
})
const evMax = identity
  .extend(evMaxFields.shape)
  .refine(
    (v) =>
      v.planId === 'COV1117615MRE3@EME' &&
      v.lastUpdated === '2026-09-30T14:08:00.190Z' &&
      v.effectiveFrom === '2026-10-01T00:00:00.000Z',
  )
// The late zero is a single listed hour. It cannot supply the missing
// midnight to 16:00 rate or establish a daily export allowance.
const easyEVRevisions = [
  { planId: 'GLO1221660MRE1@EME', lastUpdated: '2026-11-29T14:05:28.705Z', controlledLoad: false },
  { planId: 'GLO1221661MRE1@EME', lastUpdated: '2026-11-29T14:05:28.708Z', controlledLoad: true },
]
export const easyEV = identity
  .extend({
    family: z.literal('easyev'),
    endpoint: z.literal('globird'),
    offerType: z.literal('MARKET'),
    effectiveFrom: z.literal('2026-11-30T00:00:00.000Z'),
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
      audPerKWh: z.literal('0.02').nullable(),
      listedOutside: z.strictObject({
        from: z.literal('23:00'),
        until: z.literal('24:00'),
        audPerKWh: z.literal('0.00').nullable(),
      }),
      gapMinutes: z.literal(960),
      outsideAUDPerKWh: z.null(),
    }),
  })
  .refine((v) =>
    easyEVRevisions.some(
      (r) =>
        r.planId === v.planId &&
        r.lastUpdated === v.lastUpdated &&
        r.controlledLoad === v.controlledLoad,
    ),
  )
export type SurplusVersion = z.infer<typeof evMax> | z.infer<typeof easyEV>

// A residential listing can still be restricted to home businesses.
// The shorter meter lists belong to specific revisions, not a new season.
const timerRevisions = [
  ['ENG1118352SRE2@EME', '2026-07-01T23:13:19.116Z', '2026-07-02', 0, 4, false],
  ['ENG1118351SRE2@EME', '2026-07-01T23:13:19.027Z', '2026-07-02', 3, 4, false],
  ['ENG1118353SRE1@EME', '2026-06-30T14:07:36.481Z', '2026-07-01', 0, 2, false],
  ['ENG1118354SRE1@EME', '2026-06-30T14:07:35.487Z', '2026-07-01', 3, 2, false],
  ['ENG1118355SRE3@EME', '2026-09-21T06:29:48.236Z', '2026-09-21', 0, 4, true],
  ['ENG1118356SRE3@EME', '2026-09-21T06:29:48.046Z', '2026-09-21', 3, 4, true],
  ['ENG1118357SRE2@EME', '2026-09-21T06:29:48.338Z', '2026-09-21', 0, 2, true],
  ['ENG1118358SRE2@EME', '2026-09-21T06:29:48.340Z', '2026-09-21', 3, 2, true],
] as const
const timerBand = z.strictObject({
  period: z.literal('P1D'),
  listedBlockKWh: z.literal(24),
  firstAUDPerKWh: z.literal('0.00'),
  excessAUDPerKWh: z.literal('0.1787'),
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
  .refine((v) =>
    timerRevisions.some(
      ([id, updated, start, blocks, meters, business]) =>
        id === v.planId &&
        updated === v.lastUpdated &&
        v.effectiveFrom === start + 'T00:00:00.000Z' &&
        v.meterTypes.length === meters &&
        Boolean(v.homeBusinessOnly) === business &&
        blocks === v.timedControlledLoadBlocks &&
        v.controlledLoad === Boolean(blocks),
    ),
  )
export type TimerVersion = z.infer<typeof seasonalTimer>
// A dated market offer can answer both questions independently. Only one
// reference has an exact hours hold, even though the listings share a title.
const linkedRevisions = [
  {
    endpoint: 'agl',
    planId: 'AGL1175228MRE2@EME',
    lastUpdated: '2026-12-09T04:45:24.881Z',
    start: '2026-12-09',
    blocks: 0,
    conflict: true,
  },
  {
    endpoint: 'agl',
    planId: 'AGL1175233MRE2@EME',
    lastUpdated: '2026-12-09T04:45:16.513Z',
    start: '2026-12-09',
    blocks: 3,
    conflict: false,
  },
  {
    endpoint: 'agl',
    planId: 'AGL1175234MRE3@EME',
    lastUpdated: '2026-12-09T04:45:16.263Z',
    start: '2026-12-09',
    blocks: 1,
    conflict: false,
  },
  {
    endpoint: 'origin',
    planId: 'ORI1202136MRE1@EME',
    lastUpdated: '2026-10-02T05:24:00.017Z',
    start: '2026-10-02',
    blocks: 0,
    conflict: false,
  },
  {
    endpoint: 'origin',
    planId: 'ORI1202137MRE2@EME',
    lastUpdated: '2026-10-27T02:10:50.030Z',
    start: '2026-10-27',
    blocks: 1,
    conflict: false,
  },
]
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
      inverterOrExportLimitKVAPerPhase: z.literal(10),
      freeWindow: linkedWindow.extend({
        from: z.literal('12:00'),
        period: z.literal('P1D'),
        listedBlockKWh: z.literal(24),
        excessAUDPerKWh: z.literal('0.1787'),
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
        applies: z.strictObject({
          from: z.literal('2026-10-01'),
          through: z.literal('9999-12-31'),
        }),
        audPerKWh: z.literal('0.15').nullable(),
        outsideAUDPerKWh: z.literal('0.00').nullable(),
      }),
    }),
    linked.extend({
      endpoint: z.literal('origin'),
      freeWindow: linkedWindow.extend({
        from: z.literal('11:00'),
        period: z.literal('P1Y'),
        listedBlockKWh: z.null(),
        reviewedDailyKWh: z.literal(28),
        namedExcess: z.strictObject({
          band: z.literal('Overnight'),
          audPerKWh: z.literal('0.4627273'),
        }),
        hoursHold: z.null(),
      }),
      retailer: linkedFeed.extend({
        from: z.literal('18:00'),
        applies: z.literal('revision'),
        audPerKWh: z.literal('0.11').nullable(),
        listedOutsideAUDPerKWh: z.literal('0.02'),
        describedOutsideAndExcessAUDPerKWh: z.literal('0.03'),
        outsideAUDPerKWh: z.null(),
        billingPeriodAverageKWhPerDay: z.literal(10),
      }),
    }),
  ])
  .refine((v) =>
    linkedRevisions.some(
      (r) =>
        v.endpoint === r.endpoint &&
        v.planId === r.planId &&
        v.lastUpdated === r.lastUpdated &&
        v.effectiveFrom === r.start + 'T00:00:00.000Z' &&
        v.controlledLoadBlocks === r.blocks &&
        v.controlledLoad === Boolean(r.blocks) &&
        Boolean(v.freeWindow.hoursHold) === r.conflict,
    ),
  )
export type LinkedVersion = z.infer<typeof linkedSale>

// These reviews support a sale comparison even when access is blocked. They cannot establish
// a free refill or a purchase price.
const flowSaleFacts = identity.extend({
  family: z.literal('flow-sale'),
  endpoint: z.literal('flow-power'),
  offerType: z.literal('MARKET'),
  product: z.enum(['happy-hour', 'happy-hour-ev', 'happy-hour-plus', '4free', '4free-ev']),
  effectiveTo: z.literal('2027-07-31T00:00:00.000Z'),
  usage: z.enum(['TIME_OF_USE', 'SINGLE_RATE']),
  meterTypes: z.tuple([z.enum(['Type 0', 'Type 4'])]),
  requires: z.array(z.enum(['solar', 'battery', 'smart-meter', 'ev', 'existing-customer'])),
  joinBy: z.literal('2026-12-31').nullable(),
  controlledLoad: z.literal(false),
  fairUseExampleKWh: z.null(),
  purchases: z.null(),
  government: z.tuple([]),
  importBasis: z.enum(['adjusted', 'unresolved']),
  freeWindow: z
    .strictObject({
      from: z.literal('11:00'),
      until: z.literal('15:00'),
      hourlyKWh: z.literal(8),
      totalKWh: z.literal(32),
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

type FlowSaleFacts = z.infer<typeof flowSaleFacts>
type FlowReview = NonNullable<ReturnType<typeof flowSaleReview>>

function matchesSaleAccess(offer: FlowSaleFacts, review: FlowReview) {
  let access: readonly string[] | undefined = review.closed ? ['existing-customer'] : []
  if (review.vehicle) {
    const family = review.four ? 'flow-4free' : 'happy-hour'
    access = adjustedAccess({ ...offer, family })
  }
  return (
    access !== undefined &&
    access.length === offer.requires.length &&
    access.every((item, index) => offer.requires[index] === item)
  )
}

function matchesSalePrices(retailer: FlowSaleFacts['retailer'], review: FlowReview) {
  return (
    retailer.tailPeriod === review.period &&
    retailer.outsidePeriod === review.period &&
    (retailer.firstAUDPerKWh === null || retailer.firstAUDPerKWh === review.first) &&
    (retailer.tailAUDPerKWh === null || retailer.tailAUDPerKWh === review.tail)
  )
}

export const flowSale = flowSaleFacts.refine((offer) => {
  const rule = flowSaleReview(offer)
  if (!rule) return false
  return (
    rule.usage === offer.usage &&
    rule.product === offer.product &&
    offer.effectiveFrom === rule.start + 'T00:00:00.000Z' &&
    offer.joinBy === (rule.plus ? '2026-12-31' : null) &&
    offer.meterTypes[0] === (rule.vehicle ? 'Type 4' : 'Type 0') &&
    offer.importBasis === (rule.vehicle ? 'adjusted' : 'unresolved') &&
    Boolean(offer.freeWindow) === rule.four &&
    matchesSaleAccess(offer, rule) &&
    matchesSalePrices(offer.retailer, rule)
  )
})
export type FlowSaleVersion = z.infer<typeof flowSale>

export type DatedVersion =
  | FlowSaleVersion
  | LinkedVersion
  | ChargingVersion
  | SurplusVersion
  | TimerVersion

// These general-use bands describe a subscription. Never let a selected
// revision enter the independent charging or recurring purchase models.
const subscriptions = [
  { planId: 'ENG1230062MRE1@EME', lastUpdated: '2026-12-16T00:54:55.424Z', controlledLoad: false },
  { planId: 'ENG1230061MRE1@EME', lastUpdated: '2026-12-16T00:54:55.538Z', controlledLoad: true },
] as const
export const subscription = identity
  .extend({
    family: z.literal('managed-subscription'),
    endpoint: z.literal('engie'),
    offerType: z.literal('MARKET'),
    effectiveFrom: z.literal('2026-12-16T00:00:00.000Z'),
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
    supplyAUD: z.literal('3.8961'),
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
      fairUseBufferPercent: z.literal(20),
    }),
    vpp: z.strictObject({
      participation: z.literal('required'),
      retailerControl: z.literal('required'),
      retailerActions: z.tuple([z.literal('grid-charge'), z.literal('pause'), z.literal('export')]),
      backupReserve: z.literal('confirm-for-system'),
      selfScheduling: z.literal(false),
    }),
  })
  .refine((v) =>
    subscriptions.some(
      (r) =>
        r.planId === v.planId &&
        r.lastUpdated === v.lastUpdated &&
        r.controlledLoad === v.controlledLoad &&
        v.timedControlledLoadBlocks === (r.controlledLoad ? 3 : 0),
    ),
  )
export type SubscriptionVersion = z.infer<typeof subscription>

// One supplementary quote, with no archive identity, availability dates or
// circuit evidence. Only the supplied hours and prices belong to this key.
const quote = z.strictObject({
  key: z.literal('agl-battery-rewards-5000'),
  family: z.literal('agl-rewards'),
  source: z.literal('supplementary-quote'),
  postcode: z.literal('5000'),
  distributor: z.literal('SA Power Networks'),
  usage: z.literal('TIME_OF_USE'),
  requires: z.tuple([z.literal('battery'), z.literal('digital-meter')]),
  purchaseGST: z.literal('included'),
  supplyAUD: z.literal('1.74603').nullable(),
  purchases: z
    .strictObject({
      unit: z.literal('KWH'),
      peak: z.literal('0.48004'),
      morningPeak: z.strictObject({ from: z.literal('06:00'), until: z.literal('10:00') }),
      peakWindow: z.strictObject({ from: z.literal('15:00'), until: z.literal('01:00') }),
      oneTo6: z.literal('0.31207'),
      midday: z.literal('0.22055'),
      refillWindow: z.strictObject({ from: z.literal('10:00'), until: z.literal('15:00') }),
    })
    .nullable(),
  retailer: z.strictObject({
    basis: z.literal('timed'),
    pricing: z.literal('single-per-window'),
    outsideAUDPerKWh: z.literal('0.01').nullable(),
    evening: eveningHours.extend({ audPerKWh: z.literal('0.26').nullable() }).nullable(),
  }),
  inverterOrExportLimitKVAPerPhase: z.literal(10),
  vpp: z.strictObject({ enrolment: z.literal('separate'), selfScheduling: z.literal(true) }),
})
export type Quote = z.infer<typeof quote>
export const referenceKey = z.union([digest, quote.shape.key])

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
  .refine(
    (v) => v.family === 'managed-subscription' || !subscriptions.some((r) => r.planId === v.planId),
  )
  .refine((v) => v.family === 'seasonal-timer' || !timerRevisions.some(([id]) => id === v.planId))
  .refine((v) => v.family === 'easyev' || !easyEVRevisions.some((r) => r.planId === v.planId))
  .refine((v) => v.family === 'linked-sale' || !linkedRevisions.some((r) => r.planId === v.planId))
  .refine(
    (v) =>
      v.family === 'flow-sale' ||
      v.family === 'flow-4free' ||
      v.family === 'happy-hour' ||
      !isFlowSaleId(v.planId),
  )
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
  .refine(
    ({ versions }) =>
      new Set(versions.map((v) => v.key)).size === versions.length &&
      new Set(versions.map((v) => [v.endpoint, v.planId, v.lastUpdated].join('/'))).size ===
        versions.length,
    'Duplicate catalogue revision',
  )
export const catalogue = adelaideTerms.refine(({ versions }) =>
  versions.every((v) => v.family !== 'daily-24kWh' || dailyRevision(v)),
)
/** Trusted pilot release. In-date versions and the separate quote have independent keys. */
export type Catalogue = z.infer<typeof catalogue>
export type Version = z.infer<typeof version>
export type SeasonalVersion = Exclude<Version, DatedVersion | SubscriptionVersion>
export type Offer = SeasonalVersion | Quote
