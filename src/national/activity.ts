import { comparisonDays, dayMs, nightEnd, nightRateEnd, eveningStart, eveningEnd } from './usage.ts'
import { balance, storagePlan, min, output, energy, type Day } from './day.ts'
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
      const energyForSpan = (kw: bigint) => (minutes === 60n ? kw : (kw * minutes) / 60n)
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
        dedicated: 0n,
        sold: 0n,
        free: 0n,
        excess: 0n,
      }
    })
}
export type Flow = ReturnType<typeof flows>[number]
function activity(
  s: Settings,
  date: string,
  intervals: Interval[],
  separate: boolean,
  months: Map<number, Day>,
) {
  const month = Number(date.slice(5, 7)) - 1
  const base = months.get(month) ?? balance(s, month)
  if (!base) return null
  months.set(month, base)
  const day = { ...base }
  const rows = flows(day, s, intervals)
  // Separate hot-water example. Divert half the same midnight–04:00
  // demand before sizing the battery target. No extra household energy,
  // inverter access, or import headroom comes from the second circuit.
  if (separate)
    for (const row of rows) {
      if (row.from >= nightEnd) continue
      row.dedicated = row.house / 2n
      row.house -= row.dedicated
      row.deliverable = min(row.deliverable, row.house)
    }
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
// A priced day depends on the previous refill and the next morning.
// Retain both neighbours of every representative, including the cyclic
// seam. Zero-weight neighbours supply context only. Use this mode only
// for stable credits and allowances contained in one local day.
function matches(calendar: ReturnType<typeof resolveDays>) {
  const sources = new Map<unknown, number>()
  const id = (p: unknown) => {
    if (!sources.has(p)) sources.set(p, sources.size)
    return sources.get(p)
  }
  const days = calendar.map(
    ({ date, intervals }) =>
      date.slice(5, 7) +
      '/' +
      intervals
        .map((x) =>
          [
            x.from,
            x.until,
            id(x.buy.source),
            id(x.sell.source),
            id(x.stored.source),
            !!x.rebate,
          ].join(','),
        )
        .join('/'),
  )
  const last = calendar.length - 1
  const weights = new Map<number, number>()
  weights.set(0, 0)
  const seen = new Map<string, number>()
  for (let i = 1; i <= last; i++) {
    const prev = i === 1 ? last : i - 1
    const next = i === last ? 1 : i + 1
    const weekend = new Date(calendar[i]!.date).getUTCDay() % 6 === 0
    const key = [days[prev], days[i], days[next], weekend].join('|')
    const index = seen.get(key) ?? i
    seen.set(key, index)
    if (index === i) {
      if (!weights.has(prev)) weights.set(prev, 0)
      if (!weights.has(next)) weights.set(next, 0)
    }
    weights.set(index, (weights.get(index) ?? 0) + 1)
  }
  return new Map([...weights].map(([i, n]) => [calendar[i]!.date, n]))
}

// Reuse only calendar positions across the same pattern of bands.
// Never retain prices, load, or household settings in this cache.
const calendars = new Map<string, Map<string, number>>()
function datedIntervals(
  schedule: Schedule,
  date: string,
  zone: string,
  mode: 'all' | 'repeating' | 'matched',
) {
  const shape = (p: Schedule['buy']) =>
    p.periods.map(({ from, until, season, days }) => [from, until, season, days])
  const key = JSON.stringify([
    zone,
    date,
    schedule.clock,
    schedule.rebate?.from,
    schedule.rebate?.until,
    shape(schedule.buy),
    shape(schedule.sell),
    schedule.stored && shape(schedule.stored),
  ])
  let weights = mode === 'matched' ? calendars.get(key) : undefined
  const calendar = resolveDays(
    schedule,
    date,
    comparisonDays + 1,
    zone,
    mode === 'repeating' ? mode : 'all',
    weights,
  )
  if (mode === 'matched' && !weights) {
    weights = matches(calendar)
    if (calendars.size >= 128) calendars.clear()
    calendars.set(key, weights)
  }
  return { calendar, weights }
}

/** Match each day's charging target to the coming evening and following
 * night. Index zero seeds allowances only. The last charge supplies the
 * first priced morning in this cyclic year. */
export function activities(
  s: Settings,
  schedule: Schedule,
  date: string,
  mode: 'all' | 'repeating' | 'matched',
  separate = false,
) {
  if (!s.solarYield || !s.zone) return []
  // Include the previous date to establish how much of an overnight
  // allowance has already been spent when the illustration begins.
  const previous = new Date(Date.parse(date) - dayMs).toISOString().slice(0, 10)
  const { calendar, weights } = datedIntervals(schedule, previous, s.zone, mode)
  const months = new Map<number, Day>()
  const days = calendar.flatMap((x) => {
    if (weights && !weights.has(x.date)) return []
    return [
      { ...activity(s, x.date, x.intervals, separate, months)!, occurrences: weights?.get(x.date) },
    ]
  })
  for (const [i, { day, late }] of days.entries()) {
    const next = days[i + 1] ?? days[1]!
    const night = [...late, ...next.night].reduce((n, x) => n + x.deliverable, 0n)
    Object.assign(day, storagePlan(s, day.sun, night))
  }
  return days
}
function deliver(rows: Flow[], available: bigint) {
  for (const row of rows) {
    row.served = min(available, row.deliverable)
    available -= row.served
    row.house -= row.served
  }
  return available
}

/** Supply the house in elapsed order up to the inverter limit. Later
 * consumption cannot reserve energy before an earlier shortfall.
 * Carry only the unused delivery budget into the next morning. */
export function serve(today: Activity, next: Activity) {
  const { solarCharge, afterCharge } = today.day
  const charged = today.rows.reduce((n, x) => n + x.charge, solarCharge - afterCharge)
  const remaining = deliver(today.evening, output(charged)) + output(afterCharge)
  next.opening = today.closing = deliver(today.late, remaining)
  if (deliver(next.night, today.closing)) throw Error('Unbalanced daily storage')
}

const hourlyLimitKWh = energy(0.03)
const rewardStartMinute = 18 * 60
const rewardEndMinute = 21 * 60
type Reading = Pick<Flow, 'from' | 'until' | 'house' | 'charge' | 'dedicated'>

/** Sum grid imports after self-use in three local clock hours. Never
 * offset imports with exports. Equality is disputed, so withhold it.
 * Requires a complete, ordered day split at each evening hour. */
export function qualifiesHourly(rows: Reading[]) {
  const imports = [0n, 0n, 0n]
  let next = rewardStartMinute
  for (const row of rows) {
    if (row.until <= rewardStartMinute || row.from >= rewardEndMinute) continue
    const hour = Math.floor((row.from - rewardStartMinute) / 60)
    if (row.from !== next || row.until > rewardStartMinute + (hour + 1) * 60) return false
    imports[hour] = imports[hour]! + row.house + row.charge + row.dedicated
    next = row.until
  }
  return next === rewardEndMinute && imports.every((amount) => amount < hourlyLimitKWh)
}
