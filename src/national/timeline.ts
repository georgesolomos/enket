import { nightRateEnd } from './usage.ts'
import { pricesFor } from './purchases.ts'
import { resolveDays, type Schedule, type Interval } from './schedule.ts'
import { civilDay } from '../billing/clock.ts'
import { energy, quantity, rate } from './day.ts'
import type { Flow } from './activity.ts'
import type { Settings } from './request.ts'
import type { Dated, Recurring, Shift, Strategy } from './terms.ts'
import type { recurringCosts } from './recurring.ts'
import { creditApplies } from './sales.ts'
import type { shiftDay } from './shift.ts'
import type { evaluateStrategy } from './strategy.ts'
import type { timerDay } from './timer.ts'

type Band = {
  track: 'buy' | 'charge' | 'sell'
  action: string
  from: string
  until: string
  basis: 'routine' | 'alternative' | 'component' | 'physical-only'
  priceAUDPerKWh: string | null
  kWh: string | null
  tier?: {
    firstKWh: number | null
    excessAUDPerKWh: string | null
    shared: boolean
    second?: { nextKWh: number; tail: string }
  }
  excessKWh?: string | null
}
type Period = {
  period: 'summer' | 'winter' | 'current' | 'january' | 'june' | 'example'
  date: string | null
  bands: Band[]
  gaps: string[]
}
type Costs = ReturnType<typeof recurringCosts>
type Means = Costs['summer']['result']

function imports(rates: NonNullable<Recurring['imports']>, means: Means, home: Settings) {
  const bands: Band[] = []
  function buy(
    action: string,
    from: string,
    until: string,
    priceAUDPerKWh: string,
    kWh: string | null,
  ) {
    bands.push({ track: 'buy', basis: 'routine', action, from, until, priceAUDPerKWh, kWh })
  }
  buy('overnight', '00:00', '04:00', rates.night, means.overnightKWh)
  if (home.battery)
    bands.push({
      track: 'charge',
      action: 'paid-refill',
      from: '04:00',
      until: '06:00',
      basis: 'routine',
      priceAUDPerKWh: rates.night,
      kWh: means.paidChargeKWh,
    })
  const allowance = rates.window
  if (!allowance) buy('midday', '11:00', '15:00', rates.midday, means.middayKWh)
  else {
    if (allowance.from === '12:00')
      buy('shoulder', '11:00', '12:00', rates.shoulder, means.shoulderKWh)
    const window = {
      from: allowance.from,
      until: allowance.until,
      basis: 'routine' as const,
      priceAUDPerKWh: rates.midday,
      tier: {
        firstKWh: allowance.dailyKWh,
        excessAUDPerKWh: allowance.excessAUDPerKWh,
        shared: true,
      },
    }
    bands.push({
      ...window,
      track: 'buy',
      action: 'allowance',
      kWh: means.freeHouseKWh,
      excessKWh: means.excessHouseKWh,
    })
    if (home.battery)
      bands.push({ ...window, track: 'charge', action: 'free-refill', kWh: means.freeChargeKWh })
  }
  buy('peak', '16:00', '20:00', rates.peak, means.peakKWh)
  return bands
}

/** Local repeating bands with mean daily AC quantities. Solar hours bound
 * the production example, not an interval dispatch or a sale guarantee.
 * Keep listed buy rates on their original GST basis. */
export function recurringTimeline(r: Recurring, costs: Costs, s: Settings, date: string): Period[] {
  // The repeating chart only has a paid refill band from 04:00 to
  // 06:00. Use actual intervals if a positive charge falls later.
  function paidLater({ charge, from, buy }: Flow) {
    if (!charge || from < nightRateEnd) return false
    return buy.price !== null && rate(buy.price) > 0n
  }
  const needsIntervals =
    s.usageRegion ||
    r.schedule ||
    (s.solarCity && !r.directAllDay) ||
    [costs.winter, costs.summer].some(({ samples }) =>
      samples.some(({ activity }) => activity.rows.some(paidLater)),
    )
  if (needsIntervals) return scheduleTimeline(costs, s, r.creditDates, pricesFor(r))

  const priced = creditApplies(r, date)
  return (['summer', 'winter'] as const).map((period) => {
    const { result: m, holds } = costs[period]
    const bands = r.imports ? imports(r.imports, m, s) : []
    if (s.solar) {
      const lit = costs[period].samples.flatMap((x) => x.activity.rows.filter((row) => row.pv))
      const charging = lit.filter((row) => row.solarForHouse)
      const daylight = {
        from: lit.length ? wall(Math.min(...lit.map((row) => row.from))) : '08:00',
        until: lit.length ? wall(Math.max(...lit.map((row) => row.until))) : '16:00',
        basis: 'routine' as const,
      }
      if (s.battery)
        bands.push({
          ...daylight,
          from: charging.length
            ? wall(Math.min(...charging.map((row) => row.from)))
            : daylight.from,
          until: charging.length
            ? wall(Math.max(...charging.map((row) => row.until)))
            : daylight.until,
          track: 'charge',
          action: 'solar-for-house',
          kWh: m.solarChargeKWh,
          priceAUDPerKWh: null,
        })
      bands.push({
        ...daylight,
        track: 'sell',
        action: 'direct',
        kWh: m.directSolarKWh,
        priceAUDPerKWh: priced ? r.directAUDPerKWh : null,
      })
    }
    const sale = r.sale
    if (sale && s.battery)
      bands.push({
        track: 'sell',
        action: 'stored-sale',
        from: sale.from,
        until: sale.until,
        basis: 'routine',
        priceAUDPerKWh: priced ? sale.first : null,
        kWh: m.storedSolarKWh,
        tier: {
          firstKWh: sale.firstKWh,
          excessAUDPerKWh: priced ? sale.tail : null,
          shared: false,
        },
      })
    return { period, date: null, bands, gaps: [...holds] }
  })
}

type Timer = ReturnType<typeof timerDay>
type TimerChoice = Exclude<Timer, { status: 'held' }>
function timerOptions(day: TimerChoice, tier: NonNullable<Band['tier']>): Band[] {
  const c = day.charging
  const disputed = day.status === 'physical-only'
  const opening: Band = {
    track: 'charge',
    action: 'opening-timer',
    tier,
    from: c.from,
    until: c.until,
    basis: disputed ? 'physical-only' : 'alternative',
    priceAUDPerKWh: disputed ? null : '0',
    kWh: c.conditional?.firstChargeKWh ?? null,
  }
  if (disputed || day.noonTimer.start === c.from) return [opening]
  return [
    opening,
    {
      ...opening,
      action: 'noon-timer',
      from: day.noonTimer.start,
      kWh: day.noonTimer.conditional?.firstChargeKWh ?? null,
    },
  ]
}

/** Compare local entitlement hours, never the larger of two clock spans.
 * A disputed window shows physical room only. Both starts are alternatives. */
export function timerPeriod(
  period: 'current' | 'january' | 'june',
  r: Dated,
  day: Timer,
  s: Settings,
): Period {
  const result: Period = { period, date: day.date, bands: [], gaps: [] }
  if (day.status === 'held') {
    result.gaps.push(day.reason)
    if (!('window' in day)) return result
  }
  const window = day.status === 'held' ? day.window : day.charging
  const split = day.status === 'held' ? null : day.charging.conditional
  const disputed = r.basis === 'disputed'
  if (disputed) result.gaps.push('conflicting-price')
  else if (window.dailyKWh === null) result.gaps.push('missing-fair-use')
  if (r.unit === 'missing') result.gaps.push('missing-listing-unit')
  if (split && split.excessHouseKWh !== '0') result.gaps.push('unknown-excess')
  const tier = { firstKWh: window.dailyKWh, excessAUDPerKWh: null, shared: true }
  result.bands.push({
    from: window.from,
    until: window.until,
    tier,
    priceAUDPerKWh: disputed ? null : '0',
    track: 'buy',
    action: 'allowance',
    basis: disputed ? 'physical-only' : 'component',
    kWh: split?.firstHouseKWh ?? null,
    excessKWh: split?.excessHouseKWh ?? null,
  })
  if (s.battery && day.status !== 'held') result.bands.push(...timerOptions(day, tier))
  return result
}

/** Residual purchases span midnight when the end precedes the start.
 * Separate hypothetical refills from the unchanged local load. */
export function strategyPeriod(
  r: Strategy,
  day: ReturnType<typeof evaluateStrategy>['day'],
): Period {
  const bands: Band[] = []
  const rates = r.rates
  function usage(slot: keyof typeof day.localHours, price: string | undefined) {
    const hours = day.localHours[slot]
    bands.push({
      track: 'buy',
      action: slot === 'night' ? 'overnight' : slot,
      from: hours[0],
      until: hours[1],
      basis: 'component',
      priceAUDPerKWh: price ?? null,
      kWh: String(day.generalUseKWh[slot]),
    })
  }
  usage('midday', rates?.middayAUDPerKWh)
  usage('evening', rates?.eveningAUDPerKWh)
  const nightChoice = rates?.nightOption
  if (nightChoice?.kind === '23–06') {
    const hourly = energy(day.generalUseKWh.night) / 12n
    for (const [from, until, hours, price] of [
      ['21:00', '23:00', 2n, rates!.nightAUDPerKWh],
      ['23:00', '06:00', 7n, nightChoice.price],
      ['06:00', '09:00', 3n, rates!.nightAUDPerKWh],
    ] as const)
      bands.push({
        track: 'buy',
        action: 'overnight',
        basis: 'component',
        from,
        until,
        priceAUDPerKWh: price,
        kWh: quantity(hourly * hours),
      })
  } else if (nightChoice?.kind === 'included') {
    usage('night', '0')
    bands.at(-1)!.tier = {
      firstKWh: nightChoice.firstKWh,
      excessAUDPerKWh: rates!.nightAUDPerKWh,
      shared: false,
    }
  } else usage('night', rates?.nightAUDPerKWh)
  const [from, until] = day.localHours.midday
  const option = { from, until, basis: 'alternative' as const }
  bands.push({
    ...option,
    track: 'buy',
    action: 'move-appliances',
    priceAUDPerKWh: rates?.middayAUDPerKWh ?? null,
    kWh: day.moveAppliances.kWh,
  })
  if (day.gridRefill)
    bands.push({
      ...option,
      track: 'charge',
      action: 'grid-refill',
      priceAUDPerKWh: rates?.middayAUDPerKWh ?? null,
      kWh: String(day.gridRefill.inputKWh),
    })
  if (day.spareSolar)
    bands.push({
      ...option,
      track: 'charge',
      action: 'spare-solar',
      priceAUDPerKWh: null,
      kWh: String(day.spareSolar.inputKWh),
    })
  const gaps = []
  if (!rates) gaps.push('missing-import-unit')
  if (day.priceBasis === 'mixed' || day.priceBasis === 'held-import-limit')
    gaps.push('import-limit')
  return { period: 'example', date: null, bands, gaps }
}

/** Only the two inspected hours, with no unit inference or demand saving. */
export function shiftPeriod(r: Shift, day: ReturnType<typeof shiftDay>): Period {
  const bands: Band[] = []
  const c = day.comparison
  if (c)
    for (const slot of ['noon', 'evening'] as const) {
      bands.push({
        track: 'buy',
        action: slot,
        ...c[slot],
        basis: 'alternative',
        priceAUDPerKWh: r.unit === 'KWH' ? r[slot] : null,
        kWh: c.kWh,
      })
    }
  return { period: 'example', date: r.date, bands, gaps: day.holds }
}

function wall(minute: number) {
  return (
    String(Math.floor(minute / 60)).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0')
  )
}
function datedBands(row: Flow | Interval, s: Settings, current: boolean) {
  const bands: Band[] = []
  function add(track: Band['track'], action: string, energy: bigint | null, rule: Flow['buy']) {
    const cap = rule.source?.allowance
    const priced = track !== 'sell' || current
    const band: Band = {
      track,
      action,
      from: wall(row.from),
      until: wall(row.until),
      basis: 'routine',
      priceAUDPerKWh: priced ? rule.price : null,
      kWh: energy === null ? null : quantity(energy),
    }
    if (cap !== 'uncapped' && cap !== undefined)
      band.tier = {
        firstKWh: cap?.firstKWh ?? null,
        ...(priced && cap?.second && { second: cap.second }),
        excessAUDPerKWh: priced ? (cap?.excess ?? null) : null,
        shared: track !== 'sell' || row.sell.source === row.stored.source,
      }
    if ('excess' in row && row.excess && track === 'buy') band.excessKWh = quantity(row.excess)
    bands.push(band)
  }
  const flow = 'house' in row ? row : null
  add('buy', 'house', flow?.house ?? null, row.buy)
  if (flow?.solarForHouse)
    bands.push({
      track: 'charge',
      action: 'solar-for-house',
      from: wall(row.from),
      until: wall(row.until),
      basis: 'routine',
      priceAUDPerKWh: null,
      kWh: quantity(flow.solarForHouse),
    })
  if (flow?.charge) {
    // Dispatch excludes rows with unpriced imports before charging.
    const free = rate(row.buy.price!) === 0n
    add('charge', free ? 'free-refill' : 'paid-refill', flow.charge, row.buy)
  }
  if (s.solar) add('sell', 'direct', flow?.direct ?? null, row.sell)
  if (s.battery && row.stored.price !== null)
    add('sell', 'stored-sale', flow?.sold ?? null, row.stored)
  return bands
}
/** Actual dated weekday and weekend examples from the priced ledger.
 * Mean costs cover every date, including other seasonal exceptions. */
export function scheduleTimeline(
  costs: Costs,
  s: Settings,
  credits: Recurring['creditDates'],
  schedule: Schedule,
): Period[] {
  const periods: Period[] = []
  for (const period of ['summer', 'winter'] as const) {
    const { samples, holds } = costs[period]
    for (const weekend of [false, true]) {
      const found = samples.find(
        (x) => 'activity' in x && civilDay(x.activity.date).day > 5 === weekend,
      )
      if (!found || !('activity' in found)) continue
      const { date, rows } = found.activity
      const active = creditApplies({ creditDates: credits }, date)
      periods.push({
        period,
        date,
        gaps: [...holds],
        bands: rows.flatMap((x) => datedBands(x, s, active)),
      })
    }
  }
  if (!periods.length && s.zone) {
    const date = costs.period.from
    const active = creditApplies({ creditDates: credits }, date)
    const rows = resolveDays(schedule, date, 1, s.zone)[0]!.intervals
    periods.push({
      period: 'current',
      date,
      gaps: [...costs.holds],
      bands: rows.flatMap((x) => datedBands(x, s, active)),
    })
  }
  return periods
}
