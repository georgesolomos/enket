import { crossovers } from './crossover.ts'
import { compareSelection } from './ordering.ts'
import { recommend, explanations } from './actions.ts'
import { filterOffers } from './filters.ts'
import type { evaluate } from './recurring.ts'
import type { reference } from './reference.ts'
import type { RecurringContext } from './season.ts'
import type { HomeRequest } from './day.ts'

/** Test the inclusive start and exclusive end at a decision instant in milliseconds. */
export function activeAt(
  revision: { effectiveFrom: string; effectiveTo: string | null },
  at: number,
) {
  return (
    Date.parse(revision.effectiveFrom) <= at &&
    (revision.effectiveTo === null || at < Date.parse(revision.effectiveTo))
  )
}

/** Return every exact active match, or null when the household did not request a lookup. */
export function lookupKeys(
  active: { planId: string; endpoint: string; key: string }[],
  lookup: HomeRequest['lookup'],
) {
  if (!lookup) return null
  return active
    .filter(
      (v) =>
        v.planId === lookup.planId &&
        (lookup.endpoint === undefined || v.endpoint === lookup.endpoint),
    )
    .map((v) => v.key)
}

/** Keep an exact reference independent of the recurring pool, even in a dated-only catalogue. */
export function selectionSummary(
  context: Pick<RecurringContext, 'request' | 'settings'>,
  recurring: ReturnType<typeof evaluate>[],
  baseline: ReturnType<typeof reference>,
) {
  const { request } = context
  const selection = filterOffers(request, recurring)
  const recommendations = recommend(request, selection.filters, recurring)
  const comparison = compareSelection(
    request.sort,
    recurring,
    baseline,
    selection.filters,
    recommendations,
  )
  return {
    reference: baseline,
    ...selection,
    recommendations,
    comparison,
    explanations: explanations(request.home, recurring),
    crossovers: crossovers(recurring, comparison.comparableKeys, context),
  }
}
