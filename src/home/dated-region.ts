import { example, type request } from './day.ts'
import { regionalDay } from './regional-day.ts'
import type { RegionalReview } from './regional-reviews.ts'
import { reference } from './reference.ts'
import { activeAt, lookupKeys, selectionSummary } from './selection.ts'

type Entry = { key: string; postcode: string; review: RegionalReview }

function emptyReason(versions: number, active: number) {
  if (!versions) return 'no-reviewed-plans'
  if (!active) return 'outside-effective-dates'
  return null
}

/**
 * Present exact dated references without manufacturing recurring alternatives.
 * The two fixed days compare the same load. Neither gives a price for the year.
 */
export function compareDatedRegion(entries: Entry[], query: ReturnType<typeof request.parse>) {
  const { postcode } = query.home
  const settings = example(query)
  const versions = entries.filter((entry) => entry.postcode === postcode)
  const active = versions.filter(({ review }) => activeAt(review, Date.parse(query.at)))
  const rows = active.map(({ review, key }) => {
    const { keys: _, checks, ...facts } = structuredClone(review)
    const result = {
      facts: { ...facts, key, postcode },
      eligibility: 'needs-confirmation' as const,
      gridPermission: 'unknown' as const,
      storedExportPermission: 'unknown' as const,
      directExportPermission: 'unknown' as const,
      checks: [...checks],
      scope: 'general-use-only' as const,
      comparisonOnly: true,
      annualAUD: { status: 'held' as const, reasons: ['dated-example'] },
      datedExamples: {
        january: regionalDay(review, '2027-01-12', settings),
        june: regionalDay(review, '2027-06-12', settings),
      },
    }
    return { annual: null, result }
  })
  const baseline = reference(query, { postcode, versions }, rows)
  return {
    coverage: 'dated' as const,
    at: query.at,
    assumptions: settings,
    emptyReason: emptyReason(versions.length, active.length),
    versions: Object.fromEntries(rows.map(({ result }) => [result.facts.key, result])),
    lookup: lookupKeys(
      rows.map((row) => row.result.facts),
      query.lookup,
    ),
    ...selectionSummary({ request: query, settings }, [], baseline),
  }
}
