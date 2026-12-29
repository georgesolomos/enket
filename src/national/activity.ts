import { balance, energy, input, min, positive, capacity, output, type Day } from './day.ts'
import type { Interval, Schedule } from './schedule.ts'
import { resolveDays } from './schedule.ts'
import type { Settings } from './request.ts'

// Local activity boundaries are fixed before inspecting prices. Both sides of
// each midnight remain on their own calendar date, even on a transition.
const boundaries = [240, 360, 480, 540, 660, 720, 900, 960, 1200]
function split(period: Interval) {
  const points = [
    period.from,
    ...boundaries.filter((t) => period.from < t && t < period.until),
    period.until,
  ]
  return points.slice(1).map((until, i) => ({
    ...period,
    from: points[i]!,
    until,
    instant: period.instant + points[i]! - period.from,
  }))
}
function power(d: Day, minute: number, winter: boolean) {
  if (minute < 240) return { load: 0n, pv: 0n }
  if (minute >= 960 && minute < 1200) return { load: d.evening / 4n, pv: 0n }
  if (minute >= 660 && minute < 900) return { load: d.sun.load, pv: d.sun.pv }
  if (minute >= (winter ? 540 : 480) && minute < 660) return { load: 0n, pv: d.sun.morning }
  return { load: 0n, pv: minute >= 900 && minute < 960 ? d.sun.afternoon : 0n }
}
function flows(d: Day, s: Settings, month: number, intervals: Interval[]) {
  const nightMinutes = intervals.reduce(
    (n, x) => n + Math.max(0, Math.min(x.until, 240) - x.from),
    0,
  )
  return intervals.flatMap(split).map((x) => {
    const minutes = BigInt(x.until - x.from)
    const hours = (kw: bigint) => (kw * minutes) / 60n
    const block = power(d, x.from, month >= 3 && month <= 8)
    const load = x.from < 240 ? (d.night * minutes) / BigInt(nightMinutes) : hours(block.load)
    const pv = hours(block.pv)
    const house = positive(load - pv)
    const spare = positive(pv - load)
    const inverter = hours(energy(s.inverterKW))
    const connection = hours(d.connection)
    const limit = hours(energy(s.exportLimitKW))
    const direct = min(spare, limit)
    const room = spare ? 0n : min(inverter - pv, positive(connection - house))
    return {
      ...x,
      load,
      pv,
      house,
      direct,
      curtailed: spare - direct,
      connection,
      room,
      deliverable: min(inverter, house),
      saleRoom: min(limit, positive(inverter - load)),
      solar: 0n,
      charge: 0n,
      served: 0n,
      sold: 0n,
      free: 0n,
      excess: 0n,
    }
  })
}
export type Flow = ReturnType<typeof flows>[number]
function activity(s: Settings, date: string, intervals: Interval[]) {
  const month = Number(date.slice(5, 7)) - 1
  const day = balance(s, month)
  if (!day) return null
  const rows = flows(day, s, month, intervals)
  const night = rows.filter((x) => x.from < 240)
  const evening = rows.filter((x) => x.from >= 960 && x.from < 1200)
  return {
    date,
    month,
    day,
    rows,
    night,
    evening,
    opening: 0n,
    closing: 0n,
    uncertainRefill: false,
  }
}
export type Activity = NonNullable<ReturnType<typeof activity>>
/** Match each day's charging target to the coming evening and following
 * night. Index zero seeds allowances only. The last charge supplies the
 * first priced morning in this cyclic year. */
export function activities(
  s: Settings,
  schedule: Schedule,
  date: string,
  mode: 'all' | 'repeating',
) {
  if (!s.solarYield || !s.zone) return []
  // Include the previous date to establish how much of an overnight
  // allowance has already been spent when the illustration begins.
  const previous = new Date(Date.parse(date) - 86400000).toISOString().slice(0, 10)
  const days = resolveDays(schedule, previous, 366, s.zone, mode).map(
    (x) => activity(s, x.date, x.intervals)!,
  )
  for (const [i, { day }] of days.entries()) {
    const next = days[i + 1] ?? days[1]!
    const night = next.night.reduce((n, x) => n + x.deliverable, 0n)
    const target = min(capacity(s), input(day.peakTarget + night))
    day.solarCharge = min(day.sun.surplus, target)
    day.needed = s.gridCharging === 'decline' ? 0n : target - day.solarCharge
  }
  return days
}
function deliver(rows: Flow[], available: bigint) {
  const total = rows.reduce((n, x) => n + x.deliverable, 0n)
  if (!total) return available
  const used = min(total, available)
  for (const row of rows) {
    row.served = (used * row.deliverable) / total
    row.house -= row.served
  }
  return available - used
}
/** Spread a finite discharge evenly over the same elapsed minutes as
 * demand. Adding an unrelated Sell boundary cannot move Buy energy. */
export function serve(today: Activity, next: Activity) {
  const charged = today.rows.reduce((n, x) => n + x.charge, today.day.solarCharge)
  const remaining = deliver(today.evening, output(charged))
  next.opening = today.closing = remaining
  if (deliver(next.night, remaining)) throw Error('Unbalanced daily storage')
}
