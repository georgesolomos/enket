import type { Day, Row, Season } from './model.ts'
import { amount, energy, words, list } from './format.ts'

type Fact = { label: string; value: string; cost?: string; note: string }
type Daily = Pick<Day, 'netAUD' | 'excessHouseKWh'>
type Offer = Pick<Row, 'label' | 'annualAUD'> & Partial<Record<Season, Daily | null>>
function reasons(cost: Row['annualAUD'] | undefined) {
  return cost?.status === 'held' ? cost.reasons : []
}

function season(rows: Offer[], period: Season) {
  const label = period === 'summer' ? 'Summer' : 'Winter'
  const priced = rows.filter((row) => row[period]?.netAUD.status === 'indicative')
  if (priced.length === rows.length)
    return { label, value: 'Daily costs available', note: 'See daily estimates in the plan rows.' }
  if (priced.length > 1)
    return { label, value: 'Some daily costs available', note: 'Check the gaps in the plan rows.' }
  const missing = rows.filter((row) => row[period]?.netAUD.status === 'held')
  const holds = missing.flatMap((row) => reasons(row[period]?.netAUD))
  const issue = words(holds) || 'Daily cost unavailable'
  const only = priced[0]
  const cost = only?.[period]?.netAUD
  if (only && cost?.status === 'indicative') {
    const other = list(missing.map((row) => row.label))
    return {
      label,
      value: only.label,
      cost: amount(cost.value) + '/day',
      note: other + ' · ' + issue,
    }
  }
  // A connection limit can also withhold the excess quantity.
  const excess = missing.find((row) => Number(row[period]?.excessHouseKWh) > 0)?.[period]
    ?.excessHouseKWh
  let note = 'Review the plan details.'
  if (holds.includes('import-limit')) note = 'This routine can’t cover all home use.'
  if (excess && holds.includes('unknown-excess'))
    note = energy(excess) + ' above the daily allowance.'
  return { label, value: issue, note }
}

/** Explain the matching plans when fewer than two annual costs are usable.
 * A physical limit alone never calls for a question about the retailer's price. */
export function partialSummary(rows: Offer[], importLimitKW: number | undefined, limit?: number) {
  const holds = rows.flatMap((row) => reasons(row.annualAUD))
  const only = rows.find((row) => row.annualAUD.status === 'indicative')
  const excess = holds.includes('unknown-excess')
  let note = 'See the available estimates below.'
  if (excess) note = 'Check the price above the shared allowance.'
  if (holds.includes('import-limit') && importLimitKW !== undefined)
    note = 'Your home needs more than the ' + importLimitKW + ' kW import limit.'
  const annual =
    only && only.annualAUD.status === 'indicative'
      ? {
          label: 'Only yearly estimate',
          value: only.label,
          note:
            amount(only.annualAUD.value) +
            ' per year at listed rates. Other matching costs are unavailable.',
        }
      : { label: 'Yearly comparison', value: 'Unavailable', note }
  return {
    title: 'Plan picks',
    facts: [annual, season(rows, 'summer'), season(rows, 'winter')] satisfies [Fact, Fact, Fact],
    check: excess
      ? 'What rate applies above the shared ' +
        (limit ? limit + ' kWh per day' : 'daily allowance') +
        '?'
      : undefined,
  }
}
