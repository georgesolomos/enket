// Frozen home-39 membership. See audit/sapn/revisions.md for the
// historical selection and audit/sapn/study.md for the household scope.
// The independent private adapter checks the original bytes. Regional
// comparisons import only the shared terms, never these offer identities.
import { z } from 'zod'
import * as terms from './terms.ts'
import { adjustedAccess, flowSaleReview, isFlowSaleId } from './pilot-access.ts'
import { dailyRevision } from './pilot-daily.ts'
export * from './terms.ts'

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
// The pilot's supported offer values stay frozen even when the regional
// calculation can handle a reviewed change in quantity or price.
// GloBird and CovaU examples in audit/sapn/README.md. Daily import
// allowances and evening premium quantities are distinct, even when
// their numerical values coincide. Preserve missing terms as holds.
const zerohero = terms.zerohero.refine((v) => {
  const dailyKWh = v.noonWindow?.listedDailyKWh
  if (dailyKWh != null && dailyKWh !== 50) return false
  const { inclusive } = v.retailer
  if (inclusive && inclusive.firstKWh !== 15) return false
  if (inclusive && inclusive.audPerKWh !== '0.10') return false
  return !v.lowImport || v.lowImport.audPerDay === '1'
})

const four4free = terms.four4free.refine(({ freeWindow, retailer, payment }) => {
  const dailyKWh = freeWindow?.listedDailyKWh
  if (dailyKWh != null && dailyKWh !== 30) return false
  if (retailer.evening && retailer.evening.firstKWh !== 30) return false

  const { onTimePercent, additionalOnTimeDebitPercent } = payment
  if (onTimePercent !== null && onTimePercent !== 2) return false
  return additionalOnTimeDebitPercent === null || additionalOnTimeDebitPercent === 1
})

const solarmax = terms.solarmax.refine(({ freeWindow, retailer }) => {
  const dailyKWh = freeWindow?.listedDailyKWh
  if (dailyKWh != null && dailyKWh !== 50) return false
  return !retailer.evening || retailer.evening.firstKWh === 30
})

// The Flow 4Free hourly and whole-window caps describe the same
// reviewed window in the purchase and sale records (pilot-access.ts).
const flowWindow = { hourlyKWh: 8, totalKWh: 32 }
const adjusted = terms.adjusted
  .refine((v) => !v.retailer.evening || v.retailer.evening.firstKWh === 15)
  .refine((v) => {
    if (!v.freeWindow || v.freeWindow === 'none') return true
    const { hourlyKWh, totalKWh } = v.freeWindow
    if (hourlyKWh !== null && hourlyKWh !== flowWindow.hourlyKWh) return false
    return totalKWh === null || totalKWh === flowWindow.totalKWh
  })
  .refine((v) => {
    if (v.endpoint !== 'flow-power') return false
    const access = adjustedAccess(v)
    if (!access || v.requires.length !== access.length) return false
    if (!access.every((item, i) => v.requires[i] === item)) return false

    if (v.family === 'flow-4free') return v.freeWindow !== 'none'
    return v.freeWindow === null || v.freeWindow === 'none'
  })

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

const dodo = terms.dodo.refine((v) => {
  const revision = dodoRevision(v.controlledLoad)
  if (v.planId !== revision.planId || v.lastUpdated !== revision.lastUpdated) return false
  if (v.effectiveFrom !== revision.effectiveFrom || v.effectiveTo !== null) return false

  // Dodo Solar Sharer, audit/sapn/solar-sharer.md. These are the
  // reviewed limits for the credit, independent of free purchases.
  const dailyKWh = v.freeWindow?.listedDailyKWh
  if (dailyKWh != null && dailyKWh !== 24) return false
  if (!v.creditLimits) return true
  return v.creditLimits.panelsKW === 10 && v.creditLimits.inverterKW === 10
})

// The following standing revision lists an annual block. It supplies
// no independent daily allowance (audit/sapn/study.md).
const aglAnnualFirstKWh = 4_000
export const annualBlocks = terms.annualBlocks.extend({ firstKWh: z.literal(aglAnnualFirstKWh) })
export const aglStandingRevision = z.object({
  endpoint: z.literal('agl'),
  planId: z.literal('AGL15385SRE34@EME'),
  lastUpdated: z.literal('2026-12-09T01:02:51.843Z'),
})

export type AglStandingTerms = terms.AglStandingTerms & z.infer<typeof aglStandingRevision>
const aglStanding = terms.aglStanding
  .safeExtend(aglStandingRevision.shape)
  .refine((v) => !v.annualBlocks || v.annualBlocks.firstKWh === aglAnnualFirstKWh)
  .refine((v) => !v.greenPower || v.greenPower.audPerKWh === '0.011')

// Battery Earner circuit variants in audit/sapn/revisions.md. The
// general revision cannot inherit either controlled-load schedule.
export const originRevisions = [
  { planId: 'ORI1214874MRE1@EME', lastUpdated: '2026-10-27T02:32:35.800Z', kind: 'general' },
  { planId: 'ORI1206310MRE1@EME', lastUpdated: '2026-10-27T02:32:35.846Z', kind: 'flat' },
  { planId: 'ORI1214875MRE1@EME', lastUpdated: '2026-10-27T02:32:35.766Z', kind: 'timed' },
] as const

const origin = terms.origin
  .refine((v) => v.inverterOrExportLimitKW === 50)
  .refine((v) =>
    originRevisions.some(
      (r) =>
        r.planId === v.planId &&
        r.lastUpdated === v.lastUpdated &&
        v.controlledLoad === (r.kind !== 'general') &&
        (!v.circuit || v.circuit.kind === r.kind),
    ),
  )

// Weekend charging examples only. See audit/sapn/coverage.md.
const radianRevisions = [
  { planId: 'IOR1219569MRE1@EME', lastUpdated: '2026-11-18T04:53:15.978Z', controlledLoad: false },
  { planId: 'IOR1219570MRE1@EME', lastUpdated: '2026-11-18T04:53:16.438Z', controlledLoad: true },
] as const

const radian = terms.radian
  .refine((v) => v.freeWindow.listedDailyKWh === null || v.freeWindow.listedDailyKWh === 15)
  .refine((v) =>
    radianRevisions.some(
      (r) =>
        r.planId === v.planId &&
        r.lastUpdated === v.lastUpdated &&
        r.controlledLoad === v.controlledLoad,
    ),
  )

// EVMax and Easy EV support the dated sale in audit/sapn/sales.md.
// Their 2¢ observations do not establish a full-day export schedule.
const evMaxRevision = {
  planId: 'COV1117615MRE3@EME',
  lastUpdated: '2026-09-30T14:08:00.190Z',
  effectiveFrom: '2026-10-01T00:00:00.000Z',
}
export const evMaxFields = terms.evMaxFields.extend({
  retailer: terms.evMaxFields.shape.retailer.extend({
    audPerKWh: z.literal('0.02').nullable(),
    applies: terms.evMaxFields.shape.retailer.shape.applies
      .unwrap()
      .refine((d) => d.from >= '2026-07-01' && d.through <= '2030-06-30')
      .nullable(),
  }),
})
const evMax = terms.evMax
  .safeExtend(evMaxFields.shape)
  .refine(
    (v) =>
      v.planId === evMaxRevision.planId &&
      v.lastUpdated === evMaxRevision.lastUpdated &&
      v.effectiveFrom === evMaxRevision.effectiveFrom,
  )

const easyEVRevisions = [
  { planId: 'GLO1221660MRE1@EME', lastUpdated: '2026-11-29T14:05:28.705Z', controlledLoad: false },
  { planId: 'GLO1221661MRE1@EME', lastUpdated: '2026-11-29T14:05:28.708Z', controlledLoad: true },
]

export const easyEV = terms.easyEV
  .safeExtend({
    effectiveFrom: z.literal('2026-11-30T00:00:00.000Z'),
    retailer: terms.easyEV.shape.retailer.extend({ audPerKWh: z.literal('0.02').nullable() }),
  })
  .refine((v) =>
    easyEVRevisions.some(
      (r) =>
        r.planId === v.planId &&
        r.lastUpdated === v.lastUpdated &&
        r.controlledLoad === v.controlledLoad,
    ),
  )

// Historical ENGIE standing variants in audit/sapn/charging.md.
// Each row fixes ID, update, effective day, controlled-load block
// count, meter count, and the home-business restriction.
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

export const seasonalTimer = terms.seasonalTimer
  .refine((v) => v.listedWindows.every((w) => w.excessAUDPerKWh === '0.1787'))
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

// Paired purchase and export observations in audit/sapn/sales.md.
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

export const linkedSale = terms.linkedSale
  .refine((v) => {
    if (v.endpoint === 'agl')
      return (
        v.inverterOrExportLimitKVAPerPhase === 10 &&
        v.freeWindow.listedBlockKWh === 24 &&
        v.freeWindow.excessAUDPerKWh === '0.1787' &&
        v.retailer.applies.from === '2026-10-01' &&
        v.retailer.applies.through === '9999-12-31' &&
        (v.retailer.audPerKWh === null || v.retailer.audPerKWh === '0.15')
      )
    return (
      v.freeWindow.reviewedDailyKWh === 28 &&
      v.freeWindow.namedExcess.audPerKWh === '0.4627273' &&
      (v.retailer.audPerKWh === null || v.retailer.audPerKWh === '0.11') &&
      v.retailer.listedOutsideAUDPerKWh === '0.02' &&
      v.retailer.describedOutsideAndExcessAUDPerKWh === '0.03'
    )
  })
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

type FlowSaleFacts = terms.FlowSaleVersion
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

export const flowSale = terms.flowSale
  .safeExtend({
    effectiveTo: z.literal('2027-07-31T00:00:00.000Z'),
    joinBy: z.literal('2026-12-31').nullable(),
  })
  .refine((offer) => {
    const rule = flowSaleReview(offer)
    if (!rule) return false
    if (offer.usage !== rule.usage || offer.product !== rule.product) return false
    if (offer.effectiveFrom !== rule.start + 'T00:00:00.000Z') return false
    if (offer.joinBy !== (rule.plus ? '2026-12-31' : null)) return false

    const window = offer.freeWindow
    if (Boolean(window) !== rule.four) return false
    if (window && window.hourlyKWh !== flowWindow.hourlyKWh) return false
    if (window && window.totalKWh !== flowWindow.totalKWh) return false

    if (offer.meterTypes[0] !== (rule.vehicle ? 'Type 4' : 'Type 0')) return false
    if (offer.importBasis !== (rule.vehicle ? 'adjusted' : 'unresolved')) return false
    return matchesSaleAccess(offer, rule) && matchesSalePrices(offer.retailer, rule)
  })

// ENGIE subscription variants. The buffer is a plan condition, never
// an independent refill allowance (audit/sapn/study.md).
const subscriptions = [
  { planId: 'ENG1230062MRE1@EME', lastUpdated: '2026-12-16T00:54:55.424Z', controlledLoad: false },
  { planId: 'ENG1230061MRE1@EME', lastUpdated: '2026-12-16T00:54:55.538Z', controlledLoad: true },
] as const

export const subscription = terms.subscription
  .safeExtend({
    effectiveFrom: z.literal('2026-12-16T00:00:00.000Z'),
    supplyAUD: z.literal('3.8961'),
  })
  .refine(
    (v) =>
      v.subscription.fairUseBufferPercent === 20 &&
      subscriptions.some(
        (r) =>
          r.planId === v.planId &&
          r.lastUpdated === v.lastUpdated &&
          r.controlledLoad === v.controlledLoad &&
          v.timedControlledLoadBlocks === (r.controlledLoad ? 3 : 0),
      ),
  )

// The supplementary Battery Rewards quote in audit/sapn/README.md
// applies only to the quoted supply. It has no feed revision.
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
    evening: terms.eveningHours.extend({ audPerKWh: z.literal('0.26').nullable() }).nullable(),
  }),
  inverterOrExportLimitKVAPerPhase: z.literal(10),
  vpp: z.strictObject({ enrolment: z.literal('separate'), selfScheduling: z.literal(true) }),
})
export type Quote = z.infer<typeof quote>
const version = z
  .union([
    terms.fixed,
    adjusted,
    zerohero,
    four4free,
    solarmax,
    dodo,
    aglStanding,
    origin,
    radian,
    terms.daily.safeExtend({ endpoint: dailyEndpoint }).refine((v) => !!dailyRevision(v)),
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
export const catalogue = terms.adelaideTerms.safeExtend({
  versions: z.array(version),
  quote: quote.nullable(),
})
/** Trusted direct pilot, retaining its original identity and revision guards. */
export type Catalogue = z.infer<typeof catalogue>
export type Version = z.infer<typeof version>
