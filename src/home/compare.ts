import { decisionDate } from './calendar.ts'
import { subscriptionResult } from './subscription.ts'
import { datedResult } from './dated.ts'
import { evaluate } from './recurring.ts'
import { catalogue, release, type Catalogue, type SeasonalVersion } from './catalogue.ts'
import { days, example, household, request, storedSaleVeto, type HomeRequest } from './day.ts'

// Compare like circuits only. A general-use winter example can help inspect
// a controlled-load version without ever providing a whole-home annual pick.
function suggest(
  rows: ReturnType<typeof evaluate<SeasonalVersion>>[],
  circuit: 'yes' | 'no' | 'unsure',
) {
  const matches = rows.filter(
    (r) =>
      r.result.facts.family === 'free4' &&
      (circuit === 'unsure' || r.result.facts.controlledLoad === (circuit === 'yes')),
  )
  const general = matches.filter((r) => !r.result.facts.controlledLoad)
  const pool = general.length ? general : matches
  for (const period of ['annual', 'winter'] as const) {
    let best: bigint | null = null
    const keys: string[] = []
    for (const row of pool) {
      const cost = row[period]
      if (cost === null || (best !== null && cost > best)) continue
      if (best === null || cost < best) keys.length = 0
      keys.push(row.result.facts.key)
      best = cost
    }
    if (keys.length) return { period, keys }
  }
  return { period: 'review' as const, keys: [] }
}

export function compareHome(source: Catalogue, input: HomeRequest) {
  const c = catalogue.parse(source)
  const q = request.parse(input)
  const at = Date.parse(q.at)
  const date = decisionDate(at)
  const settings = example(q)
  const supported = c.postcode === q.home.postcode
  const samples = days.map((_, m) => household(settings, m))
  const context = { samples, at, date, q, settings }
  const current = c.versions.filter(
    (v) =>
      supported &&
      Date.parse(v.effectiveFrom) <= at &&
      (!v.effectiveTo || at < Date.parse(v.effectiveTo)),
  )
  const rows: ReturnType<typeof evaluate<SeasonalVersion>>[] = []
  const results = current.map((v) => {
    if (v.family === 'managed-subscription') return subscriptionResult(v, q)
    if (
      v.family === 'radian' ||
      v.family === 'daily-24kWh' ||
      v.family === 'evmax' ||
      v.family === 'easyev' ||
      v.family === 'linked-sale' ||
      v.family === 'flow-sale' ||
      v.family === 'seasonal-timer'
    )
      return datedResult(v, settings)
    const row = evaluate(v, context)
    rows.push(row)
    return row.result
  })
  return {
    version: release.version,
    catalogueId: c.catalogueId,
    rulesId: c.rulesId,
    at: q.at,
    coverage: supported ? 'pilot' : 'unsupported',
    assumptions: {
      ...settings,
      payment: q.payment,
      zerohero: { ...q.zerohero, rewardBasis: 'no-evening-imports' },
      localHours: !current.some(
        (v) =>
          v.family === 'evmax' ||
          v.family === 'seasonal-timer' ||
          v.family === 'managed-subscription' ||
          (v.family === 'solarmax' && q.solarMaxClock === 'AEST') ||
          (v.family === 'daily-24kWh' && v.freeWindow.clock === 'AEST'),
      ),
      solarMaxClock: q.solarMaxClock,
      archivedPurchaseUpliftPercent: 10,
      constantFixedRates: true,
      feesExcluded: true,
      conditionalStoredSales: q.home.solar && q.home.battery && !storedSaleVeto(settings),
      conditionalGridCharging: q.home.battery && q.gridCharging !== 'decline',
    },
    versions: Object.fromEntries(results.map((r) => [r.facts.key, r])),
    quote: supported && c.quote ? evaluate(c.quote, context).result : null,
    free4: suggest(rows, q.circuit),
  }
}
