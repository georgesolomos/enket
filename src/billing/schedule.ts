import { z } from 'zod'
import type { Band } from '../interpret/bands.ts'
import type { Blocker, NormalisedOffer } from '../offer.ts'
import type { Rate, Window } from '../model.ts'
import { timeZone } from '../profile.ts'
import { appliesOn, inSeason, rateAtMinute } from '../rates.ts'
import {
  civilDay,
  clockSpans,
  iso,
  minuteMs,
  minutesPerDay,
  minuteOfDay,
  weekdays,
} from './clock.ts'
import { priceUnits } from './money.ts'

// Scenario files and billing share the same elapsed-time ceiling.
// Allow a leap year plus a margin for local day boundaries. This is
// a resource limit, independent of the household's 365-day illustration.
export const maxTraceMinutes = 367 * minutesPerDay

// ISO timestamps with nonzero fractional seconds can round down to a
// whole minute in Date.parse. Check the original fraction as well.
const utc = z.iso.datetime().refine((t) => Date.parse(t) % minuteMs === 0 && !/\.\d*[1-9]/.test(t))
export const billingRange = z
  .strictObject({ start: utc, end: utc, timeZone })
  .refine(({ start, end }) => {
    const duration = Date.parse(end) - Date.parse(start)
    return duration > 0 && duration <= maxTraceMinutes * minuteMs
  }, 'Expected a positive range of at most 367 days')

// These are explicit scenario assumptions supplied by trusted code. No review
// text, eligibility response or retailer feed can supply this decision.
export const billingTerms = z.strictObject({
  brand: z.string().min(1),
  planId: z.string().min(1),
  lastUpdated: z.iso.datetime({ offset: true }),
  windowEnd: z.enum(['inclusive', 'exclusive']).nullable(),
  exportOption: z
    .union([
      z.literal('disabled'),
      z.strictObject({
        path: z.string().min(1),
        entitlement: z.literal(true),
        energyOrigin: z.literal(true),
      }),
    ])
    .nullable(),
})
export type BillingRange = z.infer<typeof billingRange>
export type BillingTerms = z.infer<typeof billingTerms>
type Direction = 'imports' | 'exports'
type Block = (
  affects: Blocker['affects'],
  path: string,
  reason: string,
  code?: Blocker['code'],
) => void

/**
 * Require the same brand, full plan ID and update before applying billing assumptions.
 * Matching dates alone could attach terms to a replacement plan.
 */
export function matchesRevision(offer: NormalisedOffer, terms: BillingTerms) {
  const { brand, planId, lastUpdated } = offer.interpretation
  return terms.brand === brand && terms.planId === planId && terms.lastUpdated === lastUpdated
}
type Price = { path: string; unitPrice: string }
type Segment = {
  start: string
  end: string
  date: string
  offsetMinutes: number
  startMinute: number
  endMinute: number
  imports: Price | null
  exports: Price | null
}
type SupplyDay = { date: string; supply: Price | null }
const allDays: Window['days'] = [1, 2, 3, 4, 5, 6, 7]
const validDate = (s: string) => z.iso.date().safeParse('2000-' + s).success
function season(from?: string | null, through?: string | null) {
  return from && through && validDate(from) && validDate(through) ? { from, through } : null
}

type ScheduledRate = Rate & { path: string; carry: boolean }

function rates(
  bands: Band[],
  side: Direction,
  convention: BillingTerms['windowEnd'],
  block: Block,
) {
  const result: ScheduledRate[] = []
  for (const band of bands) {
    const range =
      side === 'exports' && band.startDate === undefined && band.endDate === undefined
        ? { from: '01-01', through: '12-31' }
        : season(band.startDate, band.endDate)
    if (!range) {
      block(side, band.path, 'Missing or invalid tariff season')
      continue
    }
    const { unitPrice } = band.rates[0]!
    const path = band.path + '/rates/0'
    if (priceUnits(unitPrice) === null) {
      block(side, path, 'Price exceeds 18 decimal places')
      continue
    }
    const add = (days: Window['days'], startMinute: number, endMinute: number, carry = false) => {
      result.push({ path, unitPrice, carry, window: { ...range, days, startMinute, endMinute } })
    }
    if (!band.windows) {
      add(allDays, 0, minutesPerDay)
      continue
    }
    for (const w of band.windows) {
      const start = minuteOfDay(w.startTime)
      const end = minuteOfDay(w.endTime) + (convention === 'inclusive' ? 1 : 0)
      const outsideDay = start >= minutesPerDay || end > minutesPerDay
      const emptyWindow = start === end && convention === 'exclusive'
      if (!convention || outsideDay || emptyWindow) {
        block(side, path, 'Confirm the end-minute convention or ambiguous window')
        continue
      }
      const days = w.days.map((d) => (weekdays.indexOf(d) + 1) as Window['days'][number])
      if (start < end) add(days, start, end)
      else {
        add(days, start, minutesPerDay)
        if (end > 0) add(days, 0, end, true)
      }
    }
  }
  return result
}

function checkRange(
  offer: NormalisedOffer,
  terms: BillingTerms,
  first: number,
  last: number,
  block: Block,
) {
  const { constraints } = offer
  if (!matchesRevision(offer, terms))
    block(
      'total',
      '/lastUpdated',
      'Billing assumptions belong to a different revision',
      'revision-mismatch',
    )
  if (!constraints.effectiveFrom || first < Date.parse(constraints.effectiveFrom))
    block(
      'total',
      '/effectiveFrom',
      'Confirm the start of this revision before pricing',
      'revision-start',
    )
  if (
    constraints.effectiveTo === 'invalid' ||
    (constraints.effectiveTo && last > Date.parse(constraints.effectiveTo))
  )
    block(
      'total',
      '/effectiveTo',
      'Invalid end or range extends beyond this revision',
      'revision-end',
    )
}

/** An authorised path clears only the entitlement hold on a single scheme. */
function checkExportOption(
  offer: NormalisedOffer,
  exportOption: BillingTerms['exportOption'],
  blockers: Blocker[],
  block: Block,
) {
  const schemes = offer.benefits.filter((b) => b.kind === 'solarFeedInTariff')
  const disabled = exportOption === 'disabled'
  const authorised =
    !disabled &&
    exportOption !== null &&
    schemes.length === 1 &&
    schemes[0]!.path === exportOption.path
  for (const b of offer.blockers) {
    if (disabled && b.affects === 'exports') continue
    if (authorised && b.code === 'feed-in-entitlement') continue
    blockers.push(b)
  }
  if (!disabled && !authorised && !blockers.some((b) => b.code === 'feed-in-entitlement'))
    block(
      'exports',
      '/electricityContract/solarFeedInTariff',
      'Require one confirmed scheme and permitted energy origin',
    )

  return disabled
}

function supplyRates(offer: NormalisedOffer, block: Block) {
  return offer.supply.flatMap((s) => {
    const dates = season(s.startDate, s.endDate)
    if (!dates || s.dailyAUD === null || priceUnits(s.dailyAUD) === null) {
      block('supply', s.path, 'Confirm supply season and daily amount to 18 decimal places')
      return []
    }
    return [{ ...dates, path: s.path + '/dailySupplyCharge', unitPrice: s.dailyAUD }]
  })
}

function supplyDay(
  date: string,
  monthDay: string,
  supply: ReturnType<typeof supplyRates>,
  { enabled, alreadyBlocked }: { enabled: boolean; alreadyBlocked: boolean },
  block: Block,
): SupplyDay {
  const matches = supply.filter((s) => inSeason(s, monthDay))
  const item = enabled && matches.length === 1 ? matches[0] : undefined
  if (enabled && !item && !alreadyBlocked)
    block(
      'supply',
      '/electricityContract/tariffPeriod',
      (matches.length ? 'Overlapping' : 'Missing') + ' supply on ' + date,
    )
  return { date, supply: item ? { path: item.path, unitPrice: item.unitPrice } : null }
}

function rateBoundaries(
  startMinute: number,
  endMinute: number,
  daily: Record<Direction, ScheduledRate[]>,
) {
  const cuts = new Set([startMinute, endMinute])
  for (const { window } of [...daily.imports, ...daily.exports]) {
    for (const t of [window.startMinute, window.endMinute])
      if (t > startMinute && t < endMinute) cuts.add(t)
  }
  return [...cuts].sort((a, b) => a - b)
}

/**
 * Compile a half-open UTC range on the contract clock. Retain valid segments
 * on either side when the other cannot be priced. Count supply once per
 * complete contract day, including across daylight saving transitions.
 */
export function compileSchedule(offer: NormalisedOffer, range: BillingRange, input: BillingTerms) {
  const { start, end, timeZone } = billingRange.parse(range)
  const terms = billingTerms.parse(input)
  const { exportOption } = terms
  const { interpretation: plan } = offer
  const days: SupplyDay[] = []
  const segments: Segment[] = []
  const blockers: Blocker[] = []
  const block: Block = (affects, path, reason, code) => {
    if (!blockers.some((b) => b.affects === affects && b.path === path && b.reason === reason))
      blockers.push({ affects, path, reason, ...(code ? { code } : {}) })
  }

  const result = { start, end, timeZone, clock: plan.clock, terms, days, segments, blockers }
  const first = Date.parse(start)
  const last = Date.parse(end)
  checkRange(offer, terms, first, last, block)
  const clock = plan.clock
  if (clock !== 'AEST' && clock !== 'LOCAL') {
    block('total', '/electricityContract/timeZone', 'Confirm the contract clock', 'unknown-clock')
    return result
  }
  if (blockers.length) return result

  const disabled = checkExportOption(offer, exportOption, blockers, block)
  const blocked = (side: Blocker['affects']) => blockers.some((b) => b.affects === side)
  function compile(side: Direction) {
    if (blocked(side)) return []
    return rates(plan[side].bands, side, terms.windowEnd, block)
  }
  const imports = compile('imports')
  const exports = disabled ? [] : compile('exports')
  const supply = supplyRates(offer, block)
  // Keep inspecting supported directions even if a different component is held.
  const canPrice = {
    imports: !blocked('imports'),
    exports: !disabled && !blocked('exports'),
    supply: !blocked('supply'),
  }

  const firstMinute = first / minuteMs
  const lastMinute = last / minuteMs
  let complete = true
  for (const span of clockSpans(firstMinute, lastMinute, clock, timeZone)) {
    const { date, previousDate, startMinute, endMinute, midnight, offset } = span
    if (midnight + startMinute === firstMinute && !span.startsDay) complete = false
    if (midnight + endMinute === lastMinute && !span.endsDay) complete = false

    const today = civilDay(date)
    if (days.at(-1)?.date !== date)
      days.push(
        supplyDay(
          date,
          today.monthDay,
          supply,
          { enabled: canPrice.supply, alreadyBlocked: blocked('supply') },
          block,
        ),
      )

    // A window crossing midnight retains its starting weekday and season.
    const yesterday = civilDay(previousDate)
    const active = (r: ScheduledRate) => appliesOn(r.window, r.carry ? yesterday : today)
    const daily = { imports: imports.filter(active), exports: exports.filter(active) }
    const boundaries = rateBoundaries(startMinute, endMinute, daily)

    // A gap or overlap invalidates this direction for the entire trace,
    // including intervals visited before the first ambiguous minute.
    function lookup(side: Direction, minute: number): Price | null {
      if (!canPrice[side]) return null
      const match = rateAtMinute(daily[side], minute)
      if (match.status !== 'priced') {
        canPrice[side] = false
        for (const previous of segments) previous[side] = null
        block(side, plan[side].source, match.status + ' rate at ' + iso(midnight + minute))
        return null
      }
      return { path: match.rate.path, unitPrice: match.rate.unitPrice }
    }

    for (let i = 1; i < boundaries.length; i++) {
      const from = boundaries[i - 1]!
      const until = boundaries[i]!
      segments.push({
        start: iso(midnight + from),
        end: iso(midnight + until),
        date,
        offsetMinutes: offset,
        startMinute: from,
        endMinute: until,
        imports: lookup('imports', from),
        exports: lookup('exports', from),
      })
    }
  }
  if (!complete)
    block(
      'supply',
      '/electricityContract/tariffPeriod',
      'Supply requires complete contract days',
      'partial-contract-day',
    )
  return result
}

export type Schedule = ReturnType<typeof compileSchedule>
