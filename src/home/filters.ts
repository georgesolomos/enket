import { priceUnits } from '../billing/money.ts'
import { fixedSingleRate, type Offer } from './terms.ts'
import type { request } from './day.ts'

type Query = ReturnType<typeof request.parse>
type Costs = { annual: bigint | null; winter: bigint | null }
type Row = Costs & {
  result: { facts: Offer; exclusions: string[]; directSolarRate: { price: string | null } }
}
type Candidate = Costs & { key: string }
type Reason =
  | 'not-shortlisted'
  | 'usage'
  | 'circuit'
  | 'vpp-assumed-required'
  | 'no-free-hours'
  | 'uncertain-free-hours'
  | 'no-evening-boost'
  | 'uncertain-evening-boost'
  | 'equipment-excluded'
  | 'no-solar-or-battery-action'

// Use the verified general import model. Neither a timed export credit nor
// the price on a separate hot-water circuit changes it.
function usageType(offer: Offer): Exclude<Query['usage'], 'any'> {
  const single = 'usage' in offer ? offer.usage === 'SINGLE_RATE' : fixedSingleRate(offer.family)
  return single ? 'single-rate' : 'time-of-use'
}

// Check the general-use schedule independently of caps, permissions and
// household flows. Flow can verify hours even with no fixed purchase price.
function listedHours(offer: Offer): 'listed' | 'absent' | 'uncertain' {
  if ('freeWindow' in offer) {
    if (offer.freeWindow === 'none') return 'absent'
    return offer.freeWindow ? 'listed' : 'uncertain'
  }
  if (offer.family === 'zerohero') return offer.noonWindow ? 'listed' : 'uncertain'
  // Annual blocks have no timed window even if their prices differ.
  if (offer.family === 'agl-standing') return offer.annualBlocks ? 'absent' : 'uncertain'
  if (!offer.purchases) return 'uncertain'
  // The catalogue validates the 11–15 zero band as part of Free 4 purchases.
  return offer.family === 'free4' ? 'listed' : 'absent'
}

// Every recurring timed credit in the pilot covers 7 pm and leaves 1 pm
// outside. Compare the listed volume tier even when its reset is unresolved.
function eveningPrice(retailer: Extract<Offer['retailer'], { basis: 'timed' }>, request: Query) {
  if ('base' in retailer) {
    // The inclusive incentive replaces the base for the first 15 kWh.
    if (request.zerohero.eveningIncentive) return retailer.inclusive?.audPerKWh
    return retailer.base.audPerKWh
  }
  if ('pricing' in retailer) return retailer.evening?.audPerKWh
  return retailer.evening?.firstAUDPerKWh
}

function eveningBoost(
  request: Query,
  { facts, directSolarRate }: Row['result'],
): 'higher' | 'not-higher' | 'uncertain' {
  // Reuse the decision-date credit so expired rates cannot qualify.
  const daytime = directSolarRate.price
  if (daytime === null) return 'uncertain'
  if (facts.retailer.basis !== 'timed') return 'not-higher'
  const evening = eveningPrice(facts.retailer, request)
  if (evening == null) return 'uncertain'
  // Catalogue prices are validated to 18 decimal places. Storage losses
  // affect the sale decision separately from this rate comparison.
  return priceUnits(evening)! > priceUnits(daytime)! ? 'higher' : 'not-higher'
}

function importFilters(request: Query, facts: Offer) {
  const usage = usageType(facts)
  const controlledLoad = 'controlledLoad' in facts ? facts.controlledLoad : null
  const freeHours = listedHours(facts)
  const reasons: Reason[] = []
  if (request.usage !== 'any' && usage !== request.usage) reasons.push('usage')
  // The quote covers general use only. No separate terms were supplied.
  if (request.circuit !== 'unsure') {
    const needsCircuit = request.circuit === 'yes'
    const hasCircuit = controlledLoad === true
    if (hasCircuit !== needsCircuit) reasons.push('circuit')
  }
  if (request.freeHoursOnly && freeHours !== 'listed')
    reasons.push(freeHours === 'absent' ? 'no-free-hours' : 'uncertain-free-hours')
  return { usage, controlledLoad, freeHours, reasons }
}

// The remaining recurring families reject VPP mentions at admission.
// Silence cannot establish that the household may schedule its battery.
function membership(facts: Offer) {
  if (!('vpp' in facts)) return 'not-indicated'
  return 'enrolment' in facts.vpp ? facts.vpp.enrolment : facts.vpp.participation
}

function screen(request: Query, result: Row['result'], stars: Set<string>) {
  const { facts, exclusions } = result
  const imports = importFilters(request, facts)
  const { reasons } = imports
  if (request.shortlistOnly && !stars.has(facts.key)) reasons.unshift('not-shortlisted')
  const vppParticipation = membership(facts)
  if (request.noVppOnly && vppParticipation === 'assumed-required')
    reasons.push('vpp-assumed-required')
  const boost = eveningBoost(request, result)
  if (request.eveningBoostOnly && boost !== 'higher')
    reasons.push(boost === 'uncertain' ? 'uncertain-evening-boost' : 'no-evening-boost')
  if (exclusions.length) reasons.push('equipment-excluded')
  // The prototype omits Battery Earner without either system. Its actual
  // access conditions remain unresolved, even when the plan is pinned.
  if (facts.family === 'origin' && !request.home.solar && !request.home.battery)
    reasons.push('no-solar-or-battery-action')
  return { ...imports, vppParticipation, eveningBoost: boost }
}

/**
 * Identify the reviewed product independently of its display title. Flow
 * also uses the same pricing families for separately reviewed EV products.
 */
export function reviewedPlan(facts: Offer): Offer['family'] | 'happy-hour-ev' | 'flow-4free-ev' {
  const { family } = facts
  if (family !== 'happy-hour' && family !== 'flow-4free') return family
  if (!facts.requires.includes('ev')) return family
  return family === 'happy-hour' ? 'happy-hour-ev' : 'flow-4free-ev'
}

type Match = ReturnType<typeof screen>

function screenVersions(request: Query, rows: Row[], stars: Set<string>) {
  const byKey: Record<string, Match> = {}
  const alternativeKeys: string[] = []
  const screened = rows.map(({ result, annual, winter }) => {
    const { key } = result.facts
    const match = screen(request, result, stars)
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

  return { byKey, alternativeKeys, screened }
}

function retentionStatus(match: Match | undefined) {
  if (!match) return 'unavailable'
  return match.reasons.length ? 'outside-filters' : 'matching'
}

type Screened = ReturnType<typeof screenVersions>['screened']

function groupVersions(screened: Screened, kept: Set<string>) {
  const groups = []
  let free4: ReturnType<typeof suggest> = { period: 'review', keys: [] }
  for (const [plan, versions] of Map.groupBy(screened, (row) => row.plan)) {
    const [choice, conflict] = versions.filter((row) => kept.has(row.key))
    if (conflict) throw Error('Keep only one version per plan')
    const matches = versions.filter((row) => row.matches)
    const general = matches.filter((row) => !row.controlledLoad)
    const pool = general.length ? general : matches
    const [first] = pool
    if (!first) continue

    const suggestion = plan === 'free4' ? suggest(pool) : null
    if (suggestion) free4 = suggestion
    const automatic = {
      key: suggestion?.keys[0] ?? first.key,
      basis: suggestion?.period ?? ('catalogue' as const),
    }
    const inspectKey = choice?.matches ? choice.key : automatic.key
    groups.push({
      plan,
      versionKeys: versions.map((row) => row.key),
      matchingKeys: matches.map((row) => row.key),
      automatic,
      keptKey: choice?.key ?? null,
      inspectKey,
    })
  }
  return { groups, free4 }
}

/**
 * Choose one version to inspect per matching plan. A kept version takes
 * precedence only while it matches. Stars limit matches only in shortlist
 * mode. Free hours require a listed window, even for unpriced plans.
 * Evening boost compares the first listed evening credit with daytime
 * before storage losses. No VPP screens presumed membership requirements
 * independently of owner consent. Both filters need solar and a battery.
 * Filters leave the exact reference, prices and eligibility intact.
 *
 * Keep automatic choices separate, including every exact Free 4 cost tie.
 * @throws If more than one active version of the same plan is kept.
 */
export function filterOffers(request: Query, rows: Row[]) {
  const kept = new Set(request.keptKeys)
  const stars = new Set(request.starredKeys)
  // The prototype clears both hidden controls when either system is removed.
  const both = request.home.solar && request.home.battery
  const eveningBoostOnly = both && request.eveningBoostOnly
  const noVppOnly = both && request.noVppOnly
  const { byKey, alternativeKeys, screened } = screenVersions(
    { ...request, eveningBoostOnly, noVppOnly },
    rows,
    stars,
  )
  const retained = [...kept.union(stars)].map((key) => ({
    key,
    kept: kept.has(key),
    starred: stars.has(key),
    status: retentionStatus(byKey[key]),
  }))
  const { groups, free4 } = groupVersions(screened, kept)
  const groupedAlternativeKeys = groups
    .map((group) => group.inspectKey)
    .filter((key) => key !== request.current)
  const { usage, circuit, freeHoursOnly, shortlistOnly } = request
  return {
    filters: {
      usage,
      circuit,
      noVppOnly,
      freeHoursOnly,
      eveningBoostOnly,
      shortlistOnly,
      byKey,
      alternativeKeys,
      groups,
      groupedAlternativeKeys,
      retained,
    },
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
