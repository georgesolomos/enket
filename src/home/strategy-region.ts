import { priceUnits } from '../billing/money.ts'
import { z } from 'zod'
import { canonical, sha256Of } from '../canonical.ts'
import { example, type request } from './day.ts'
import { digest, postcode } from './regional-review.ts'
import { instant, positivePrice } from './terms.ts'
import { reference } from './reference.ts'
import { activeAt, lookupKeys, selectionSummary } from './selection.ts'
import { strategyDay } from './strategy-day.ts'

const common = {
  key: digest,
  sha256: digest,
  postcode,
  distributor: z.string().min(1),
  name: z
    .string()
    .min(1)
    .max(120)
    .regex(/^[^\r\n]+$/)
    .refine((name) => name.trim() === name),
  effectiveFrom: instant,
  effectiveTo: instant.nullable(),
  reviewedAt: instant,
  expiresAt: instant,
}
const feed = z
  .strictObject({
    ...common,
    source: z.literal('single-rate'),
    endpoint: z.string().regex(/^[a-z0-9-]+$/),
    planId: z.string().regex(/^[A-Z0-9]+@(EME|VEC)$/),
    lastUpdated: instant,
    offerType: z.enum(['STANDING', 'REGULATED']),
    listedClock: z.enum(['LOCAL', 'AEST']).nullable(),
    meterTypes: z.array(z.enum(['Type 4', 'Type 4a', 'Type 5', 'Type 6'])).readonly(),
    listedPrice: positivePrice,
    unit: z.literal('missing'),
    exportUnit: z.enum(['KWH', 'missing']),
    listedExportPrice: positivePrice,
  })
  .refine((r) => !['Western Power', 'Horizon Power', 'Power and Water'].includes(r.distributor))
const prices = z.strictObject({
  dailyAUD: positivePrice,
  middayAUDPerKWh: positivePrice,
  eveningAUDPerKWh: positivePrice,
  nightAUDPerKWh: positivePrice,
})
const manual = z
  .strictObject({
    ...common,
    source: z.literal('manual'),
    endpoint: z.enum(['synergy', 'horizon-power', 'jacana']),
    planId: z.string().regex(/^[a-z0-9-]+$/),
    schedule: z.enum(['flat', 'midday-saver', 'domestic-tou']),
    zone: z.enum(['Australia/Perth', 'Australia/Darwin']),
    rates: prices,
  })
  .refine((r) => {
    const { middayAUDPerKWh, eveningAUDPerKWh, nightAUDPerKWh } = r.rates
    const sameOutside = priceUnits(eveningAUDPerKWh) === priceUnits(nightAUDPerKWh)
    const flat = priceUnits(middayAUDPerKWh) === priceUnits(eveningAUDPerKWh) && sameOutside
    if ((r.schedule === 'flat') !== flat) return false
    if (r.endpoint === 'jacana')
      return (
        r.distributor === 'Power and Water' &&
        r.zone === 'Australia/Darwin' &&
        r.schedule !== 'midday-saver' &&
        sameOutside &&
        r.effectiveTo !== null
      )
    if (r.zone !== 'Australia/Perth') return false
    if (r.endpoint === 'horizon-power') return r.distributor === 'Horizon Power' && flat
    return r.distributor === 'Western Power' && r.schedule !== 'domestic-tou'
  })
export const strategyReview = z
  .discriminatedUnion('source', [feed, manual])
  .refine(
    (r) =>
      Date.parse(r.reviewedAt) < Date.parse(r.expiresAt) &&
      (!r.effectiveTo || Date.parse(r.effectiveFrom) < Date.parse(r.effectiveTo)),
  )
export type StrategyReview = z.infer<typeof strategyReview>

/** Check each exact source and the ordered review, including dates, rates and holds. */
export async function verifyStrategies(rows: StrategyReview[], termsSha256: string) {
  const seen = new Set<string>()
  for (const row of rows) {
    const { endpoint, planId, postcode, distributor, sha256 } = row
    const scope = {
      endpoint,
      planId,
      postcode,
      distributor,
      ...(row.source === 'single-rate' && { lastUpdated: row.lastUpdated }),
    }
    const id = canonical(scope)
    if (seen.has(id)) throw Error('Duplicate strategy')
    seen.add(id)
    if ((await sha256Of(canonical([scope, sha256]))) !== row.key)
      throw Error('Strategy key mismatch')
  }
  if ((await sha256Of(canonical(rows))) !== termsSha256) throw Error('Unreviewed strategies')
}

function checks(row: StrategyReview) {
  const common = [
    'residential',
    'network-tariff',
    'meter-configuration',
    'battery-access',
    'export-agreement',
  ]
  if (row.source === 'single-rate')
    return [...common, 'missing-import-unit', 'confirm-current-credit', 'exclude-add-ons']
  if (row.endpoint === 'jacana') {
    common.push('domestic-low-voltage', 'no-prepayment', 'billing-average-at-most-164-kWh')
    if (row.schedule === 'domestic-tou')
      common.push('class-3a', 'opt-in', 'smart-meter', 'upgrade-fees')
  } else {
    common.push('solely-residential', 'single-dwelling', 'buyback-scheme')
    if (row.schedule === 'midday-saver')
      common.push('ami-available-and-installed', 'opt-in', 'upgrade-fees')
  }
  return common
}

function result(row: StrategyReview, at: number, settings: ReturnType<typeof example>) {
  const { reviewedAt, expiresAt } = row
  const reviewed = Date.parse(reviewedAt) <= at && at < Date.parse(expiresAt)
  const rates = row.source === 'manual' ? row.rates : null
  return {
    facts: structuredClone(row),
    eligibility: 'needs-confirmation' as const,
    gridPermission: 'unknown' as const,
    storedExportPermission: 'unknown' as const,
    directExportPermission: 'unknown' as const,
    checks: checks(row),
    scope: 'general-use-only' as const,
    timing:
      row.source === 'single-rate' || row.schedule === 'flat'
        ? ('no-time-discount' as const)
        : ('time-of-use' as const),
    comparisonOnly: true,
    annualAUD: { status: 'held' as const, reasons: ['strategy-example'] },
    status: reviewed ? ('conditional' as const) : ('review-inactive' as const),
    day: reviewed ? strategyDay(settings, rates) : null,
  }
}

/** Compare only in-date, postcode-matched examples. Retain inactive reviews as
 * unpriced references and keep all examples out of annual recommendations. */
export function compareStrategies(
  entries: StrategyReview[],
  query: ReturnType<typeof request.parse>,
) {
  const { postcode } = query.home
  const at = Date.parse(query.at)
  const settings = example(query)
  const versions = entries.filter((r) => r.postcode === postcode)
  const rows = versions
    .filter((r) => activeAt(r, at))
    .map((row) => ({ annual: null, result: result(row, at, settings) }))
  const baseline = reference(query, { postcode, versions }, rows)
  let emptyReason = null
  if (!versions.length) emptyReason = 'no-reviewed-plans'
  else if (!rows.length) emptyReason = 'outside-effective-dates'
  return {
    coverage: 'strategy' as const,
    at: query.at,
    assumptions: settings,
    emptyReason,
    versions: Object.fromEntries(rows.map(({ result }) => [result.facts.key, result])),
    lookup: lookupKeys(
      rows.map((row) => row.result.facts),
      query.lookup,
    ),
    ...selectionSummary({ request: query, settings }, [], baseline),
  }
}
