// Historical exercise only. The regular comparison, billing and dispatch
// paths must never see a resolved version of these overlapping entries.
import { z } from 'zod'
import { settleExportBlock } from '../billing/blocks.ts'
import { priceUnits } from '../billing/money.ts'
import { billingRange } from '../billing/schedule.ts'
import { evidence } from '../comparison/evidence.ts'
import { assessEligibility } from '../eligibility.ts'
import { parseDetail } from '../ingest/source.ts'
import { normalise, type NormalisedOffer } from '../offer.ts'
import { profile } from '../profile.ts'
import {
  archiveContext,
  common,
  service,
  verifyRecords,
  type Archive,
  type ReadEvidence,
} from './decisions.ts'
import {
  supportedService,
  onlyQualification,
  rate,
  window,
  timedFields,
  requiredEvidence,
  testApproval,
} from './timed-shapes.ts'

const root = '/electricityContract/solarFeedInTariff'
const path = (i: number) => root + '/' + i + '/timeVaryingTariffs/0'
const conditions = service.extend({
  circuit: z.literal('general-supply'),
  retailerSolarAgreement: z.literal(true),
  peakEligible: z.literal(true),
})
const topics = ['Clock', 'Scope', 'Service', 'Rates', 'Origin', 'Tax']
const decision = common
  .extend({
    ...timedFields,
    component: z.literal('exports'),
    scope: common.shape.scope.extend(conditions.shape),
    path: z.literal(path(0)),
    tailPath: z.literal(path(1)),
    outsidePath: z.literal(path(2)),
    effect: z.literal('daily-premium-then-tail'),
    origin: z.literal('direct-solar-only'),
    dates: z.literal('inclusive-sale-date'),
    tax: z.literal('exclusive-no-uplift'),
    evidence: requiredEvidence(topics),
    conflicts: z.tuple([
      z.strictObject({ issue: z.literal('clock'), precedence: timedFields.clock }),
      z.strictObject({ issue: z.literal('overlap'), precedence: z.literal('successive-tiers') }),
      z.strictObject({ issue: z.literal('tax'), precedence: z.literal('exclusive') }),
    ]),
  })
  .refine((d) => d.clock === d.conflicts[0].precedence)
const records = z.strictObject({
  format: z.literal('enket.timed-export-exercise'),
  version: z.literal(1),
  exports: z.array(z.strictObject({ decision, approval: testApproval })),
})

const wh = z.int().nonnegative()
const request = z.strictObject({
  profile,
  start: z.iso.datetime(),
  end: z.iso.datetime(),
  conditions: z.unknown().optional(),
  trace: z.strictObject({
    intervalMinutes: z.int().positive().max(1440),
    readings: z
      .array(
        z.strictObject({
          start: z.iso.datetime(),
          exportWh: wh,
          solarToGrid: wh,
          batteryToGrid: wh,
          unknownWh: wh,
        }),
      )
      .min(1)
      .max(367 * 1440),
  }),
})

// Both overlapping windows and their overnight complement are needed to identify the tiers.
// Only a separate review can establish their order.
const entry = z.strictObject({
  startDate: z.iso.date(),
  endDate: z.iso.date(),
  scheme: z.literal('OTHER'),
  payerType: z.literal('RETAILER'),
  displayName: z.string().optional(),
  description: z.string().optional(),
  tariffUType: z.literal('timeVaryingTariffs'),
})
// SolarMax in review/exports.md. The two 18:00–21:00 entries
// describe successive tiers only for this rehearsal. Keep the first
// 30 kWh separate and verify the outside price against the tail.
const peak = z.strictObject({
  type: z.literal('PEAK'),
  displayName: z.string().optional(),
  period: z.literal('P1D'),
  timeVariations: z.tuple([window('18:00', '20:59')]),
  rates: z.tuple([rate]),
})
const first = peak.extend({ rates: z.tuple([rate.extend({ volume: z.literal(30) })]) })
const outside = peak.extend({
  type: z.literal('OFF_PEAK'),
  timeVariations: z.tuple([window('21:00', '17:59')]),
})
const entries = z.tuple([
  entry.extend({ timeVaryingTariffs: z.tuple([first]) }),
  entry.extend({ timeVaryingTariffs: z.tuple([peak]) }),
  entry.extend({ timeVaryingTariffs: z.tuple([outside]) }),
])

function supported(offer: NormalisedOffer) {
  const c = offer.detail.electricityContract
  const parsed = entries.safeParse(c['solarFeedInTariff'])
  if (!parsed.success || !supportedService(offer)) return null
  if (c.tariffPeriod.some((period) => period['timeZone'] !== undefined)) return null
  if (offer.interpretation.exports.basis !== 'published') return null

  // The exercise can clear exactly the two overlap warnings, the
  // first tier, and the entitlement question. Preserve every other hold.
  const holds = offer.blockers.filter((hold) => hold.affects === 'exports')
  const overlap = holds.filter((hold) => !hold.code && hold.path === root)
  if (holds.length !== 4 || overlap.length !== 2) return null
  if (!holds.some((hold) => hold.code === 'tier' && hold.path === path(0))) return null
  if (!holds.some((hold) => hold.code === 'feed-in-entitlement' && hold.path === root)) return null

  const [firstEntry, tailEntry, outsideEntry] = parsed.data
  const { startDate, endDate } = firstEntry
  if (
    startDate > endDate ||
    parsed.data.some((e) => e.startDate !== startDate || e.endDate !== endDate)
  )
    return null
  const premium = firstEntry.timeVaryingTariffs[0].rates[0]
  const tail = tailEntry.timeVaryingTariffs[0].rates[0]
  const other = outsideEntry.timeVaryingTariffs[0].rates[0]
  if (
    priceUnits(premium.unitPrice)! <= priceUnits(tail.unitPrice)! ||
    priceUnits(tail.unitPrice) !== priceUnits(other.unitPrice)
  )
    return null
  return {
    startDate,
    endDate,
    block: {
      windows: [{ startMinute: 18 * 60, endMinute: 21 * 60 }],
      dailyWh: premium.volume * 1000,
      firstAUDPerKWh: premium.unitPrice,
      tailAUDPerKWh: tail.unitPrice,
      outsideAUDPerKWh: other.unitPrice,
    },
  }
}

function exportRange(offer: NormalisedOffer, input: z.input<typeof billingRange>) {
  const { start, end } = input
  const range = billingRange.safeParse(input)
  const { effectiveFrom, effectiveTo } = offer.constraints
  if (
    !range.success ||
    !effectiveFrom ||
    Date.parse(start) < Date.parse(effectiveFrom) ||
    effectiveTo === 'invalid' ||
    (effectiveTo && Date.parse(end) > Date.parse(effectiveTo))
  )
    return null

  return range.data
}

function checkOrigin(trace: z.infer<typeof request>['trace']) {
  // Dropping even one unclassified Wh could move a later solar export into a higher tier.
  for (const r of trace.readings) {
    if (r.solarToGrid + r.batteryToGrid + r.unknownWh !== r.exportWh) return 'origin-mismatch'
    if (r.unknownWh) return 'unknown-origin'
    if (r.batteryToGrid) return 'unconfirmed-battery-rights'
  }
  return null
}

/**
 * Rehearse a reviewed direct-solar export credit. Stop on any unknown
 * energy origin and keep the rest of the bill unpriced.
 */
export function rehearseExports(
  archive: Archive,
  at: string,
  input: unknown,
  register: unknown,
  read: ReadEvidence,
) {
  const { profile: home, start, end, trace, conditions: answers } = request.parse(input)
  const { source, stale } = archiveContext(archive, at)
  const offer = normalise(parseDetail(archive.raw, archive.listing))
  const { plan, benefits } = assessEligibility(offer, home, at)
  const outstanding = plan.reasons
    .filter((r) => r.status !== 'eligible')
    .map(({ path, code, status }) => ({ path, code, status }))
  const originalHolds = offer.blockers
  const context = {
    mode: 'test' as const,
    source,
    at,
    start,
    end,
    originalHolds,
    outstanding,
    benefits: benefits.map(({ path, status }) => ({ path, status })),
    bands: evidence(offer).exports.bands,
    totalAUD: null,
  }
  const stop = (reason: string) => ({
    ...context,
    remainingHolds: originalHolds,
    exports: { status: 'held' as const, reason, decision: null, amountAUD: null, days: null },
  })

  if (stale) return stop('stale-archive')
  if (register == null) return stop('unresolved-overlap')
  const parsed = records.safeParse(register)
  if (!parsed.success) return stop('invalid-export-register')

  const review = verifyRecords('exports', parsed.data.exports, {
    mode: 'test',
    source,
    site: home.site,
    at,
    start,
    end,
    read,
  })
  if (typeof review === 'string') return stop(review)

  const { decision, approval } = review
  if (!conditions.safeParse(answers).success) return stop('unconfirmed-services')
  if (!onlyQualification(outstanding, decision.qualification)) return stop('eligibility')

  const terms = supported(offer)
  if (!terms) return stop('unsupported-contract')
  if (
    home.site.governmentFit !== false ||
    home.site.solarPeakW === 0 ||
    benefits.length !== 3 ||
    benefits.some((b, i) => b.path !== root + '/' + i || b.status !== 'needs-confirmation')
  )
    return stop('benefit-eligibility')

  const range = exportRange(offer, { start, end, timeZone: home.site.timeZone })
  if (!range) return stop('outside-revision')
  const originHold = checkOrigin(trace)
  if (originHold) return stop(originHold)

  const result = settleExportBlock(range, decision.clock, terms.block, {
    intervalMinutes: trace.intervalMinutes,
    readings: trace.readings.map(({ start, solarToGrid, batteryToGrid }) => ({
      start,
      solarToGrid,
      batteryToGrid,
      gridToLoad: 0,
      gridToBattery: 0,
    })),
  })
  if (typeof result === 'string') return stop(result)
  if (result.days.some((day) => day.date < terms.startDate || day.date > terms.endDate))
    return stop('outside-feed-in-dates')
  return {
    ...context,
    remainingHolds: originalHolds.filter((b) => b.affects !== 'exports'),
    exports: {
      status: 'checked' as const,
      reason: null,
      ...result,
      dailyWh: terms.block.dailyWh,
      decision: {
        id: decision.id,
        decisionSha256: approval.decisionSha256,
        expiresAt: approval.expiresAt,
        clock: decision.clock,
        path: decision.path,
        tailPath: decision.tailPath,
        outsidePath: decision.outsidePath,
        origin: decision.origin,
        tax: decision.tax,
        reset: decision.reset,
        effect: decision.effect,
      },
    },
  }
}
