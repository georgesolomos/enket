import { canonical, hash } from './store.ts'
import { daily, requiresSystems, tieredFeed, type EveningOrder } from './windows.ts'
import type { AdjustedVersion, AdjustedTerms } from '../home/catalogue.ts'
import { extract, missingUnit, zero } from '../interpret/bands.ts'
import { interpret, type Interpretation } from '../interpret/rules.ts'
import type { Detail } from './source.ts'

type Contract = Detail['electricityContract']
type Retailer = AdjustedVersion['retailer']

// Both Happy Hour versions list only positive estimates. Validate the
// complete shape before reporting no free period. Never price these rates.
function noFreeWindow(c: Contract) {
  const { bands, issues } = extract(c, 'import')
  const flat = c['pricingModel'] === 'SINGLE_RATE'
  if (
    c.tariffPeriod.length !== 1 ||
    issues.some((i) => !flat || i.reason !== missingUnit) ||
    !bands.every(
      (b) =>
        b.period === 'P1Y' &&
        b.startDate === '07-01' &&
        b.endDate === '06-30' &&
        b.rates.length === 1 &&
        b.rates[0]!.volume === undefined &&
        Number(b.rates[0]!.unitPrice) > 0,
    )
  )
    return null
  const complete = flat
    ? bands.length === 1 && !bands[0]!.windows
    : bands.length === 3 &&
      bands.some((b) => daily(b.windows, '15:00-00:59', '06:00-09:59')) &&
      bands.some((b) => daily(b.windows, '01:00-05:59')) &&
      bands.some((b) => daily(b.windows, '10:00-14:59'))
  return complete ? 'none' : null
}

function adjustedBands(c: Contract) {
  const period = c.tariffPeriod[0]!
  const { bands, issues } = extract(c, 'import')
  if (
    c['timeZone'] !== 'LOCAL' ||
    c.tariffPeriod.length !== 1 ||
    period['startDate'] !== '07-01' ||
    period['endDate'] !== '06-30' ||
    period['demandCharges'] !== undefined ||
    issues.length ||
    bands.length !== 2
  )
    return null
  return bands
}

/**
 * Match the four-hour import window and retain its hourly and total caps independently.
 * Missing evidence for one cap cannot be supplied by the other.
 */
export function freeWindow(
  c: Contract,
  terms: Interpretation['unverifiedTerms'],
): Exclude<AdjustedVersion['freeWindow'], 'none'> {
  const bands = adjustedBands(c)
  if (!bands) return null
  const midday = bands.find((b) => daily(b.windows, '11:00-14:59'))
  const outside = bands.find((b) => daily(b.windows, '00:00-10:59', '15:00-23:59'))
  if (
    !midday ||
    !outside ||
    midday.period !== 'P1D' ||
    outside.period !== 'P1D' ||
    midday.rates.length !== 2 ||
    outside.rates.length !== 1 ||
    !zero(midday.rates[0]!.unitPrice) ||
    midday.rates[1]!.volume !== undefined ||
    outside.rates[0]!.volume !== undefined ||
    Number(midday.rates[1]!.unitPrice) <= 0 ||
    Number(outside.rates[0]!.unitPrice) <= 0
  )
    return null
  // Only the reviewed variation clause supports the hourly example. A matching number
  // elsewhere could describe a different benefit.
  const caps = terms.filter((t) => t.kind === 'hourly-cap')
  return {
    from: '11:00',
    until: '15:00',
    hourlyKWh:
      caps.length === 1 &&
      caps[0]!.path === '/electricityContract/variation' &&
      caps[0]!.kWhPerHour === '8'
        ? 8
        : null,
    totalKWh: midday.rates[0]!.volume === 32 ? 32 : null,
  }
}

const feedBands = tieredFeed('P1D', 15, '17:30-21:29', '21:30-17:29')

// Retain a missing price separately from the identity of its block. A
// missing second price need not prevent a sale wholly in the first block.
function timedRetailer(c: Contract, published: boolean, order: EveningOrder): Retailer {
  const result: Retailer = { basis: 'timed', outsideAUDPerKWh: null, evening: null }
  if (!published || c['timeZone'] !== 'LOCAL') return result
  const bands = feedBands(c)
  if (!bands) return result
  result.outsideAUDPerKWh = bands.outside?.audPerKWh ?? null
  if (bands.evening)
    result.evening = {
      from: '17:30',
      until: '21:30',
      firstKWh: 15,
      firstAUDPerKWh: bands.evening.first.unitPrice ?? null,
      tailAUDPerKWh: bands.evening.tail.unitPrice ?? null,
      dailyOrder: order,
    }
  return result
}

export type AccessReview = {
  eligibilitySha256: string
  additionalRequirements: ('ev' | 'existing-customer')[]
}

/**
 * Require the reviewed product, usage model and complete eligibility wording before adding
 * any EV or existing-customer restriction.
 */
export function adjustedRequirements(
  d: Detail,
  family: AdjustedVersion['family'],
  review: AccessReview | undefined,
): Pick<AdjustedTerms, 'requires' | 'usage'> {
  const c = d.electricityContract
  const usage = c['pricingModel']
  // Happy Hour alone has a reviewed flat-rate variant.
  const supportedUsage =
    usage === 'TIME_OF_USE' || (family === 'happy-hour' && usage === 'SINGLE_RATE')
  if (d.brand !== 'flow-power' || !supportedUsage || !requiresSystems(c, 'OTHER'))
    throw Error('Unreviewed adjusted product or equipment')

  // OTHER mixes eligibility with price assumptions. Bind the decision to
  // the whole array, including fields outside the equipment check.
  if (!review || hash(canonical(c['eligibility'])) !== review.eligibilitySha256)
    throw Error('Unreviewed access conditions')
  return { usage, requires: ['solar', 'battery', 'smart-meter', ...review.additionalRequirements] }
}

/**
 * Preserve usable charging limits and export terms even when the market adjustment
 * prevents a fixed purchase price.
 */
export function adjustedTerms(
  d: Detail,
  family: AdjustedVersion['family'],
  order: EveningOrder,
  review: AccessReview | undefined,
): AdjustedTerms {
  const { requires, usage } = adjustedRequirements(d, family, review)
  const c = d.electricityContract
  const i = interpret(d)
  return {
    family,
    usage,
    controlledLoad: false,
    fairUseExampleKWh: null,
    purchases: null,
    government: [],
    requires,
    vpp: { participation: i.vpp.participation },
    importBasis: i.imports.basis === 'adjusted' ? 'adjusted' : 'unresolved',
    freeWindow: family === 'flow-4free' ? freeWindow(c, i.unverifiedTerms) : noFreeWindow(c),
    retailer: timedRetailer(c, i.exports.basis === 'published', order),
  }
}
