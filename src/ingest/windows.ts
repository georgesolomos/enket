import { z } from 'zod'
import { price } from '../home/catalogue.ts'
import { windows, zero, type Band } from '../interpret/bands.ts'
import type { Interpretation } from '../interpret/rules.ts'
import type { Detail } from './source.ts'

/**
 * Match the complete set of equipment conditions, including OTHER only when requested.
 * Extra restrictions require a separate review.
 */
export function requiresSystems(c: Detail['electricityContract'], extra?: 'OTHER') {
  const types = z
    .array(z.object({ type: z.string() }))
    .parse(c['eligibility'])
    .map((e) => e.type)
  const expected = ['EXISTING_SOLAR', 'EXISTING_BATTERY', 'EXISTING_SMART_METER']
  if (extra) expected.push(extra)
  return types.length === expected.length && expected.every((type) => types.includes(type))
}

/**
 * Match all seven weekdays and the exact listed hours, including the final minute. Keep
 * overnight ranges intact to match the original listing.
 */
export function daily(spans: Band['windows'], ...expected: string[]) {
  return (
    spans?.length === expected.length &&
    expected.every((pair) =>
      spans.some(
        (w) =>
          w.days.length === 7 &&
          new Set(w.days).size === 7 &&
          w.startTime + '-' + w.endTime === pair,
      ),
    )
  )
}

/**
 * Read the first matching all-week band only if it has one rate and no volume limit. A
 * tiered price cannot stand in for a single rate.
 */
export function singleRate(bands: readonly Band[], ...hours: string[]) {
  return singlePrice(bands.find((b) => daily(b.windows, ...hours)))
}

function singlePrice(band: Band | undefined) {
  const rates = band?.rates
  if (rates?.length !== 1 || rates[0]!.volume !== undefined) return null
  return rates[0]!.unitPrice
}

function singleUsagePeriod(c: Detail['electricityContract']) {
  const [period] = c.tariffPeriod
  if (
    !period ||
    c.tariffPeriod.length !== 1 ||
    period['timeZone'] !== undefined ||
    period['singleRate'] !== undefined ||
    period['demandCharges'] !== undefined
  )
    return null
  return period
}

/**
 * Match the EME noon bands shared by Dodo and dated offers. Keep the
 * shoulder band for a named excess price. Reset period and entitlement
 * require separate evidence.
 */
export function noonSchedule(c: Detail['electricityContract'], bands: readonly Band[]) {
  const period = singleUsagePeriod(c)
  if (!period || bands.length !== 4) return null
  const midnightTo6 = singleRate(bands, '00:00-05:59')
  const peak = singleRate(bands, '06:00-09:59', '16:00-23:59')
  const shoulder = bands.find((b) => daily(b.windows, '10:00-11:59', '15:00-15:59'))
  const [first, tail, extra] = bands.find((b) => daily(b.windows, '12:00-14:59'))?.rates ?? []
  if (!midnightTo6 || !peak || !shoulder) return null
  if (Number(midnightTo6) <= 0 || Number(peak) <= 0) return null
  if (shoulder.rates.some((rate) => Number(rate.unitPrice) <= 0)) return null

  // A missing excess tier can leave a physical example. When present
  // it must revert to the shoulder price without a further threshold.
  if (!first || !zero(first.unitPrice) || extra) return null
  if (tail) {
    if (tail.volume !== undefined) return null
    if (tail.unitPrice !== shoulder.rates[0]!.unitPrice) return null
  }
  return { period, midnightTo6, peak, shoulder, shoulderPrice: singlePrice(shoulder), first, tail }
}

/**
 * Validate undated retailer export bands with the specified period and optional kWh tier.
 * A missing or malformed price leaves the band identifiable but unpriced.
 */
export const timed = (period: 'P1D' | 'P1Y', volume: 15 | 30 | 'any' = 15) =>
  z.array(
    z.object({
      payerType: z.literal('RETAILER'),
      scheme: z.literal('OTHER'),
      description: z.string().catch(''),
      startDate: z.never().optional(),
      endDate: z.never().optional(),
      tariffUType: z.literal('timeVaryingTariffs'),
      singleTariff: z.never().optional(),
      timeVaryingTariffs: z.tuple([
        z.object({
          period: z.literal(period),
          timeVariations: windows,
          rates: z.tuple([
            z.object({
              measureUnit: z.literal('KWH'),
              volume: (volume === 'any' ? z.number().positive() : z.literal(volume)).optional(),
              unitPrice: price.nullable().catch(null).optional(),
            }),
          ]),
        }),
      ]),
    }),
  )

export type EveningOrder = 'volume-first' | null
type FeedEntry = z.infer<ReturnType<typeof timed>>[number]

/**
 * Identify the outside band and paired evening tiers by hours and volume, regardless of
 * array order. The caller still needs evidence for reset and stacking.
 */
export function matchTiers(
  entries: readonly Pick<FeedEntry, 'description' | 'timeVaryingTariffs'>[],
  volume: 15 | 30,
  peakHours: string,
  outsideHours: string,
) {
  const blocks = entries.map((s) => {
    const band = s.timeVaryingTariffs[0]
    return { ...band.rates[0], windows: band.timeVariations, description: s.description }
  })
  const outside = blocks.filter((b) => daily(b.windows, outsideHours))
  const peak = blocks.filter((b) => daily(b.windows, peakHours))
  if (outside.length + peak.length !== blocks.length) return null
  const [off] = outside
  const first = peak.find((b) => b.volume === volume)
  const tail = peak.find((b) => b.volume === undefined)
  return {
    outside:
      outside.length === 1 && off?.volume === undefined && off?.unitPrice
        ? { audPerKWh: off.unitPrice, description: off.description }
        : null,
    evening: peak.length === 2 && first && tail ? { first, tail } : null,
  }
}

/**
 * Build the matcher for Flow and FOUR4FREE. Only an explicit zero supports their outside
 * rate. The evening tiers can survive an unsupported outside price.
 */
export function tieredFeed(
  period: 'P1D' | 'P1Y',
  volume: 15 | 30,
  peakHours: string,
  outsideHours: string,
) {
  const schema = timed(period, volume)
  return (c: Detail['electricityContract']) => {
    const list = schema.safeParse(c['solarFeedInTariff']).data
    if (!list) return null
    const tiers = matchTiers(list, volume, peakHours, outsideHours)
    if (tiers?.outside && !zero(tiers.outside.audPerKWh)) tiers.outside = null
    return tiers
  }
}

// Only the GloBird midday band can have a volume threshold. Its
// zero first price must give way to one positive untiered price.
function middayTier(rates: Band['rates'] | undefined) {
  if (rates?.length !== 2) return null
  const first = rates[0]!
  const excess = rates[1]!
  if (!price.safeParse(first.unitPrice).success || !zero(first.unitPrice)) return null
  if (excess.volume !== undefined || !price.safeParse(excess.unitPrice).success) return null
  if (Number(excess.unitPrice) <= 0) return null
  return { first, excess }
}

/**
 * Match the GloBird pattern at the product’s own start hour. Preserve the listed volume
 * because the free rate alone cannot establish a daily allowance.
 */
export function globirdImports(
  c: Detail['electricityContract'],
  i: Interpretation,
  from: '11:00' | '12:00',
) {
  const noon = from === '12:00'
  const { bands, issues, basis } = i.imports
  if (
    basis !== 'published' ||
    i.clock !== 'LOCAL' ||
    c.tariffPeriod.length !== 1 ||
    issues.length ||
    bands.length !== 3 ||
    bands.some((b) => b.period !== 'P1D' || b.startDate !== '07-01' || b.endDate !== '06-30')
  )
    return null

  const peak = singleRate(bands, '16:00-22:59')
  const shoulder = singleRate(
    bands,
    noon ? '00:00-11:59' : '00:00-10:59',
    '15:00-15:59',
    '23:00-23:59',
  )
  if (!peak || !shoulder) return null
  for (const amount of [peak, shoulder]) {
    if (!price.safeParse(amount).success || Number(amount) <= 0) return null
  }

  const hours = noon ? '12:00-14:59' : '11:00-14:59'
  const midday = middayTier(bands.find((band) => daily(band.windows, hours))?.rates)
  if (!midday) return null
  return {
    purchases: {
      peak,
      midnightTo6: shoulder,
      shoulder,
      midday: midday.first.unitPrice,
      unit: 'KWH' as const,
    },
    volume: midday.first.volume,
    excessAUDPerKWh: midday.excess.unitPrice,
  }
}
