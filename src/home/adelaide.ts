import { z } from 'zod'
import { canonical, sha256Of } from '../canonical.ts'
import { adelaideTerms, dailyEndpoint, instant, price } from './catalogue.ts'
import { createDailyLookup, type DailyRevision } from './daily.ts'
import { evaluateHome } from './household.ts'
import { digest } from './regional-review.ts'
import type { request } from './day.ts'

const unique = (items: string[]) => new Set(items).size === items.length
const checks = z
  .array(
    z.enum([
      'smart-meter',
      'network-tariff',
      'contract',
      'qualifications',
      'fixed-aest',
      'meter-clock',
      'meter',
      'offer-end',
      'type-4-meter',
      'primary-load',
      'reasonable-use',
      'free-window-hours',
      'daily-reset',
      'general-use',
      'area-availability',
      'feed-in-eligibility',
      'meter-conflict',
      'billing-frequency',
      'direct-debit',
      'self-scheduling',
      'billing-period-average',
      'power-response-events',
      'greenpower',
      'government-eligibility',
      'scheme-combination',
      'market-benefits',
      'feed-in-dates',
      'local-time-adjustment',
      'rate-units',
      'interval-meter',
      'daylight-opt-in',
      'referral-discount',
      'signup-card-or-direct-debit',
      'excess-rate',
    ]),
  )
  .min(1)
  .refine(unique)
const season = z.union([
  z.strictObject({ from: z.literal('01-01'), through: z.literal('12-31') }),
  z.strictObject({ from: z.literal('07-01'), through: z.literal('06-30') }),
])
const positivePrice = price.refine((p) => Number(p) > 0)
const sharer = z.strictObject({
  period: z.enum(['P1D', 'P1Y']),
  listedBlockKWh: z.literal(24).nullable(),
  retailerDailyKWh: z.int().positive().nullable(),
  billingPeriodAverageKWhPerDay: z.int().positive().optional(),
  retailerBatteryCharging: z.literal('included-in-primary-load').optional(),
  localClockReview: z.literal(true).optional(),
  retainIncompleteTier: z.literal(true).optional(),
  namedExcess: z
    .strictObject({ band: z.literal('Solar Soak'), audPerKWh: positivePrice })
    .optional(),
})

function supportedClass(r: DailyRevision) {
  if (r.offerType === 'MARKET')
    return (
      !!r.marketHours &&
      !r.solarSharer &&
      !r.fixedPriceReview &&
      !r.primaryLoadReview &&
      r.clock === 'LOCAL' &&
      (r.marketHours === 'listed' || r.checks.includes('free-window-hours'))
    )
  if (r.marketHours || (r.endpoint === 'amber') !== !!r.fixedPriceReview) return false
  if (r.fixedPriceReview && (!r.solarSharer || !r.checks.includes('meter-conflict'))) return false
  if (r.solarSharer?.namedExcess && r.tail !== null) return false
  if (r.clock === 'AEST')
    return !!r.solarSharer?.localClockReview && r.checks.includes('fixed-aest')
  return !r.solarSharer?.localClockReview
}

const dailyEvidence = z
  .strictObject({
    endpoint: dailyEndpoint,
    planId: z.string().regex(/^[A-Z0-9]+@EME$/),
    lastUpdated: instant,
    effectiveFrom: instant,
    effectiveTo: instant.nullable(),
    offerType: z.enum(['STANDING', 'MARKET']),
    controlledLoadTypes: z.union([
      z.tuple([]),
      z.tuple([z.literal('singleRate')]),
      z.tuple([
        z.literal('timeOfUseRates'),
        z.literal('timeOfUseRates'),
        z.literal('timeOfUseRates'),
      ]),
    ]),
    controlledLoadDates: z
      .strictObject({ from: z.iso.date(), through: z.iso.date() })
      .refine((d) => d.from <= d.through)
      .optional(),
    meterTypes: z
      .array(z.enum(['Type 0', 'Type 4', 'Type 4a', 'Type 5']))
      .min(1)
      .refine(unique),
    clock: z.enum(['LOCAL', 'AEST']),
    season,
    tail: positivePrice.nullable(),
    checks,
    eligibility: z.enum(['reviewed-other', 'existing-smart-meter']).optional(),
    marketHours: z.enum(['listed', '11:00', '23:00']).optional(),
    primaryLoadReview: z.literal(true).optional(),
    fixedPriceReview: z.literal(true).optional(),
    solarSharer: sharer.optional(),
  })
  .refine(supportedClass)
  .refine((r) => !r.controlledLoadDates || r.controlledLoadTypes.length > 0)
  .refine((r) => r.eligibility !== 'existing-smart-meter' || r.checks.includes('smart-meter'))
  .refine((r) => !r.primaryLoadReview || r.checks.includes('primary-load'))

export const adelaide = {
  pilot: adelaideTerms,
  sources: z.array(digest),
  daily: z.array(dailyEvidence),
}

type Adelaide = z.infer<z.ZodObject<typeof adelaide>>

async function checkSources({ pilot, sources }: Adelaide) {
  const { versions, observedAt, distributor, postcode } = pilot
  if (sources.length !== versions.length) throw Error('Missing or extra Adelaide source')
  await Promise.all(
    versions.map(async ({ endpoint, planId, lastUpdated, key }, i) => {
      if (Date.parse(lastUpdated) > Date.parse(observedAt))
        throw Error('Revision after observation')
      const scope = { endpoint, planId, lastUpdated, distributor, postcode }
      if ((await sha256Of(canonical([scope, sources[i]]))) !== key)
        throw Error('Adelaide key mismatch')
    }),
  )
}

/** Bind a validated Adelaide projection to its own evidence. A caller receives a fresh copy on every edit. */
export async function openAdelaide(data: Adelaide, termsSha256: string) {
  const { pilot, daily } = data
  const { catalogueId, ...content } = pilot
  if ((await sha256Of(canonical(content))) !== catalogueId) throw Error('Pilot catalogue mismatch')
  await checkSources(data)
  const lookup = createDailyLookup(daily)
  const tiers = pilot.versions.filter((v) => v.family === 'daily-24kWh')
  if (tiers.length !== daily.length || !tiers.every((v) => lookup(v)))
    throw Error('Daily evidence mismatch')
  if ((await sha256Of(canonical([catalogueId, daily]))) !== termsSha256)
    throw Error('Unreviewed Adelaide terms')
  return (query: ReturnType<typeof request.parse>) =>
    evaluateHome(structuredClone(pilot), query, lookup)
}
