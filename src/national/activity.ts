import { comparisonDays, dayMs, nightEnd, nightRateEnd, eveningStart, eveningEnd } from './usage.ts'
import { balance, storagePlan, min, output, type Day } from './day.ts'
import type { Interval, Schedule } from './schedule.ts'
import { resolveDays } from './schedule.ts'
import type { Settings } from './request.ts'

// Local activity boundaries are fixed before inspecting prices. Both sides of
// each midnight remain on their own calendar date, even on a transition.
const wholeDay = Array.from({ length: 23 }, (_, i) => (i + 1) * 60)
const hourly = Array.from({ length: 20 }, (_, i) => (i + 4) * 60)
// Without a city profile, only the example shoulders, demand bands,
// and possible tariff starts can change activity between hourly samples.
const bands = [
  nightEnd,
  nightRateEnd,
  8 * 60,
  9 * 60,
  11 * 60,
  12 * 60,
  15 * 60,
  eveningStart,
  eveningEnd,
]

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
// Only the fixed three-window example can recharge after evening use.
// A regional profile may have another surplus after the first shortfall.
function storagePeriod(day: Day, from: number) {
  if (from < day.sun.storageEnd * 60) return 'early' as const
  return day.sun.wholeDay ? ('direct-only' as const) : ('late' as const)
}

function flows(day: Day, home: Settings, intervals: Interval[]) {
  const nightMinutes = intervals.reduce(
    (n, interval) => n + Math.max(0, Math.min(interval.until, nightEnd) - interval.from),
    0,
  )
  const boundaries = home.solarCity ? hourly : bands
  // On clock-change nights spread the same midnight budget over the
  // elapsed minutes. On ordinary nights keep the four hourly readings.
  const spreadNight = !home.usageRegion || nightMinutes !== nightEnd
  return intervals
    .flatMap((interval) => split(interval, home.usageRegion ? wholeDay : boundaries))
    .map((interval) => {
      const minutes = BigInt(interval.until - interval.from)
      const energyForSpan = (kw: bigint) => (kw * minutes) / 60n
      const block = day.sun.hours[Math.floor(interval.from / 60)]!
      const overnight = interval.from < nightEnd
      const load =
        overnight && spreadNight
          ? (day.night * minutes) / BigInt(nightMinutes)
          : energyForSpan(block.load)
      return {
        ...interval,
        storagePeriod: storagePeriod(day, interval.from),
        load,
        pv: energyForSpan(block.pv),
        house: overnight ? load : energyForSpan(block.imports),
        direct: energyForSpan(block.direct),
        curtailed: energyForSpan(block.surplus - block.direct),
        connection: day.connection === null ? null : energyForSpan(day.connection),
        room: interval.from < day.sun.morningEnd * 60 ? 0n : energyForSpan(block.room),
        deliverable: overnight
          ? min(energyForSpan(day.sun.inverter), load)
          : energyForSpan(block.deliverable),
        saleRoom: energyForSpan(block.saleRoom),
        solar: 0n,
        solarForHouse: 0n,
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
  const night = rows.filter((x) => x.from < day.sun.morningEnd * 60)
  const late = rows.filter((x) => x.from >= eveningEnd)
  const evening = rows.filter((x) => x.from >= eveningStart && x.from < eveningEnd)
  return {
    date,
    month,
    day,
    rows,
    night,
    late,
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
  const previous = new Date(Date.parse(date) - dayMs).toISOString().slice(0, 10)
  const days = resolveDays(schedule, previous, comparisonDays + 1, s.zone, mode).map(
    (x) => activity(s, x.date, x.intervals)!,
  )
  for (const [i, { day, late }] of days.entries()) {
    const next = days[i + 1] ?? days[1]!
    const night = [...late, ...next.night].reduce((n, x) => n + x.deliverable, 0n)
    Object.assign(day, storagePlan(s, day.sun, night))
  }
  return days
}
function deliver(rows: Flow[], available: bigint) {
  const total = rows.reduce((n, x) => n + x.deliverable, 0n)
  if (!total) return available
  const used = min(total, available)
  // Round cumulative delivery once so splitting a row does not lose energy.
  let demand = 0n
  let delivered = 0n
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
  const { solarCharge, afterCharge } = today.day
  const charged = today.rows.reduce((n, x) => n + x.charge, solarCharge - afterCharge)
  const remaining = deliver(today.evening, output(charged)) + output(afterCharge)
  next.opening = today.closing = deliver(today.late, remaining)
  if (deliver(next.night, today.closing)) throw Error('Unbalanced daily storage')
}
