import { aud, type HomeRequest } from './day.ts'
import type { evaluate } from './recurring.ts'

type AnnualRow = {
  annual: bigint | null
  result: { facts: { key: string }; annualAUD: ReturnType<typeof evaluate>['result']['annualAUD'] }
}

/**
 * Preserve the exact current revision even when filters hide its alternatives.
 * Positive savings mean switching costs less. Subtract before rounding and
 * withhold a comparison when either annual cost is unavailable.
 */
export function reference(
  request: Pick<HomeRequest, 'current' | 'home' | 'circuit'>,
  catalogue: { postcode: string; versions: { key: string }[] },
  rows: AnnualRow[],
) {
  const key = request.current
  if (!key) return null
  const held = (...reasons: string[]) => ({ key, status: 'held' as const, reasons })
  if (request.home.postcode !== catalogue.postcode) return held('unsupported-postcode')
  const pinned = rows.find((row) => row.result.facts.key === key)
  if (!pinned)
    return held(
      catalogue.versions.some((version) => version.key === key)
        ? 'outside-effective-dates'
        : 'missing-revision',
    )
  const { annualAUD } = pinned.result
  if (annualAUD.status === 'held') return held(...annualAUD.reasons)
  if (request.circuit === 'yes') return held('controlled-load')

  // An indicative annual amount is formatted from this exact total.
  const currentCost = pinned.annual!
  const savingsAUD: Record<string, string> = {}
  for (const row of rows) {
    if (row === pinned || row.annual === null) continue
    savingsAUD[row.result.facts.key] = aud(currentCost - row.annual)
  }
  return { key, status: 'indicative' as const, annualAUD: annualAUD.value, savingsAUD }
}
