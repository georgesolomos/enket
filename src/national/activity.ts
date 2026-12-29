import { balance, input, min, capacity, output, type Day } from './day.ts'
import type { Interval, Schedule } from './schedule.ts'
import { resolveDays } from './schedule.ts'
import type { Settings } from './request.ts'

// Local activity boundaries are fixed before inspecting prices. Both sides of
// each midnight remain on their own calendar date, even on a transition.
const hourly = Array.from({ length: 20 }, (_, i) => (i + 4) * 60)
const bands = [240, 360, 480, 540, 660, 720, 900, 960, 1200]
function split(period: Interval, boundaries: number[]) {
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
function flows(d: Day, s: Settings, intervals: Interval[]) {
  const nightMinutes = intervals.reduce(
    (n, x) => n + Math.max(0, Math.min(x.until, 240) - x.from),
    0,
  )
  return intervals
    .flatMap((x) => split(x, s.solarCity ? hourly : bands))
    .map((x) => {
      const minutes = BigInt(x.until - x.from)
      const hours = (kw: bigint) => (kw * minutes) / 60n
      const block = d.sun.hours[Math.floor(x.from / 60)]!
      const overnight = x.from < 240
      const load = overnight ? (d.night * minutes) / BigInt(nightMinutes) : hours(block.load)
      return {
        ...x,
        load,
        pv: hours(block.pv),
        house: overnight ? load : hours(block.imports),
        direct: hours(block.direct),
        curtailed: hours(block.surplus - block.direct),
        connection: d.connection === null ? null : hours(d.connection),
        room: overnight ? 0n : hours(block.room),
        deliverable: overnight ? min(hours(d.sun.inverter), load) : hours(block.deliverable),
        saleRoom: hours(block.saleRoom),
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
  const rows = flows(day, s, intervals)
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
  let demand = 0n,
    delivered = 0n
  for (const row of rows) {
    demand += row.deliverable
    const cumulative = (used * demand) / total
    row.served = cumulative - delivered
    delivered = cumulative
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
