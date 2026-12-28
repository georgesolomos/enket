import { decisionDate } from './calendar.ts'
import { subscriptionResult } from './subscription.ts'
import { datedResult } from './dated.ts'
import { evaluate } from './recurring.ts'
import { catalogue, release, type Catalogue, type SeasonalVersion } from './catalogue.ts'
import { aud, days, example, household, request, storedSaleVeto, type HomeRequest } from './day.ts'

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

type AnnualRow = {
  annual: bigint | null
  result: { facts: { key: string }; annualAUD: ReturnType<typeof evaluate>['result']['annualAUD'] }
}

// Keep the pin independent of search, eligibility and automatic suggestions.
// An expired or replaced revision cannot fall through to a namesake.
function reference(q: HomeRequest, c: Catalogue, rows: AnnualRow[]) {
  const key = q.current
  if (!key) return null
  const held = (...reasons: string[]) => ({ key, status: 'held' as const, reasons })
  if (q.home.postcode !== c.postcode) return held('unsupported-postcode')
  const pinned = rows.find((row) => row.result.facts.key === key)
  if (!pinned)
    return held(
      c.versions.some((v) => v.key === key) ? 'outside-effective-dates' : 'missing-revision',
    )
  const { annualAUD } = pinned.result
  if (annualAUD.status === 'held') return held(...annualAUD.reasons)
  if (q.circuit === 'yes') return held('controlled-load')

  const savingsAUD: Record<string, string> = {}
  for (const row of rows) {
    if (row === pinned || row.annual === null) continue
    savingsAUD[row.result.facts.key] = aud(pinned.annual! - row.annual)
  }
  return { key, status: 'indicative' as const, annualAUD: annualAUD.value, savingsAUD }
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
  const active = c.versions.filter(
    (v) =>
      supported &&
      Date.parse(v.effectiveFrom) <= at &&
      (!v.effectiveTo || at < Date.parse(v.effectiveTo)),
  )
  const rows: ReturnType<typeof evaluate<SeasonalVersion>>[] = []
  const results = active.map((v) => {
    if (v.family === 'managed-subscription')
      return { annual: null, result: subscriptionResult(v, q) }
    if (
      v.family === 'radian' ||
      v.family === 'daily-24kWh' ||
      v.family === 'evmax' ||
      v.family === 'easyev' ||
      v.family === 'linked-sale' ||
      v.family === 'flow-sale' ||
      v.family === 'seasonal-timer'
    )
      return { annual: null, result: datedResult(v, settings) }
    const row = evaluate(v, context)
    rows.push(row)
    return row
  })
  const quote = supported && c.quote ? evaluate(c.quote, context) : null
  const { lookup } = q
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
      localHours: !active.some(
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
    versions: Object.fromEntries(results.map(({ result }) => [result.facts.key, result])),
    quote: quote?.result ?? null,
    lookup: lookup
      ? active
          .filter(
            (v) =>
              v.planId === lookup.planId &&
              (lookup.endpoint === undefined || v.endpoint === lookup.endpoint),
          )
          .map((v) => v.key)
      : null,
    reference: reference(q, c, quote ? [...results, quote] : results),
    free4: suggest(rows, q.circuit),
  }
}
