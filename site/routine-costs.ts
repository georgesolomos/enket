import type { Row } from './model.ts'
import { describeCost } from './ui/costs.ts'
import type { PlanGuide } from './ui/details.ts'
import type { Routine } from './ui/preferences.ts'
import { otherRoutine } from './routines.ts'
export function routineCosts(
  row: Row,
  scenario: 'solar' | 'winter',
  strategy: Routine,
  alternative: Row | undefined,
): PlanGuide['routines'] {
  const other = strategy === 'custom' ? 'custom' : otherRoutine(strategy)
  const labels = {
    balanced: 'Balanced',
    custom: 'Custom',
    'set-and-forget': 'Set and forget',
    'maximise-earnings': 'Maximise earnings',
  }
  const current = describeCost(row.annualAUD)
  if (!alternative || alternative.facts.key !== row.facts.key) return
  const comparison = describeCost(alternative.annualAUD)
  if (current.kind === 'missing' || comparison.kind === 'missing') return
  function action(plan: Row) {
    if (scenario === 'winter') {
      if (!plan.winter?.effort.includes('free-refill'))
        return plan.winter?.effort.includes('paid-refill') ? 'Early timer only' : 'No timers'
      return plan.winter.effort.includes('paid-refill') ? 'Two timers' : 'Midday timer only'
    }
    const actions = [...(plan.summer?.effort ?? []), ...(plan.winter?.effort ?? [])]
    if (actions.includes('stored-sale')) return 'Evening sales'
    if (actions.includes('paid-refill')) return 'Paid top-ups'
    return 'No evening sales'
  }
  if (action(row) === action(alternative)) return
  return [
    { routine: labels[strategy], value: current.text, kind: current.kind, action: action(row) },
    {
      routine: labels[other],
      value: comparison.text,
      kind: comparison.kind,
      action: action(alternative),
    },
  ]
}
