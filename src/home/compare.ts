import { crossovers } from './crossover.ts'
import { compareSelection } from './ordering.ts'
import { recommend, explanations } from './actions.ts'
import { decisionDate } from './calendar.ts'
import { subscriptionResult } from './subscription.ts'
import { datedResult } from './dated.ts'
import { evaluate } from './recurring.ts'
import { filterOffers } from './filters.ts'
import { catalogue as catalogueSchema, release, type Catalogue, type Version } from './catalogue.ts'
import { reference } from './reference.ts'
import {
  days,
  example,
  household,
  request as requestSchema,
  storedSaleVeto,
  type HomeRequest,
} from './day.ts'

function isDated(version: Version) {
  return (
    version.family === 'radian' ||
    version.family === 'daily-24kWh' ||
    version.family === 'evmax' ||
    version.family === 'easyev' ||
    version.family === 'linked-sale' ||
    version.family === 'flow-sale' ||
    version.family === 'seasonal-timer'
  )
}

/**
 * Compare a trusted local catalogue at the requested instant. A first visit
 * needs only that instant, postcode and solar and battery ownership.
 *
 * All active versions remain inspectable. Filters narrow recurring suggestions
 * while the exact current plan stays independent. Kept versions and stars
 * apply only to exact keys in the recurring selection. Dated examples describe
 * specific days and cannot establish annual savings or permission to charge.
 * Read recommendations for suggested actions and comparison for picks and
 * display order. Explanations cover all recurring keys. An unavailable
 * explicit export pair remains held even when another pair is priced.
 *
 * A postcode outside the pilot yields unsupported coverage and no offers.
 * @throws On invalid inputs or multiple active choices for one plan.
 * @example
 * const comparison = compareHome(catalogue, {
 *   at: '2026-12-26T05:17:00Z',
 *   home: { postcode: '5000', solar: true, battery: true },
 * })
 * // The example assumes 10 kW solar and 32 kWh usable storage.
 */
export function compareHome(source: Catalogue, input: HomeRequest) {
  const catalogue = catalogueSchema.parse(source)
  const request = requestSchema.parse(input)
  const at = Date.parse(request.at)
  const date = decisionDate(at)
  const settings = example(request)
  const supported = catalogue.postcode === request.home.postcode
  const samples = days.map((_, month) => household(settings, month))
  const context = { samples, at, date, request, settings }
  const active = catalogue.versions.filter(
    (version) =>
      supported &&
      Date.parse(version.effectiveFrom) <= at &&
      (!version.effectiveTo || at < Date.parse(version.effectiveTo)),
  )
  const recurring: ReturnType<typeof evaluate>[] = []
  const results = active.map((version) => {
    if (version.family === 'managed-subscription')
      return { annual: null, result: subscriptionResult(version, request) }
    if (isDated(version)) return { annual: null, result: datedResult(version, settings) }
    const row = evaluate(version, context)
    recurring.push(row)
    return row
  })
  const quote = supported && catalogue.quote ? evaluate(catalogue.quote, context) : null
  if (quote) recurring.push(quote)
  const { lookup } = request
  const selection = filterOffers(request, recurring)
  const recommendations = recommend(request, selection.filters, recurring)
  const baseline = reference(request, catalogue, quote ? [...results, quote] : results)
  const comparison = compareSelection(
    request.sort,
    recurring,
    baseline,
    selection.filters,
    recommendations,
  )
  return {
    version: release.version,
    catalogueId: catalogue.catalogueId,
    rulesId: catalogue.rulesId,
    at: request.at,
    coverage: supported ? 'pilot' : 'unsupported',
    assumptions: {
      ...settings,
      payment: request.payment,
      zerohero: { ...request.zerohero, rewardBasis: 'no-evening-imports' },
      localHours: !active.some(
        (version) =>
          version.family === 'evmax' ||
          version.family === 'seasonal-timer' ||
          version.family === 'managed-subscription' ||
          (version.family === 'solarmax' && request.solarMaxClock === 'AEST') ||
          (version.family === 'daily-24kWh' && version.freeWindow.clock === 'AEST'),
      ),
      solarMaxClock: request.solarMaxClock,
      archivedPurchaseUpliftPercent: 10,
      constantFixedRates: true,
      feesExcluded: true,
      conditionalStoredSales:
        request.home.solar && request.home.battery && !storedSaleVeto(settings),
      conditionalGridCharging: request.home.battery && request.gridCharging !== 'decline',
    },
    versions: Object.fromEntries(results.map(({ result }) => [result.facts.key, result])),
    quote: quote?.result ?? null,
    lookup: lookup
      ? active
          .filter(
            (version) =>
              version.planId === lookup.planId &&
              (lookup.endpoint === undefined || version.endpoint === lookup.endpoint),
          )
          .map((version) => version.key)
      : null,
    reference: baseline,
    ...selection,
    recommendations,
    comparison,
    explanations: explanations(request.home, recurring),
    crossovers: crossovers(recurring, comparison.comparableKeys, context),
  }
}
