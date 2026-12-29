import { analyse, reviewStatus } from '../ingest/review.ts'
import { load, retailerStatus } from '../ingest/snapshot.ts'
import { detail } from '../ingest/source.ts'
import { read } from '../ingest/store.ts'
import { preferences } from '../preferences.ts'
import { assessEffort } from './preferences.ts'
import { interpret } from './rules.ts'
import { normalise } from '../offer.ts'
import { assessEligibility } from '../eligibility.ts'
import type { Candidate } from '../comparison/compare.ts'

function cachedOffer(root: string, endpoint: string, id: string) {
  const snapshot = load(root)
  const retailer = snapshot?.data.retailers[endpoint]
  const entry = retailer?.plans?.find((p) => p.id === id)
  if (!retailer || !entry || !snapshot)
    throw Error(
      retailer?.deferred?.includes(id) ? 'Deferred wholesale candidate' : 'Unknown cached plan',
    )
  const d = detail.parse(JSON.parse(read(root, entry.detail.sha256).toString()).data)
  const scope = analyse(endpoint, d)
  const now = new Date()
  const freshness = retailerStatus(retailer, now.getTime())
  return {
    d,
    source: {
      snapshot: snapshot.id,
      endpoint,
      ...entry.detail,
      lastSuccess: retailer.lastSuccess,
      error: retailer.error,
      freshness,
    },
    review: { reviewId: scope.reviewId, ...reviewStatus(root, scope, freshness.stale, now) },
  }
}

/**
 * Bind the comparison candidate to the actual cached bytes and review state. A review can
 * explain an offer but cannot supply executable terms.
 */
export function cachedCandidate(root: string, endpoint: string, id: string) {
  const { d, source, review } = cachedOffer(root, endpoint, id)
  return {
    offer: normalise(d),
    capture: {
      snapshot: source.snapshot,
      endpoint,
      sha256: source.sha256,
      fetchedAt: source.fetchedAt,
      reviewId: review.reviewId,
      reviewState: review.state,
      reviewExpiresAt: review.state === 'approved' ? review.expiresAt : null,
    },
  } satisfies Candidate
}

/**
 * Read private evidence for a cached offer. Optional preferences describe the effort
 * required to use a benefit without changing the tariff interpretation.
 */
export function inspectOffer(root: string, endpoint: string, id: string, profile?: unknown) {
  const { d, source, review } = cachedOffer(root, endpoint, id)
  const plan = interpret(d)
  return {
    ...plan,
    source,
    review,
    effort: profile === undefined ? plan.effort : assessEffort(plan, preferences.parse(profile)),
  }
}

/**
 * Check eligibility at the supplied instant. The result includes private source and review
 * details so a reviewer can trace each pricing hold.
 */
export function assessOffer(
  root: string,
  endpoint: string,
  id: string,
  profile: unknown,
  at: string,
) {
  const { d, source, review } = cachedOffer(root, endpoint, id)
  const offer = normalise(d)
  const { interpretation, supply, priceTerms, blockers } = offer
  return {
    source,
    review,
    ...assessEligibility(offer, profile, at),
    interpretation,
    supply,
    priceTerms,
    blockers,
  }
}
