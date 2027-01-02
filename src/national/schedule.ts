import { retained, supplied } from './usage.ts'
import { priceUnits } from '../billing/money.ts'
import { z } from 'zod'
import { civilDay, clockSpans, iso, minuteMs, minuteOfDay } from '../billing/clock.ts'
import { inSeason } from '../rates.ts'

// Scheduled prices allow twelve integer digits and the exact 18-place
// billing scale. Use a leap year so 29 February is a valid seasonal edge.
const money = z.string().regex(/^\d{1,12}(?:\.\d{1,18})?$/)
const time = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/)
const monthDay = z.string().refine((v) => z.iso.date().safeParse('2000-' + v).success)
const period = z
  .strictObject({
    from: time,
    until: time.or(z.literal('24:00')),
    days: z.enum(['daily', 'weekdays', 'weekends']),
    season: z.strictObject({ from: monthDay, through: monthDay }).optional(),
    price: money.nullable(),
    // A general-use observation alone cannot authorise an extra battery timer.
    houseOnly: z.literal(true).optional(),
    // Two time windows in the same daily purchase block share one pool.
    pool: z.int().nonnegative().optional(),
    // One pool per occurrence, resetting at the period's opening minute.
    allowance: z
      .union([
        z.literal('uncapped'),
        z.null(),
        z.strictObject({
          firstKWh: z.number().positive().max(10000).multipleOf(0.01),
          excess: money.nullable(),
          second: z
            .strictObject({
              nextKWh: z.number().positive().max(10000).multipleOf(0.01),
              tail: money,
            })
            .optional(),
        }),
      ])
      .optional(),
  })
  .refine((p) => p.from !== p.until, 'Choose two different times')
export type Period = z.infer<typeof period>
function matchesDay(p: Period, weekday: number) {
  if (p.days === 'daily') return true
  return p.days === 'weekdays' ? weekday <= 5 : weekday > 5
}
function applies(p: Period, weekday: number, monthDay: string) {
  return matchesDay(p, weekday) && (!p.season || inSeason(p.season, monthDay))
}
function pieces(p: Period) {
  const from = minuteOfDay(p.from),
    until = minuteOfDay(p.until)
  if (from < until) return [{ from, until, carry: false }]
  return [
    { from, until: 1440, carry: false },
    { from: 0, until, carry: true },
  ].filter((x) => x.from < x.until)
}
// Every month/day can land on every weekday. Check both possible
// predecessors of March 1, including a February 29 carry.
const calendar = Array.from({ length: 366 }, (_, i) =>
  iso(Date.UTC(2000, 0, 1) / minuteMs + i * 1440).slice(5, 10),
)
function intersects(a: Period, b: Period, carryA: boolean, carryB: boolean) {
  // A crossing period follows the weekday on which it opened.
  const previousDay = (day: number) => (day === 1 ? 7 : day - 1)
  const weekdays = [1, 2, 3, 4, 5, 6, 7].some(
    (d) => matchesDay(a, carryA ? previousDay(d) : d) && matchesDay(b, carryB ? previousDay(d) : d),
  )
  if (!weekdays) return false
  const overlaps = (today: string, previous: string) =>
    (!a.season || inSeason(a.season, carryA ? previous : today)) &&
    (!b.season || inSeason(b.season, carryB ? previous : today))
  return overlaps('03-01', '02-28') || calendar.some((d, i) => overlaps(d, calendar.at(i - 1)!))
}
function conflict(a: Period, b: Period) {
  return pieces(a).some((x) =>
    pieces(b).some(
      (y) => x.from < y.until && y.from < x.until && intersects(a, b, x.carry, y.carry),
    ),
  )
}
// Cap pairwise overlap checks per track. Oversized arrays already
// fail the schema and must skip the quadratic scan.
const maxPeriods = 64
export const track = z
  .strictObject({ default: money.nullable(), periods: z.array(period).max(maxPeriods) })
  .superRefine(({ periods }, ctx) => {
    if (periods.length > maxPeriods) return
    for (const [i, p] of periods.entries()) {
      if (periods.slice(0, i).some((q) => conflict(q, p)))
        ctx.addIssue({
          code: 'custom',
          path: ['periods', i],
          message: 'Overlapping periods on this track',
        })
    }
  })
// A shared meter can count both kinds of export towards one declining tier.
// Even the lower price must beat the lost direct credit after both 5% losses.
// Then allocating stored sales before direct exports cannot change dispatch.
function profitableTier(first: string | null, tail: string | null, outside: string | null) {
  const prices = z.tuple([money, money, money]).safeParse([first, tail, outside])
  if (!prices.success) return false
  const [upper, lower, direct] = prices.data
  const excess = priceUnits(lower)!
  return priceUnits(upper)! >= excess && excess * retained > priceUnits(direct)! * supplied
}
function sameDailyTier(
  sell: z.infer<typeof track>,
  stored: z.infer<typeof track> | undefined,
  directFirst: boolean,
) {
  if (stored?.default !== null || stored.periods.length !== 1) return false
  // Direct-only shoulders may surround a single shared tier. They never
  // provide a separate opportunity to sell battery energy.
  if (!directFirst && sell.periods.length !== 1) return false
  const tiers = sell.periods.filter((p) => p.allowance !== undefined)
  if (tiers.length !== 1) return false

  // Both tracks must describe the same daily, same-date evening window.
  const [period] = tiers
  if (period?.days !== 'daily' || period.season) return false
  if (period.from < '16:00' || period.until <= period.from) return false

  const tier = period.allowance
  if (!tier || tier === 'uncapped') return false
  if (directFirst) {
    // Entire contract window stays on one local date in the covered zones.
    if (
      period.from < '18:00' ||
      period.until > '21:00' ||
      !period.price ||
      !tier.excess ||
      !sell.default ||
      priceUnits(period.price)! < priceUnits(tier.excess)!
    )
      return false
  } else if (!profitableTier(period.price, tier.excess, sell.default)) return false
  return JSON.stringify(tiers) === JSON.stringify(stored.periods)
}

export const schedule = z
  .strictObject({
    clock: z.enum(['LOCAL', 'AEST']),
    rebate: z
      .strictObject({ from: time, until: time, price: money })
      .refine((r) => r.from < r.until)
      .optional(),
    buy: track,
    sell: track,
    stored: track.optional(),
    sharedExportTier: z.union([z.literal(true), z.literal('direct-first')]).optional(),
  })
  .superRefine(({ buy, sell, stored, sharedExportTier, clock }, ctx) => {
    if (
      sharedExportTier &&
      ((sharedExportTier === true && clock !== 'LOCAL') ||
        !sameDailyTier(sell, stored, sharedExportTier === 'direct-first'))
    )
      ctx.addIssue({ code: 'custom', message: 'Check the shared daily export tier' })
    for (const p of [...buy.periods, ...(stored?.periods ?? [])])
      if (p.allowance && p.allowance !== 'uncapped' && p.allowance.second)
        ctx.addIssue({ code: 'custom', message: 'Three steps apply only to direct exports' })
    const pools = new Map<number, string>()
    for (const p of buy.periods) {
      if (p.pool === undefined) continue
      const equality = JSON.stringify([p.days, p.season, p.price, p.allowance])
      if (
        !p.allowance ||
        p.allowance === 'uncapped' ||
        p.from > p.until ||
        (pools.has(p.pool) && pools.get(p.pool) !== equality)
      )
        ctx.addIssue({ code: 'custom', message: 'Inconsistent shared purchase allowance' })
      pools.set(p.pool, equality)
    }
    if ([...sell.periods, ...(stored?.periods ?? [])].some((p) => p.pool !== undefined))
      ctx.addIssue({ code: 'custom', message: 'Purchase pools only' })
    if (sell.periods.some((p) => p.houseOnly) || stored?.periods.some((p) => p.houseOnly))
      ctx.addIssue({ code: 'custom', message: 'House-only applies to purchases' })

    for (const [i, p] of buy.periods.entries())
      if (p.price !== null && !/[1-9]/.test(p.price) && p.allowance === undefined)
        ctx.addIssue({
          code: 'custom',
          path: ['buy', 'periods', i, 'allowance'],
          message: 'Specify the free allowance',
        })
  })
export type Schedule = z.infer<typeof schedule>
type Span = ReturnType<typeof clockSpans> extends Generator<infer S> ? S : never
function active(track: Schedule['buy'] | undefined, span: Span) {
  const today = civilDay(span.date),
    previous = civilDay(span.previousDate)
  return (
    track?.periods.flatMap((source) =>
      pieces(source).flatMap((piece) => {
        const d = piece.carry ? previous : today
        return applies(source, d.day, d.monthDay)
          ? [{ ...piece, source, reset: piece.carry ? span.previousDate : span.date }]
          : []
      }),
    ) ?? []
  )
}
function resolve(
  track: Schedule['buy'] | undefined,
  rows: ReturnType<typeof active>,
  minute: number,
) {
  const row = rows.find((x) => x.from <= minute && minute < x.until)
  const price = row ? row.source.price : (track?.default ?? null)
  return {
    price,
    reason: price === null ? 'missing-price' : null,
    source: row?.source ?? null,
    reset: row?.reset ?? null,
  }
}
function split(s: Schedule, local: Span, contract: Span, start: number, end: number) {
  const buy = active(s.buy, contract),
    sell = active(s.sell, contract),
    // Pool identity is the source period and opening date, including after JSON decoding.
    stored =
      s.sharedExportTier && s.stored
        ? sell.filter((row) => row.source.allowance !== undefined)
        : active(s.stored, contract)
  const cuts = new Set([start, end])
  if (s.rebate)
    for (const time of [s.rebate.from, s.rebate.until]) {
      const instant = contract.midnight + minuteOfDay(time)
      if (start < instant && instant < end) cuts.add(instant)
    }
  for (const row of [...buy, ...sell, ...stored]) {
    for (const t of [row.from, row.until]) {
      const instant = contract.midnight + t
      if (start < instant && instant < end) cuts.add(instant)
    }
  }
  const points = [...cuts].sort((a, b) => a - b)
  return points.slice(1).map((stop, i) => {
    const instant = points[i]!,
      minute = instant - contract.midnight
    return {
      instant,
      from: instant - local.midnight,
      until: stop - local.midnight,
      contractDate: contract.date,
      ...(s.rebate &&
        minuteOfDay(s.rebate.from) <= minute &&
        minute < minuteOfDay(s.rebate.until) && { rebate: s.rebate.price }),
      buy: resolve(s.buy, buy, minute),
      sell: resolve(s.sell, sell, minute),
      stored: resolve(s.stored, stored, minute),
    }
  })
}
export type Interval = ReturnType<typeof split>[number]
function spans(date: string, count: number, zone: string) {
  const start = Date.parse(date) / minuteMs
  const end = iso(start + count * 1440).slice(0, 10)
  return [...clockSpans(start - 1440, start + count * 1440, 'LOCAL', zone)].filter(
    (x) => x.date >= date && x.date < end,
  )
}
// A comparison repeats the same supply calendar across offers and edits.
// Cache only one calendar, never rates, household activity or actions.
let previous: { key: string; local: Span[]; examples: Span[] } | undefined

// Equal daily rules and monthly production repeat exactly between calendar
// edges. Keep both neighbours of each clock or month change for night carry.
function representatives(local: Span[]) {
  return local.filter((span, i) => {
    if (i < 4 || i >= local.length - 2 || !span.startsDay || !span.endsDay) return true
    const before = local[i - 2]!,
      after = local[i + 1]!
    return (
      !after.endsDay ||
      before.date.slice(0, 7) !== after.date.slice(0, 7) ||
      before.offset !== after.offset
    )
  })
}
/** Resolve validated prices over complete supply dates. Local wall minutes
 * may repeat. Unix minutes identify real elapsed time on either clock.
 * Repeating mode is only for local daily samples with no overnight tiers,
 * seasonal exceptions or credit cutoffs. */
export function resolveDays(
  s: Schedule,
  date: string,
  count: number,
  zone: string,
  mode: 'all' | 'repeating' = 'all',
  selected?: ReadonlyMap<string, number>,
) {
  const key = [zone, date, count].join('/')
  if (previous?.key !== key) {
    const local = spans(date, count, zone)
    previous = { key, local, examples: representatives(local) }
  }
  const days = new Map<string, Interval[]>()
  for (const local of mode === 'repeating' ? previous.examples : previous.local) {
    if (selected && !selected.has(local.date)) continue
    const intervals = days.get(local.date) ?? []
    const first = local.midnight + local.startMinute,
      last = local.midnight + local.endMinute
    const contracts = s.clock === 'LOCAL' ? [local] : clockSpans(first, last, s.clock, zone)
    for (const contract of contracts) {
      intervals.push(
        ...split(
          s,
          local,
          contract,
          contract.midnight + contract.startMinute,
          contract.midnight + contract.endMinute,
        ),
      )
    }
    days.set(local.date, intervals)
  }
  return Array.from(days, ([date, intervals]) => ({ date, intervals }))
}
