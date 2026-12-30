import type { Row } from '../model.ts'
import { amount, words } from '../format.ts'

export type Estimate = Row['annualAUD'] | null

/** Format a worker estimate in AUD. Keep the direction of sub-cent amounts in the label. */
export function describeCost(estimate: Estimate) {
  if (estimate?.status === 'held') {
    return { kind: 'missing', reason: words(estimate.reasons) || null } as const
  }
  const value = Number(estimate?.value)
  if (!estimate?.value.trim() || !Number.isFinite(value)) {
    return { kind: 'missing', reason: null } as const
  }
  const subCent = value !== 0 && Math.abs(value) < 0.01
  return {
    kind: value < 0 ? 'credit' : 'cost',
    text: subCent ? 'Under 1¢' : amount(estimate.value),
    subCent,
  } as const
}
