import type { Model } from '../model.ts'
import { describeDifference } from './savings.ts'

/** Map signed daily AUD to percentages on a shared axis. An all-zero
 * comparison still has a zero line, with no visible bars. */
export function costScale(values: number[]) {
  const low = Math.min(0, ...values)
  const span = Math.max(0, ...values) - low || 1
  function bar(value: number) {
    return {
      left: ((Math.min(0, value) - low) * 100) / span,
      width: (Math.abs(value) * 100) / span,
    }
  }
  return { zero: bar(0).left, bar }
}

type Picks = Pick<Model['comparison'], 'annualPick' | 'summerPick' | 'winterPick' | 'leadingPair'>
type Pair = Picks['leadingPair']
const periods = { summer: 'Oct–Mar', winter: 'Apr–Sep' } as const

/** Compare each whole season with staying on the annual pick. Only ask for
 * another exact pair when a seasonal leader falls outside the annual pair.
 * A missing difference cannot show that switching has no benefit. */
export function seasonalChoice(
  picks: Picks,
  name: (key: string) => string,
  pairFor: (keys: [string, string]) => Pair,
) {
  const { annualPick, summerPick, winterPick, leadingPair } = picks
  if (leadingPair.status !== 'indicative' || !annualPick || !summerPick || !winterPick) return
  const annual = name(annualPick)
  const next = name(leadingPair.keys[1])
  const difference = describeDifference(leadingPair, annualPick).toLowerCase()
  const year = leadingPair.tie
    ? `${annual} and ${next} tie for the lowest yearly cost.`
    : `${annual} costs ${difference} than ${next} over the year.` +
      (leadingPair.close ? ' Close estimate.' : '')

  const changes = []
  for (const season of ['summer', 'winter'] as const) {
    const pick = season === 'summer' ? summerPick : winterPick
    if (pick === annualPick) continue
    const pair = pick === leadingPair.keys[1] ? leadingPair : pairFor([annualPick, pick])
    if (pair.status !== 'indicative') return
    const gap = pair[season]
    // A different first name can be tied with the annual pick.
    if (gap.tie) continue
    const less = describeDifference(gap, pick).toLowerCase()
    changes.push(`${name(pick)} costs ${less} than ${annual} over ${season} (${periods[season]}).`)
  }
  const seasons = changes.length
    ? changes.join(' ') +
      ' Before switching twice, check eligibility, fees, and whether you can return at the same rates.'
    : `${annual} matches the lowest cost in both seasons. Switching wouldn’t lower the estimate.`
  return { year, seasons }
}
