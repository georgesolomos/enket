import type { Flow } from './activity.ts'
import { energy, rate, kWh } from './day.ts'
import type { Period } from './schedule.ts'

// Private January sensitivity only. No catalogue or household input can
// grant dispatch rights. See audit/market/incentives.md.
type Premium = '0.10' | '0.08' | null
const start = 18 * 60
const end = 21 * 60
const threshold = energy(0.03)
type Reading = Pick<Flow, 'from' | 'until' | 'house' | 'charge' | 'dedicated'>

/** Sum grid imports after self-use in three local clock hours. Never
 * offset imports with exports. Equality is disputed, so withhold it.
 * Requires a complete, ordered day split at each evening hour. */
export function qualifies(rows: Reading[]) {
  const imports = [0n, 0n, 0n]
  let next = start
  for (const row of rows) {
    if (row.until <= start || row.from >= end) continue
    const hour = Math.floor((row.from - start) / 60)
    if (row.from !== next || row.until > start + (hour + 1) * 60) return false
    imports[hour] = imports[hour]! + row.house + row.charge + row.dedicated
    next = row.until
  }
  return next === end && imports.every((amount) => amount < threshold)
}

/** Apply a hypothetical inclusive export price to one private dispatch
 * day. The same period spends one 15 kWh cap across both export paths.
 * Beyond it retain the known direct price and assume no stored premium.
 * A null price preserves the same assumed sale access at the base rate. */
function studyExports(rows: Flow[], price: Premium) {
  const evening = rows.filter((row) => row.from >= start && row.from < end)
  const base = evening[0]?.sell.price
  if (
    !base ||
    (price && Number(base) > Number(price)) ||
    evening.some(
      (row) =>
        row.sell.price !== base ||
        row.sell.source?.allowance !== undefined ||
        row.stored.price !== null,
    )
  )
    throw Error('Expected a single evening feed-in rate and no stored sales')
  const source: Period = {
    days: 'daily',
    from: '18:00',
    until: '21:00',
    price: price ?? base,
    allowance: { firstKWh: 15, excess: base },
  }
  for (const row of evening) {
    row.sell = { ...row.sell, source, price: price ?? base, reason: null, reset: row.contractDate }
    row.stored = row.sell
  }
}

/** Construct a private engine request for one reviewed tariff. The
 * evening price in AUD/kWh includes the base, or null removes just the
 * premium. Apply the requested percentage to $1 per qualifying day.
 * No callback or study parameters are accepted on the worker wire. */
export function eveningStudy(inclusiveAUDPerKWh: Premium) {
  return {
    prepare(rows: Flow[]) {
      studyExports(rows, inclusiveAUDPerKWh)
    },
    reward(rows: Flow[], percent = 100) {
      if (!qualifies(rows)) return 0n
      return (rate('1') * kWh * 10n * BigInt(percent)) / 100n
    },
  }
}
export type EveningStudy = ReturnType<typeof eveningStudy>
