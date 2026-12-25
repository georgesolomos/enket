// Private, historical rehearsal only. No live register or dispatch entry point.
import { z } from 'zod'
import { window, rate, eligibility } from './timed-shapes.ts'
import { meterTrace } from '../billing/bill.ts'
import { minuteMs } from '../billing/clock.ts'
import { displayAUD, priceUnits, scale } from '../billing/money.ts'
import { billingRange, compileSchedule, type Schedule } from '../billing/schedule.ts'
import { assessEligibility } from '../eligibility.ts'
import { parseDetail } from '../ingest/source.ts'
import { normalise, type NormalisedOffer } from '../offer.ts'
import { profile } from '../profile.ts'
import {
  approval,
  archiveContext,
  purchase,
  service,
  verifyRecords,
  type Archive,
  type ReadEvidence,
} from './decisions.ts'

const midday = '/electricityContract/tariffPeriod/0/timeOfUseRates/3'
const qualification = '/electricityContract/eligibility/0'
const clock = z.enum(['AEST', 'LOCAL'])
const conditions = service.extend({
  circuit: z.literal('general-supply'),
  origin: z.literal('household-load-only'),
  overnightEligible: z.literal(true),
})
const request = z.strictObject({
  profile,
  start: z.iso.datetime(),
  end: z.iso.datetime(),
  trace: meterTrace,
  conditions: z.unknown().optional(),
})
const topics = ['Clock', 'Scope', 'Service', 'Rates', 'Tax']
const decision = purchase
  .extend({
    purpose: z.literal('test'),
    evidence: purchase.shape.evidence.refine(
      (docs) => topics.every((topic) => docs.some((doc) => doc.sections.includes(topic))),
      'Missing evidence section',
    ),
    component: z.literal('imports'),
    path: z.literal(midday),
    effect: z.literal('daily-free-then-off-peak'),
    scope: purchase.shape.scope.extend(conditions.shape),
    qualification: z.literal(qualification),
    clock,
    windowEnd: z.literal('inclusive'),
    reset: z.literal('contract-midnight'),
    tailPath: z.literal(midday + '/rates/1'),
    stacking: z.literal('no-other-benefits'),
    conflicts: z.tuple([
      z.strictObject({ issue: z.literal('clock'), precedence: clock }),
      z.strictObject({ issue: z.literal('tax'), precedence: z.literal('exclusive') }),
    ]),
  })
  .refine((d) => d.clock === d.conflicts[0].precedence, 'Clock precedence disagrees')
const records = z.strictObject({
  format: z.literal('enket.timed-import-exercise'),
  version: z.literal(1),
  imports: z.array(
    z.strictObject({ decision, approval: approval.extend({ kind: z.literal('test') }) }),
  ),
})

// One verified source shape. Validate every window and rate, including
// the three separate off-peak intervals. Never take a price from a decision.
const band = z.strictObject({
  displayName: z.string().optional(),
  description: z.string().optional(),
  period: z.literal('P1D'),
  rates: z.tuple([rate]),
})
const period = z.strictObject({
  startDate: z.literal('01-01'),
  endDate: z.literal('12-31'),
  rateBlockUType: z.literal('timeOfUseRates'),
  displayName: z.string().optional(),
  dailySupplyCharge: z.string().optional(),
  dailySupplyChargeType: z.string().optional(),
  timeOfUseRates: z.tuple([
    band.extend({ type: z.literal('PEAK'), timeOfUse: z.tuple([window('15:00', '20:59')]) }),
    band.extend({
      type: z.literal('OFF_PEAK'),
      timeOfUse: z.tuple([
        window('06:00', '10:59'),
        window('14:00', '14:59'),
        window('21:00', '23:59'),
      ]),
    }),
    band.extend({ type: z.literal('SHOULDER'), timeOfUse: z.tuple([window('00:00', '05:59')]) }),
    band.extend({
      type: z.literal('SHOULDER1'),
      timeOfUse: z.tuple([window('11:00', '13:59')]),
      rates: z.tuple([
        z.strictObject({
          measureUnit: z.literal('KWH'),
          volume: z.literal(50),
          unitPrice: z.literal('0.00'),
        }),
        rate,
      ]),
    }),
  ]),
})
function supported(offer: NormalisedOffer) {
  const c = offer.detail.electricityContract
  const tariff = period.safeParse(c.tariffPeriod[0])
  if (
    !tariff.success ||
    c.tariffPeriod.length !== 1 ||
    c['timeZone'] !== 'AEST' ||
    c['pricingModel'] !== 'TIME_OF_USE' ||
    !Array.isArray(c['paymentOption']) ||
    !c['paymentOption'].includes('DIRECT_DEBIT') ||
    !eligibility.safeParse(c['eligibility']).success ||
    offer.interpretation.imports.basis !== 'published' ||
    offer.blockers.some(
      (b) =>
        b.affects === 'benefits' ||
        (b.affects === 'total' && b.path !== '/electricityContract/fees'),
    )
  )
    return null
  const bands = tariff.data.timeOfUseRates
  const [first, tail] = bands[3].rates
  const holds = offer.blockers.filter((b) => b.affects === 'imports')
  if (
    holds.length !== 1 ||
    holds[0]!.code !== 'tier' ||
    holds[0]!.path !== midday ||
    priceUnits(tail.unitPrice) !== priceUnits(bands[1].rates[0].unitPrice)
  )
    return null
  return { hold: holds[0]!, dailyWh: first.volume * 1000, tail: tail.unitPrice }
}

// P7d has one outside rate. Here the three outside prices come from P3
// segments. Split only the midday band at the daily volume boundary.
function amount(
  schedule: Schedule,
  trace: z.output<typeof meterTrace>,
  dailyWh: number,
  tail: string,
) {
  const start = Date.parse(schedule.start)
  const step = trace.intervalMinutes * minuteMs
  const denominator = 1000n * scale
  let net = 0n
  type Charge = {
    start: string
    end: string
    path: string
    wh: number
    unitPrice: string
    amountAUD: string
  }
  type Day = { date: string; unusedWh: number; charges: Charge[] }
  const days: Day[] = []
  for (const segment of schedule.segments) {
    const first = (Date.parse(segment.start) - start) / step
    const end = (Date.parse(segment.end) - start) / step
    if (!Number.isInteger(first) || !Number.isInteger(end)) return null
    let day = days.at(-1)
    if (day?.date !== segment.date) {
      day = { date: segment.date, unusedWh: dailyWh, charges: [] }
      days.push(day)
    }
    const { path: source, unitPrice } = segment.imports!
    let volume = 0
    for (let i = first; i < end; i++) volume += trace.importWh[i]!
    if (!Number.isSafeInteger(volume)) throw Error('Energy exceeds safe whole Wh')
    const charges = day.charges
    const charge = (path: string, wh: number, unitPrice: string) => {
      const cost = BigInt(wh) * priceUnits(unitPrice)!
      net += cost
      charges.push({
        start: segment.start,
        end: segment.end,
        path,
        wh,
        unitPrice,
        amountAUD: displayAUD(cost, denominator, 12),
      })
    }
    if (source === midday + '/rates/0') {
      const used = Math.min(volume, day.unusedWh)
      day.unusedWh -= used
      charge(source, used, unitPrice)
      charge(midday + '/rates/1', volume - used, tail)
    } else charge(source, volume, unitPrice)
  }
  return {
    days,
    amountAUD: displayAUD(net, denominator, 12),
    withAssumedGST: displayAUD(net * 11n, denominator * 10n, 2),
  }
}

export function rehearseTimed(
  archive: Archive,
  at: string,
  input: unknown,
  register: unknown,
  read: ReadEvidence,
) {
  const { profile: home, start, end, trace, conditions: answers } = request.parse(input)
  const { source, stale } = archiveContext(archive, at)
  const data = parseDetail(archive.raw, archive.listing)
  const offer = normalise(data)
  const originalHolds = offer.blockers
  const plan = assessEligibility(offer, home, at).plan
  const outstanding = plan.reasons
    .filter((r) => r.status !== 'eligible')
    .map(({ path, code, status }) => ({ path, code, status }))
  const context = {
    mode: 'test' as const,
    source,
    at,
    start,
    end,
    outstanding,
    originalHolds,
    totalAUD: null,
  }
  const stop = (reason: string) => ({
    ...context,
    remainingHolds: originalHolds,
    imports: {
      status: 'held' as const,
      reason,
      decision: null,
      amountAUD: null,
      withAssumedGST: null,
      days: null,
    },
  })
  if (stale) return stop('stale-archive')
  if (register == null) return stop('clock-unresolved')
  const parsed = records.safeParse(register)
  if (!parsed.success) return stop('invalid-timed-register')
  const review = verifyRecords('imports', parsed.data.imports, {
    mode: 'test',
    source,
    site: home.site,
    at,
    start,
    end,
    read,
  })
  if (typeof review === 'string') return stop(review)
  const { decision: d, approval: a } = review
  if (!conditions.safeParse(answers).success) return stop('unconfirmed-services')
  if (
    outstanding.length !== 1 ||
    outstanding[0]!.status !== 'needs-confirmation' ||
    outstanding[0]!.code !== 'qualifications' ||
    outstanding[0]!.path !== d.qualification
  )
    return stop('eligibility')
  const terms = supported(offer)
  if (!terms) return stop('unsupported-contract')
  if (trace.exportWh.some((wh) => wh !== 0)) return stop('exports')
  const range = billingRange.safeParse({ start, end, timeZone: home.site.timeZone })
  if (
    !range.success ||
    trace.allocation !== 'exact' ||
    trace.importWh.length !== trace.exportWh.length ||
    trace.importWh.length * trace.intervalMinutes * minuteMs !== Date.parse(end) - Date.parse(start)
  )
    return stop('incomplete-trace')

  // This private copy supplies time and rate paths only. Never pass it
  // to the regular biller, which would treat all midday imports as free.
  const remainingHolds = originalHolds.filter((b) => b !== terms.hold)
  const schedule = compileSchedule(
    {
      ...offer,
      blockers: remainingHolds,
      interpretation: { ...offer.interpretation, clock: d.clock },
    },
    range.data,
    {
      brand: data.brand,
      planId: data.planId,
      lastUpdated: data.lastUpdated,
      windowEnd: d.windowEnd,
      exportOption: 'disabled',
    },
  )
  if (
    !schedule.segments.length ||
    schedule.blockers.some((b) => b.code === 'partial-contract-day' || b.affects === 'imports')
  )
    return stop('incomplete-revision-day')
  const priced = amount(schedule, trace, terms.dailyWh, terms.tail)
  if (!priced) return stop('unaligned-trace')
  return {
    ...context,
    remainingHolds,
    imports: {
      status: 'checked' as const,
      reason: null,
      ...priced,
      dailyWh: terms.dailyWh,
      decision: {
        id: d.id,
        decisionSha256: a.decisionSha256,
        expiresAt: a.expiresAt,
        clock: d.clock,
        path: d.path,
        tax: d.tax,
      },
    },
  }
}
