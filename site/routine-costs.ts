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
  if (
    !alternative ||
    alternative.facts.key !== row.facts.key ||
    row.blocks.length ||
    alternative.blocks.length
  )
    return
  const comparison = describeCost(alternative.annualAUD)
  if (current.kind === 'missing' || comparison.kind === 'missing') return
  const action = scenario === 'winter' ? winterTimers : changedActions
  const selected = action(row, alternative)
  const compared = action(alternative, row)
  if (selected === compared) return
  return [
    { routine: labels[strategy], value: current.text, kind: current.kind, action: selected },
    { routine: labels[other], value: comparison.text, kind: comparison.kind, action: compared },
  ]
}

function winterTimers({ winter }: Row) {
  const paid = winter?.effort.includes('paid-refill')
  if (winter?.effort.includes('free-refill')) return paid ? 'Two timers' : 'Midday timer only'
  return paid ? 'Early timer only' : 'No timers'
}

function solarActions(row: Row) {
  const effort = [...(row.summer?.effort ?? []), ...(row.winter?.effort ?? [])]
  return { paid: effort.includes('paid-refill'), sales: effort.includes('stored-sale') }
}

// Name only the differences. A Custom sale limit can leave the same paid timer on both sides.
function changedActions(row: Row, alternative: Row) {
  const { paid, sales } = solarActions(row)
  const other = solarActions(alternative)
  if (paid === other.paid) return sales ? 'Evening sales' : 'No evening sales'
  if (sales === other.sales) return paid ? 'Paid top-up timer' : 'No paid top-ups'
  if (paid) return sales ? 'Paid top-up timer and evening sales' : 'Paid top-up timer only'
  return sales ? 'Evening sales only' : 'No paid top-ups or evening sales'
}
