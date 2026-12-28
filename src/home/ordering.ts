import { aud, type request } from './day.ts'
import type { recommend } from './actions.ts'
import type { evaluate } from './recurring.ts'
import type { filterOffers } from './filters.ts'
import type { reference } from './reference.ts'

type Period = 'annual' | 'summer' | 'winter'
type Sort = ReturnType<typeof request.parse>['sort']
type Row = { key: string } & Record<Period, bigint | null>
type Alternative = Row & { retailer: string; name: string }
type Complete = { key: string } & Record<Period, bigint>
const alphabet = new Intl.Collator('en-AU', { sensitivity: 'base', numeric: true })

function comparePrice(a: bigint | null, b: bigint | null) {
  if (a === b) return 0
  if (a === null) return 1
  if (b === null) return -1
  return a < b ? -1 : 1
}

function displayOrder(sort: Sort) {
  return (a: Alternative, b: Alternative) => {
    const retailer = alphabet.compare(a.retailer, b.retailer)
    const name = alphabet.compare(a.name, b.name)
    if (sort === 'name') return name || retailer
    if (sort === 'retailer') return retailer || name
    return comparePrice(a[sort], b[sort]) || retailer || name
  }
}

function lowest(rows: Complete[], period: Period) {
  const cost = rows.reduce(
    (best, row) => (row[period] < best ? row[period] : best),
    rows[0]![period],
  )
  const keys = rows.filter((row) => row[period] === cost).map((row) => row.key)
  return { cost, keys }
}

function picks(rows: Complete[]) {
  if (rows.length < 2) return null
  const annual = lowest(rows, 'annual')
  const summer = lowest(rows, 'summer')
  const winter = lowest(rows, 'winter')
  // All rows cover the same day counts. Use seasonal totals directly
  // to compare two seasonal choices with the best single annual choice.
  const runnerUp = rows.toSorted((a, b) => comparePrice(a.annual, b.annual))[1]!
  return {
    annual: annual.keys,
    summer: summer.keys,
    winter: winter.keys,
    annualGapAUD: aud(runnerUp.annual - annual.cost),
    seasonalAdvantageAUD: aud(annual.cost - summer.cost - winter.cost),
  }
}

/**
 * Compare complete whole-home examples before sorting. Keep exact ties in
 * pin then selection order. No verdict with fewer than two annual estimates.
 * Partial rows can still sort on known days. Use exact period totals in
 * household cost units, with a null annual amount on a held reference.
 */
export function orderComparison(rows: Alternative[], pin: Row | null, sort: Sort) {
  const selected = pin ? [pin, ...rows] : rows
  const complete = selected.filter(
    (row): row is Complete => row.annual !== null && row.summer !== null && row.winter !== null,
  )
  const comparableKeys = complete.map((row) => row.key)
  const displayKeys = rows.toSorted(displayOrder(sort)).map((row) => row.key)
  if (pin) displayKeys.unshift(pin.key)
  const barKeys = displayKeys.filter((key) => comparableKeys.includes(key))
  return { sort, displayKeys, comparableKeys, barKeys, picks: picks(complete) }
}

/** Attach prices only to the exact inspected keys. Unmatched kept plans trail the table for inspection. */
export function compareSelection(
  sort: Sort,
  rows: ReturnType<typeof evaluate>[],
  baseline: ReturnType<typeof reference>,
  filters: ReturnType<typeof filterOffers>['filters'],
  recommendations: ReturnType<typeof recommend>,
) {
  const costs = new Map(
    rows.map(({ result, annual, summer, winter }) => [
      result.facts.key,
      { annual, summer, winter },
    ]),
  )
  const labels = new Map(recommendations.candidates.map((row) => [row.key, row]))
  // Both maps contain every visible alternative by construction.
  const alternatives = recommendations.visibleKeys.map((key) => ({
    ...labels.get(key)!,
    ...costs.get(key)!,
  }))
  let pin: Row | null = null
  if (baseline) {
    const { key } = baseline
    pin =
      baseline.status === 'indicative'
        ? { key, ...costs.get(key)! }
        : { key, annual: null, summer: null, winter: null }
  }
  const result = orderComparison(alternatives, pin, sort)
  const outsideKeys = filters.retained
    .filter(
      ({ key, status, kept, starred }) =>
        kept &&
        key !== pin?.key &&
        status === 'outside-filters' &&
        (!filters.shortlistOnly || starred) &&
        !filters.groups.some((group) => group.versionKeys.includes(key)),
    )
    .map((row) => row.key)
  return { ...result, outsideKeys, displayKeys: [...result.displayKeys, ...outsideKeys] }
}
