import { fixedSingleRate, type Offer } from './catalogue.ts'
import type { request } from './day.ts'

type Query = ReturnType<typeof request.parse>
type Costs = { annual: bigint | null; winter: bigint | null }
type Row = Costs & { result: { facts: Offer; exclusions: string[] } }
type Candidate = Costs & { key: string }
type Reason = 'usage' | 'circuit' | 'equipment-excluded' | 'no-solar-or-battery-action'

// Use the verified general import model. Neither a timed export credit nor
// the price on a separate hot-water circuit changes it.
function usageType(offer: Offer): Exclude<Query['usage'], 'any'> {
  const single = 'usage' in offer ? offer.usage === 'SINGLE_RATE' : fixedSingleRate(offer.family)
  return single ? 'single-rate' : 'time-of-use'
}

function screen(request: Query, { facts, exclusions }: Row['result']) {
  const usage = usageType(facts)
  const controlledLoad = 'controlledLoad' in facts ? facts.controlledLoad : null
  const reasons: Reason[] = []
  if (request.usage !== 'any' && usage !== request.usage) reasons.push('usage')
  // The quote covers general use only. No separate terms were supplied.
  if (request.circuit !== 'unsure' && (controlledLoad === true) !== (request.circuit === 'yes'))
    reasons.push('circuit')
  if (exclusions.length) reasons.push('equipment-excluded')
  // The prototype omits Battery Earner without either system. Its actual
  // access conditions remain unresolved, even when the plan is pinned.
  if (facts.family === 'origin' && !request.home.solar && !request.home.battery)
    reasons.push('no-solar-or-battery-action')
  return { usage, controlledLoad, reasons }
}

// The pilot selection declares product membership. Flow also uses the same
// pricing families for independently reviewed EV products.
function reviewedPlan(facts: Offer) {
  if (facts.family === 'happy-hour' && facts.requires.includes('ev')) return 'happy-hour-ev'
  if (facts.family === 'flow-4free' && facts.requires.includes('ev')) return 'flow-4free-ev'
  return facts.family
}

/**
 * Screen recurring versions and the quote before choosing one inspection
 * key per matching plan. Preserve catalogue order and all mismatch reasons.
 * A matching current version can lead its group but is never an alternative.
 * Only Free 4 compares costs. Inspection does not establish eligibility.
 */
export function filterOffers(request: Query, rows: Row[]) {
  const byKey: Record<string, ReturnType<typeof screen>> = {}
  const alternativeKeys: string[] = []
  const screened = rows.map(({ result, annual, winter }) => {
    const { key } = result.facts
    const match = screen(request, result)
    byKey[key] = match
    const matches = match.reasons.length === 0
    if (matches && key !== request.current) alternativeKeys.push(key)
    return {
      plan: reviewedPlan(result.facts),
      key,
      matches,
      controlledLoad: match.controlledLoad,
      annual,
      winter,
    }
  })

  const groups = []
  let free4: ReturnType<typeof suggest> = { period: 'review', keys: [] }
  for (const [plan, versions] of Map.groupBy(screened, (row) => row.plan)) {
    const matches = versions.filter((row) => row.matches)
    const general = matches.filter((row) => !row.controlledLoad)
    const pool = general.length ? general : matches
    const [first] = pool
    if (!first) continue

    const suggestion = plan === 'free4' ? suggest(pool) : null
    if (suggestion) free4 = suggestion
    groups.push({
      plan,
      versionKeys: versions.map((row) => row.key),
      matchingKeys: matches.map((row) => row.key),
      inspectKey: suggestion?.keys[0] ?? first.key,
      basis: suggestion?.period ?? ('catalogue' as const),
    })
  }
  return {
    filters: { usage: request.usage, circuit: request.circuit, byKey, alternativeKeys, groups },
    free4,
  }
}

// A general-use winter example can help inspect a controlled-load
// version without ever providing a whole-home annual pick.
function suggest(pool: Candidate[]) {
  for (const period of ['annual', 'winter'] as const) {
    let best: bigint | null = null
    const keys: string[] = []
    for (const row of pool) {
      const cost = row[period]
      if (cost === null || (best !== null && cost > best)) continue
      if (best === null || cost < best) keys.length = 0
      keys.push(row.key)
      best = cost
    }
    if (keys.length) return { period, keys }
  }
  return { period: 'review' as const, keys: [] }
}
