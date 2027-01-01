import { participationReview } from './participation-reviews.ts'
import { classifyVpp } from './vpp.ts'
import type { Detail } from '../ingest/source.ts'
import { extract, zero, type Band, type Issue } from './bands.ts'

type Basis = 'published' | 'adjusted' | 'wholesale' | 'unresolved'
type Pricing = { basis: Basis; source: string; bands: Band[]; issues: Issue[] }
const root = '/electricityContract'
const text = (v: unknown) => (typeof v === 'string' ? v : '')
const objects = (v: unknown): Record<string, unknown>[] =>
  Array.isArray(v) ? v.map((x) => (x && typeof x === 'object' ? x : {})) : []

// These patterns flag uncertainty in one price clause. A reference to
// a market adjustment can stand alone. Estimates need a direction within
// 50 characters so a distant consumption estimate need not hold a rate.
const marketLinked = /wholesale|spot price/i
const estimatedRate =
  /(?:usage|import|purchase|export|feed[- ]in)[^.]{0,50}estimate|estimated? (?:usage|import|purchase|export|feed[- ]in)/i
const adjustment = /price efficiency adjustment|monthly PEA\b/i
const exportsMentioned = /\bexports?\b|feed[- ]in/i
const importsMentioned = /\b(?:usage|imports?|buy|purchases?)\b/i

// A general electricity rate describes purchases. Keep explicit sale rates
// separate, and leave the original text intact for review.
function priceClauses(value: unknown) {
  const rates = text(value)
    .replace(/\b(exports?|feed[- ]in) electricity (rates?|prices?)\b/gi, '$1 $2')
    .replace(/\belectricity (rates?|prices?)\b(?! for exports?\b)/gi, 'import $1')

  // Separate a new subject after a price statement. Keep shared subjects
  // such as “electricity rates and export rates are estimates” together.
  const nextSubject =
    /\b(?:but|while|whereas|(?<=fixed |estimated |estimates? )and)\s+(?=annual consumption|usage|imports?|exports?|feed[- ]in)/gi
  return rates.replace(nextSubject, '.').split(/[.;\n]/)
}

// Match the direction within the same clause. Separate statements about
// buying and selling can describe entirely different pricing models.
function wordingRestriction(detail: Detail, side: 'import' | 'export') {
  for (const key of ['variation', 'terms'] as const) {
    const path = root + '/' + key
    for (const clause of priceClauses(detail.electricityContract[key])) {
      const buying = importsMentioned.test(clause)
      const selling = exportsMentioned.test(clause)
      if (side === 'export' && !selling) continue
      if (side === 'import' && selling && !buying) continue
      if (adjustment.test(clause))
        return { basis: 'adjusted' as const, path, reason: 'Price depends on a market adjustment' }
      if (!buying && !selling) continue
      if (marketLinked.test(clause))
        return {
          basis: 'wholesale' as const,
          path,
          reason: 'Market-linked pricing requires separate analysis',
        }
      if (estimatedRate.test(clause))
        return {
          basis: 'unresolved' as const,
          path,
          reason: 'Confirm actual pricing before comparing',
        }
    }
  }
  return null
}

type Withhold = (basis: Basis, path: string, reason: string) => Pricing

function exportRestriction(detail: Detail, source: string, withhold: Withhold) {
  if (/wholesale export|export spot price/i.test(detail.displayName))
    return withhold('wholesale', '/displayName', 'Market-linked exports require separate analysis')
  if (/export estimate/i.test(detail.displayName))
    return withhold('unresolved', '/displayName', 'Verify actual feed-in pricing')
  for (const [index, f] of objects(detail.electricityContract['solarFeedInTariff']).entries()) {
    const description = text(f['displayName']) + ' ' + text(f['description'])
    if (adjustment.test(description))
      return withhold('adjusted', source + '/' + index, 'Feed-in price depends on an adjustment')
    if (/wholesale|spot price|estimate/i.test(description))
      return withhold(
        marketLinked.test(description) ? 'wholesale' : 'unresolved',
        source + '/' + index,
        'Feed-in figure may be an estimate or indexed price',
      )
  }
  return null
}

function importRestriction(detail: Detail, withhold: Withhold) {
  if (detail.brand.toLowerCase() === 'flow-power' && detail['type'] !== 'STANDING')
    return withhold('unresolved', '/brand', 'Confirm the import adjustment for this market offer')
  if (
    /estimate|wholesale|spot price/i.test(detail.displayName) &&
    !/wholesale export|export (?:estimate|spot price)/i.test(detail.displayName)
  )
    return withhold(
      'unresolved',
      '/displayName',
      'Confirm actual usage pricing before comparing imports',
    )
  return null
}

function pricing(
  detail: Detail,
  side: 'import' | 'export',
  raw: ReturnType<typeof extract>,
): Pricing {
  const contract = detail.electricityContract
  const { bands, issues } = raw
  const buying = side === 'import'
  const source = root + (buying ? '/tariffPeriod' : '/solarFeedInTariff')
  // A market adjustment on imports can coexist with a usable export credit. Check each
  // direction against its own evidence.
  function withhold(basis: Basis, path: string, reason: string): Pricing {
    return { basis, source: path, bands: [], issues: [...issues, { path, reason }] }
  }
  if (detail.brand.toLowerCase() === 'amber')
    return withhold('wholesale', '/brand', 'Wholesale pricing is outside scheduled comparisons')
  const restriction = wordingRestriction(detail, side)
  if (restriction) return withhold(restriction.basis, restriction.path, restriction.reason)
  if (buying) {
    const held = importRestriction(detail, withhold)
    if (held) return held
  } else {
    const held = exportRestriction(detail, source, withhold)
    if (held) return held
  }
  if (!bands.length) return withhold('unresolved', source, 'No usable rate supplied')
  if (bands.some((b) => b.windows) && !['LOCAL', 'AEST'].includes(text(contract['timeZone'])))
    issues.push({ path: root + '/timeZone', reason: 'Verify the contract clock' })
  if (!buying && bands.length > 1) {
    const keys = bands.map((b) => JSON.stringify([b.startDate, b.endDate, b.windows]))
    if (new Set(keys).size !== keys.length)
      issues.push({
        path: source,
        reason: 'Multiple entries share a window. Verify tier order and scheme eligibility',
      })
  }
  return { basis: 'published', source, bands, issues }
}

// A statement may raise several questions. Keep the original order of
// findings within each source field. Only termsOf matches whole clauses.
const claimPatterns = [
  [/\bvpp\b|virtual power plant/i, 'vpp'],
  [/critical peak|dispatch event|peak event/i, 'event'],
  [
    /super export|(?:peak|premium|boosted) (?:solar )?feed.in|export credit|cents?\/kwh applies to the first .*exports/i,
    'premium-export',
  ],
  [
    /imports? (?:are |is )?(?:less|below|0\.)|(?:avoid|zero|low|no) (?:grid )?import/i,
    'low-import',
  ],
  [
    /\bfree (?:electricity|usage|power|charging|energy)|(?:\$0\.00|\b0c\/kwh) (?:for|between|applies|\d)|hours? (?:of )?free\b/i,
    'free-import',
  ],
] as const

/**
 * Find possible benefits and control requirements in retailer prose. Keep the original
 * statement and path for review because a keyword match cannot establish entitlement.
 */
export function claims(d: Detail) {
  const c = d.electricityContract
  const findings: Array<{
    path: string
    kind: (typeof claimPatterns)[number][1]
    statement: string
  }> = []
  function inspect(path: string, statement: string) {
    for (const [pattern, kind] of claimPatterns) {
      if (pattern.test(statement)) findings.push({ path, kind, statement })
    }
  }
  inspect('/displayName', d.displayName)
  for (const key of ['terms', 'variation']) inspect(root + '/' + key, text(c[key]))
  for (const key of ['incentives', 'discounts', 'eligibility']) {
    objects(c[key]).forEach((item, i) => {
      for (const field of ['description', 'eligibility', 'displayName', 'information']) {
        const s = text(item[field])
        if (s) inspect(root + '/' + key + '/' + i + '/' + field, s)
      }
    })
  }
  return findings
}

// A cap is a hint. Only recognise the reward templates when the whole clause matches.
function termsOf(lead: ReturnType<typeof claims>[number]) {
  const s = lead.statement.trim()
  const cap = s.match(
    /\b(?:up to|limit of|capped at)\s+(\d+(?:\.\d+)?)\s*kWh\s*\/\s*(?:hour|hr)\b/i,
  )
  if (lead.kind === 'free-import' && cap)
    return { kind: 'hourly-cap' as const, kWhPerHour: cap[1]!, path: lead.path }
  const premium = s.match(
    /^(\d+(?:\.\d+)?) cents\/kWh applies to the first (\d+(?:\.\d+)?) kWh of exports between (\d{1,2}(?::\d\d)?[ap]m)-(\d{1,2}(?::\d\d)?[ap]m) \(Local Time\) everyday, and is inclusive of any other Feed-in tariff as applicable in Energy Plan\.$/i,
  )
  if (lead.kind === 'premium-export' && premium)
    return {
      kind: 'inclusive-export' as const,
      centsPerKWh: premium[1]!,
      dailyKWh: premium[2]!,
      fromLocal: premium[3]!,
      toLocal: premium[4]!,
      path: lead.path,
    }
  const limit = s.match(
    /^\$(\d+(?:\.\d+)?)\/Day when imports are (\d+(?:\.\d+)?) kWh\/hour or less, between (\d{1,2}[ap]m)-(\d{1,2}[ap]m) \(Local Time\)\.$/i,
  )
  if (lead.kind === 'low-import' && limit)
    return {
      kind: 'low-import' as const,
      audPerDay: limit[1]!,
      maxKWhPerHour: limit[2]!,
      fromLocal: limit[3]!,
      toLocal: limit[4]!,
      path: lead.path,
    }
  return undefined
}

function demandCharges(c: Detail['electricityContract'], imports: Pricing) {
  const demand: string[] = []
  for (const [index, period] of c.tariffPeriod.entries()) {
    const charges = period['demandCharges']
    const declared = period.rateBlockUType === 'demandCharges'
    if (!declared && (charges === undefined || (Array.isArray(charges) && !charges.length)))
      continue
    const path = root + '/tariffPeriod/' + index + '/demandCharges'
    demand.push(path)
    const validList =
      Array.isArray(charges) &&
      charges.length > 0 &&
      charges.every((v) => v !== null && typeof v === 'object' && !Array.isArray(v))
    imports.issues.push({
      path,
      reason: validList
        ? 'Peak demand can add charges beyond energy rates'
        : 'Missing or malformed demand charges. Confirm the demand terms.',
    })
  }
  return demand
}

// Examine the raw observations even when the purchase model is held.
// A later zero tier or a prose cap needs review before it can be used.
function freeWindows(bands: Band[], published: boolean, clock: string, hasHourlyCap: boolean) {
  const knownClock = ['LOCAL', 'AEST'].includes(clock)
  return bands.flatMap((band) => {
    const windows = band.windows
    if (!windows) return []
    return band.rates.flatMap((rate, index) => {
      if (!zero(rate.unitPrice)) return []
      const firstTier = index === 0 && !hasHourlyCap
      const listed = published && knownClock && rate.measureUnit && band.period && firstTier
      return [
        {
          path: band.path + '/rates/' + index,
          windows,
          startDate: band.startDate,
          endDate: band.endDate,
          unitPrice: rate.unitPrice,
          measureUnit: rate.measureUnit,
          volume: rate.volume,
          period: band.period,
          status: listed ? ('listed' as const) : ('verify' as const),
        },
      ]
    })
  })
}

// Price-related effort comes first. A held import rate can still
// require timing if the original listing mentions a free window.
function pricingEffort(
  imports: Pricing,
  exports: Pricing,
  freeImport: ReturnType<typeof freeWindows>,
  demand: string[],
) {
  const effort: Array<{
    kind: 'market' | 'schedule' | 'demand' | 'threshold' | 'events' | 'control'
    appliesTo: 'imports' | 'exports' | 'benefit' | 'eligibility'
    action: string
    paths: string[]
  }> = []
  for (const [appliesTo, prices] of [
    ['imports', imports],
    ['exports', exports],
  ] as const) {
    if (prices.basis === 'adjusted' || prices.basis === 'wholesale')
      effort.push({
        kind: 'market',
        appliesTo,
        action: 'Adapting to market prices may need forecasts or automation',
        paths: [prices.source],
      })
    const paths = prices.bands.filter((b) => b.windows).map((b) => b.path)
    if (appliesTo === 'imports' && !paths.length) paths.push(...freeImport.map((b) => b.path))
    if (paths.length)
      effort.push({
        kind: 'schedule',
        appliesTo,
        action:
          appliesTo === 'imports'
            ? 'Time flexible consumption around the tariff'
            : 'Time exports and check available energy above reserve',
        paths,
      })
  }
  if (demand.length)
    effort.push({
      kind: 'demand',
      appliesTo: 'imports',
      action: 'Manage coincident loads during demand windows',
      paths: demand,
    })
  return effort
}

/**
 * Interpret import and export prices independently. A listed zero is a lead
 * until the applicable clock, tier, usage limits, and eligibility are checked.
 */
export function interpret(detail: Detail) {
  const raw = extract(detail.electricityContract, 'import')
  const imports = pricing(detail, 'import', raw)
  const exports = pricing(detail, 'export', extract(detail.electricityContract, 'export'))
  const leads = claims(detail)
  const vpp = classifyVpp(
    participationReview(detail),
    leads.filter((l) => l.kind === 'vpp'),
  )
  const unverifiedTerms = leads.map(termsOf).filter((x) => x !== undefined)
  const contract = detail.electricityContract
  const demand = demandCharges(contract, imports)
  const clock = text(contract['timeZone'])
  const hasHourlyCap = unverifiedTerms.some((term) => term.kind === 'hourly-cap')
  const freeImport = freeWindows(raw.bands, imports.basis === 'published', clock, hasHourlyCap)
  const timedExport = exports.bands.filter((b) => b.windows).map((b) => b.path)
  const effort = pricingEffort(imports, exports, freeImport, demand)
  const optionalVpp = vpp.participation === 'optional'
  for (const [lead, kind, appliesTo, action] of [
    [
      'low-import',
      'threshold',
      'benefit',
      'Check short bursts of grid use against the reward threshold',
    ],
    ['event', 'events', 'benefit', 'Confirm event participation and how dispatch is triggered'],
    [
      'vpp',
      'control',
      optionalVpp ? 'benefit' : 'eligibility',
      optionalVpp
        ? 'Check which rewards require joining the optional VPP'
        : 'Assume VPP participation and check retailer dispatch rights',
    ],
  ] as const) {
    const paths = leads.filter((l) => l.kind === lead).map((l) => l.path)
    if (paths.length) effort.push({ kind, appliesTo, action, paths })
  }

  return {
    format: 'enket.interpretation' as const,
    version: 1 as const,
    planId: detail.planId,
    name: detail.displayName,
    brand: detail.brand,
    lastUpdated: detail.lastUpdated,
    clock: clock || null,
    imports,
    exports,
    freeImport,
    timedExport,
    leads,
    unverifiedTerms,
    vpp,
    effort,
  }
}
export type Interpretation = ReturnType<typeof interpret>
