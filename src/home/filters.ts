import { fixedSingleRate, type Offer } from './catalogue.ts'
import type { request } from './day.ts'

type Query = ReturnType<typeof request.parse>
type Costs = { annual: bigint | null; winter: bigint | null }
type Row = Costs & { result: { facts: Offer; exclusions: string[] } }
type Candidate = Costs & { key: string; controlledLoad: boolean }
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

/**
 * Screen recurring versions by general import type, circuit and equipment.
 * Keep a reason for each omission. Matching does not establish eligibility.
 */
export function filterOffers(request: Query, rows: Row[]) {
  const byKey: Record<string, ReturnType<typeof screen>> = {}
  const alternativeKeys: string[] = []
  const free4: Candidate[] = []
  for (const row of rows) {
    const { facts } = row.result
    const { key } = facts
    const match = screen(request, row.result)
    byKey[key] = match
    if (match.reasons.length) continue
    if (key !== request.current) alternativeKeys.push(key)
    if (facts.family === 'free4')
      free4.push({
        key,
        controlledLoad: facts.controlledLoad,
        annual: row.annual,
        winter: row.winter,
      })
  }
  return {
    filters: { usage: request.usage, circuit: request.circuit, byKey, alternativeKeys },
    free4: suggest(free4),
  }
}

// Compare like circuits only. A general-use winter example can help inspect
// a controlled-load version without ever providing a whole-home annual pick.
function suggest(matches: Candidate[]) {
  const general = matches.filter((r) => !r.controlledLoad)
  const pool = general.length ? general : matches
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
