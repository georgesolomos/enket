import type { createDailyLookup } from './daily.ts'
import { activeAt, lookupKeys, selectionSummary } from './selection.ts'
import { decisionDate } from './calendar.ts'
import { subscriptionResult } from './subscription.ts'
import { datedResult } from './dated.ts'
import { evaluate } from './recurring.ts'
import { release, type Catalogue, type Version } from './terms.ts'
import { reference } from './reference.ts'
import { days, example, household, request as requestSchema, storedSaleVeto } from './day.ts'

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

// This summary describes all active versions. A single fixed-clock
// example prevents labelling the comparison as entirely local.
function usesFixedClock(version: Version, solarMaxClock: 'LOCAL' | 'AEST') {
  switch (version.family) {
    case 'evmax':
    case 'seasonal-timer':
    case 'managed-subscription':
      return true
    case 'solarmax':
      return solarMaxClock === 'AEST'
    case 'daily-24kWh':
      return version.freeWindow.clock === 'AEST'
    default:
      return false
  }
}

/** Evaluate validated Adelaide facts and request with their own daily evidence. */
export function evaluateHome(
  catalogue: Catalogue,
  request: ReturnType<typeof requestSchema.parse>,
  lookup: ReturnType<typeof createDailyLookup>,
) {
  const at = Date.parse(request.at)
  const date = decisionDate(at)
  const settings = example(request)
  const supported = catalogue.postcode === request.home.postcode
  const samples = days.map((_, month) => household(settings, month))
  const context = { samples, at, date, request, settings }
  const active = catalogue.versions.filter((version) => supported && activeAt(version, at))

  const recurring: ReturnType<typeof evaluate>[] = []
  const results = active.map((version) => {
    if (version.family === 'managed-subscription')
      return { annual: null, result: subscriptionResult(version, request) }
    if (isDated(version))
      return {
        annual: null,
        result: datedResult(
          version,
          settings,
          version.family === 'daily-24kWh' ? lookup(version) : undefined,
        ),
      }
    const row = evaluate(version, context)
    recurring.push(row)
    return row
  })

  const quote = supported && catalogue.quote ? evaluate(catalogue.quote, context) : null
  if (quote) recurring.push(quote)
  const inspected = quote ? [...results, quote] : results
  const baseline = reference(request, catalogue, inspected)

  return {
    version: release.version,
    catalogueId: catalogue.catalogueId,
    rulesId: catalogue.rulesId,
    at: request.at,
    coverage: supported ? ('pilot' as const) : ('unsupported' as const),
    assumptions: {
      ...settings,
      payment: request.payment,
      zerohero: { ...request.zerohero, rewardBasis: 'no-evening-imports' },
      localHours: !active.some((row) => usesFixedClock(row, request.solarMaxClock)),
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
    lookup: lookupKeys(active, request.lookup),
    ...selectionSummary(context, recurring, baseline),
  }
}
