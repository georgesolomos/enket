import type { DailyVersion } from './terms.ts'

type DailyTerms = Pick<
  DailyVersion,
  'endpoint' | 'offerType' | 'planId' | 'lastUpdated' | 'effectiveFrom' | 'effectiveTo'
>
export type DailyRevision = DailyTerms & {
  controlledLoadTypes: readonly ('singleRate' | 'timeOfUseRates')[]
  meterTypes: readonly string[]
  clock: DailyVersion['freeWindow']['clock']
  season: DailyVersion['freeWindow']['season']
  tail: string | null
  controlledLoadDates?: { from: string; through: string } | undefined
  eligibility?: 'reviewed-other' | 'existing-smart-meter' | undefined
  marketHours?: 'listed' | '11:00' | '23:00' | undefined
  primaryLoadReview?: true | undefined
  fixedPriceReview?: true | undefined
  solarSharer?:
    | undefined
    | {
        period: 'P1Y' | 'P1D'
        listedBlockKWh: 24 | null
        retailerDailyKWh: number | null
        billingPeriodAverageKWhPerDay?: number | undefined
        retailerBatteryCharging?: 'included-in-primary-load' | undefined
        localClockReview?: true | undefined
        retainIncompleteTier?: true | undefined
        namedExcess?: NonNullable<DailyVersion['freeWindow']['namedExcess']> | undefined
      }
  checks: readonly string[]
}
type DailyFacts = DailyTerms &
  Pick<
    DailyVersion,
    | 'fixedOffer'
    | 'controlledLoadBlocks'
    | 'controlledLoad'
    | 'controlledLoadDates'
    | 'meterTypes'
    | 'freeWindow'
  >

// Postcode and distributor are fixed by the catalogue. Resolve identity
// before checking terms so conflicting entries cannot authorise each other.
export type Identity = { endpoint: string; planId: string; lastUpdated: string }
/** Resolve one exact review before comparing circuit or offer terms. */
export function findRevision(revisions: readonly DailyRevision[], v: Identity) {
  const [r, duplicate] = revisions.filter(
    (r) => v.endpoint === r.endpoint && v.planId === r.planId && v.lastUpdated === r.lastUpdated,
  )
  return duplicate ? undefined : r
}

function matchesNamedExcess(rule: DailyRevision['solarSharer'], window: DailyFacts['freeWindow']) {
  const named = window.namedExcess
  const expected = rule?.namedExcess
  if (!expected) return named === undefined
  if (named === undefined) return false
  if (named === null) return true // A missing price need not invalidate a verified quantity.
  return (
    !!window.reviewedSolarSharer &&
    named.band === expected.band &&
    named.audPerKWh === expected.audPerKWh
  )
}

function matchesAllowance(review: DailyRevision, window: DailyFacts['freeWindow']) {
  const rule = review.solarSharer
  if (!matchesNamedExcess(rule, window)) return false
  if (!rule)
    return (
      window.period === 'P1D' &&
      window.reviewedSolarSharer === undefined &&
      window.listedBlockKWh === undefined &&
      (window.excessAUDPerKWh === null || window.excessAUDPerKWh === review.tail)
    )

  // An incomplete listing can retain its physical window only on a hold.
  if (review.offerType !== 'STANDING') return false
  const { reviewedSolarSharer, listedBlockKWh, excessAUDPerKWh } = window
  if (reviewedSolarSharer === undefined || window.period !== rule.period) return false
  if (window.assumption !== null || window.listedDailyKWh !== null) return false

  const incomplete = rule.retainIncompleteTier === true && !reviewedSolarSharer
  const omittedBlock = incomplete && listedBlockKWh === undefined
  if (!omittedBlock && (listedBlockKWh ?? null) !== rule.listedBlockKWh) return false
  if (incomplete && excessAUDPerKWh === null) return true
  return excessAUDPerKWh === review.tail
}

function matchesHours(review: DailyRevision, window: DailyFacts['freeWindow']) {
  // A reviewed market tier can only support the single-day hypothesis.
  if (review.marketHours === 'listed') {
    const hasAssumption = window.assumption !== null
    return window.hoursHold === null && window.reviewedMarketTerms === hasAssumption
  }
  if (window.reviewedMarketTerms !== undefined) return false
  if (review.offerType === 'STANDING') return window.hoursHold === null
  // Losing a disputed incentive must never unlock the structured hours.
  return (
    window.assumption === null &&
    window.hoursHold !== null &&
    (window.hoursHold.reason === 'unverified-hours' ||
      window.hoursHold.incentiveFrom === review.marketHours)
  )
}

function matchesCircuit(review: DailyRevision, facts: DailyFacts) {
  const controlled = review.controlledLoadTypes.length > 0
  return (
    facts.controlledLoadBlocks === review.controlledLoadTypes.length &&
    facts.controlledLoad === controlled &&
    facts.controlledLoadDates?.from === review.controlledLoadDates?.from &&
    facts.controlledLoadDates?.through === review.controlledLoadDates?.through &&
    facts.meterTypes.length === review.meterTypes.length &&
    facts.meterTypes.every((m, i) => m === review.meterTypes[i])
  )
}

/**
 * Admit only a unique exact revision whose timing, tier and circuit match.
 * A failed match cannot supply a free allowance or resolve disputed hours.
 */
export function createDailyLookup(revisions: readonly DailyRevision[]) {
  return (facts: DailyFacts) => {
    const review = findRevision(revisions, facts)
    if (!review) return undefined
    const window = facts.freeWindow
    if (facts.offerType !== review.offerType) return undefined
    if (review.fixedPriceReview) {
      if (facts.fixedOffer === undefined) return undefined
      if (facts.fixedOffer === null && window.reviewedSolarSharer) return undefined
    } else if (facts.fixedOffer !== undefined) return undefined

    if (!matchesHours(review, window)) return undefined
    if (!matchesCircuit(review, facts)) return undefined
    if (facts.effectiveFrom !== review.effectiveFrom) return undefined
    if (facts.effectiveTo !== review.effectiveTo) return undefined

    if (window.clock !== review.clock) return undefined
    if (window.season.from !== review.season.from) return undefined
    if (window.season.through !== review.season.through) return undefined
    return matchesAllowance(review, window) ? review : undefined
  }
}
