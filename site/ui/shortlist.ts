import type { Model, Season } from '../model.ts'
import { describeCost, type Estimate } from './costs.ts'
import { describeDifference } from './savings.ts'

type Comparison = Model['comparison']
type Pair = Comparison['selectedPair']
type Period = 'annual' | Season

/** The shared row heading gives the period. A credit carries its own
 * label instead of a second minus sign, including credits under one cent. */
export function shortlistCost(value: Estimate, period: Period) {
  const estimate = describeCost(value)
  if (estimate.kind === 'missing') return { text: 'Unavailable', reason: estimate.reason }
  const amount = estimate.text.replace('−', '')
  if (period === 'annual') return { text: amount + ' ' + estimate.kind }
  return { text: amount + (estimate.kind === 'credit' ? ' credit per day' : ' per day') }
}

/** Use a pair in the requested order. Daily costs are rounded independently
 * and cannot establish either a seasonal difference or a tie. */
export function pairLabel(pair: Pair, period: Period, key: string) {
  if (pair.status !== 'indicative' || !pair.keys.includes(key)) return ''
  const gap = period === 'annual' ? pair : pair[period]
  if (gap.tie) return 'Same cost'
  if (gap.cheaperKey !== key) return ''
  const suffix = period === 'annual' ? ' over the year' : ' over ' + period
  const close = period === 'annual' && pair.close ? ' · Close estimate' : ''
  return describeDifference(gap, key) + suffix + close
}

/** The worker supplies one leader and a tie flag per period. Only request
 * exact pairs for a tied period, so every joint leader gets the same label. */
export function shortlistLeaders(
  comparison: Pick<
    Comparison,
    | 'annualPick'
    | 'summerPick'
    | 'winterPick'
    | 'summerTie'
    | 'winterTie'
    | 'leadingPair'
    | 'comparableKeys'
  >,
  pairFor: (keys: [string, string]) => Pair,
) {
  const { annualPick, summerPick, winterPick, summerTie, winterTie, leadingPair, comparableKeys } =
    comparison
  const pairs = new Map<string, Pair>()
  function leaders(period: Period, first: string | null, tied: boolean) {
    if (!first || leadingPair.status !== 'indicative') return []
    if (!tied) return [first]
    return comparableKeys.filter((key) => {
      if (key === first) return true
      const id = [first, key].sort().join(':')
      const pair = pairs.get(id) ?? pairFor([first, key])
      pairs.set(id, pair)
      return pair.status === 'indicative' && (period === 'annual' ? pair.tie : pair[period].tie)
    })
  }
  return {
    annual: leaders('annual', annualPick, leadingPair.status === 'indicative' && leadingPair.tie),
    summer: leaders('summer', summerPick, summerTie),
    winter: leaders('winter', winterPick, winterTie),
  }
}
