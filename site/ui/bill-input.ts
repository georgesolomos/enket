import {
  householdRates,
  rowError,
  sides,
  type Draft,
  type DraftPeriod,
  type Supply,
} from './household.ts'
import { priceStyle } from './prices.ts'

// Only the Svelte editor uses cents. Keep decimal text throughout editing.
// A malformed value must fail the AUD schema, even for an optional credit.
export function dollars(cents: string) {
  const value = cents.trim()
  if (!value) return ''
  if (!/^\d{1,6}(?:\.\d{1,6})?$/.test(value)) return 'invalid'
  const [whole = '', fraction = ''] = value.split('.')
  const digits = whole.padStart(3, '0')
  return digits.slice(0, -2).replace(/^0+(?=\d)/, '') + '.' + digits.slice(-2) + fraction
}
function centsInput(aud: string) {
  if (!aud) return ''
  const [whole = '', fraction = ''] = aud.split('.')
  const digits = whole + fraction.padEnd(2, '0').slice(0, 2)
  const tail = fraction.slice(2)
  return digits.replace(/^0+(?=\d)/, '') + (tail ? '.' + tail : '')
}
function convert(row: DraftPeriod, unit: (value: string) => string) {
  return { ...row, price: unit(row.price), excess: unit(row.excess) }
}
function byStart(a: { from: string }, b: { from: string }) {
  return a.from.localeCompare(b.from)
}
export function billInput(draft: Draft) {
  const rows = (list: DraftPeriod[]) => list.map((row) => convert(row, centsInput)).sort(byStart)
  return {
    name: draft.name,
    supplyAUD: draft.supplyAUD,
    buy: { base: centsInput(draft.usageAUDPerKWh), rows: rows(draft.buy) },
    sell: { base: centsInput(draft.directAUDPerKWh), rows: rows(draft.sell) },
  }
}
type BillInput = ReturnType<typeof billInput>

export function dayChoices(input: BillInput, solar: boolean) {
  const rows = solar ? [...input.buy.rows, ...input.sell.rows] : input.buy.rows
  const exceptions = rows.filter((row) => row.days !== 'daily')
  if (!exceptions.length) return 'daily'
  if (exceptions.some((row) => row.until && row.until !== '00:00' && row.from > row.until))
    return 'week'
  return 'groups'
}

export function swatch(track: 'buy' | 'sell', row: DraftPeriod, base: string) {
  const price = dollars(row.price)
  const ordinary = dollars(base)
  if (!price || price === 'invalid') return 'missing'
  const boost = !!ordinary && Number(price) > Number(ordinary)
  return priceStyle({ track, from: row.from, until: row.until, priceAUDPerKWh: price, boost })
}

// The schema assigns an overlap to the later row. Check the open row last
// so that the message always belongs to the field the household can fix.
export function readBill(input: BillInput, home: Supply, active?: DraftPeriod) {
  const draft: Draft = {
    name: input.name,
    supplyAUD: input.supplyAUD,
    usageAUDPerKWh: dollars(input.buy.base),
    directAUDPerKWh: dollars(input.sell.base),
    buy: [],
    sell: [],
  }
  const side = sides.find((key) => active && input[key].rows.includes(active))
  for (const key of sides) {
    draft[key] = input[key].rows.filter((row) => row !== active).map((row) => convert(row, dollars))
  }
  if (side && active) draft[side].push(convert(active, dollars))
  const result = householdRates(draft, home)
  const issue = side ? rowError(result, side, draft[side].length - 1) : undefined
  if (side && issue) {
    draft[side].pop()
    return { result, issue, preview: householdRates(draft, home).data }
  }
  if (result.data?.periods) {
    for (const key of sides) result.data.periods[key].sort(byStart)
  }
  return { result, issue, preview: result.data }
}
