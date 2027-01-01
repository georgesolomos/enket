import { z } from 'zod'
import { decisionDate, localWindow, zone } from './calendar.ts'
import { findRevision, type DailyRevision } from './daily.ts'
import { entitlement } from './regional-day.ts'
import { digest, type RegionalReview } from './regional-review.ts'
import { activeAt } from './selection.ts'
import { solarSharerWindow } from './solar-sharer.ts'
import { instant, type Catalogue } from './terms.ts'

// A supported shape for rehearsal, never an assertion about the next determination.
// Require a separate explicit review per source, postcode and regulatory instrument.
export const successor = z
  .strictObject({
    key: digest,
    basis: z.enum(['solar-sharer', 'midday-power-saver']),
    reviewedAt: instant,
    expiresAt: instant,
    firstDay: z.literal('2027-07-01'),
    lastDay: z.literal('2028-06-30'),
    clock: z.literal('LOCAL'),
    from: z.enum(['11:00', '12:00']),
    until: z.enum(['14:00', '15:00']),
    dailyKWh: z.int().positive(),
  })
  .refine((r) => Date.parse(r.reviewedAt) < Date.parse(r.expiresAt))
export type Successor = z.infer<typeof successor>

type Target = {
  key: string
  postcode: string
  lastUpdated: string
  effectiveFrom: string
  effectiveTo: string | null
  zone: string
  basis: Successor['basis']
  original: (date: string) => ReturnType<typeof entitlement>
}

/** Collect only exact standing reviews. Unverified resets and physical-only
 * examples can never qualify for the next period by matching their hours. */
export function standingTargets(
  entries: { key: string; postcode: string; review: RegionalReview }[],
  sa?: { pilot: Catalogue; daily: DailyRevision[] },
) {
  const targets: Target[] = []
  for (const { key, postcode, review } of entries) {
    if (review.basis === 'disputed') continue
    const { basis, zone, effectiveFrom, effectiveTo } = review
    targets.push({
      key,
      postcode,
      basis,
      lastUpdated: review.lastUpdated,
      zone,
      effectiveFrom,
      effectiveTo,
      original: (date) => entitlement(review, date),
    })
  }
  if (!sa) return targets
  for (const v of sa.pilot.versions) {
    if (v.family !== 'daily-24kWh' && v.family !== 'dodo') continue
    if (!v.freeWindow?.reviewedSolarSharer) continue
    const terms =
      v.family === 'dodo'
        ? { retailerDailyKWh: v.freeWindow.listedDailyKWh }
        : findRevision(sa.daily, v)?.solarSharer
    if (!terms) continue
    targets.push({
      key: v.key,
      lastUpdated: v.lastUpdated,
      postcode: sa.pilot.postcode,
      zone,
      basis: 'solar-sharer',
      effectiveFrom: v.effectiveFrom,
      effectiveTo: v.effectiveTo,
      original: (date) =>
        solarSharerWindow(
          { distributor: 'SA Power Networks', retailerDailyKWh: terms.retailerDailyKWh },
          date,
        ),
    })
  }
  return targets
}

function checkSuccessor(target: Target | undefined, next: Successor, generatedAt: string) {
  if (!target || target.basis !== next.basis) throw Error('Wrong successor scope')
  // The historical rehearsal supports only the existing local hours
  // and at least 24 kWh. A successor still needs an independent review.
  const hours =
    target.zone === zone ? { from: '12:00', until: '15:00' } : { from: '11:00', until: '14:00' }
  if (next.from !== hours.from || next.until !== hours.until || next.dailyKWh < 24)
    throw Error('Unsupported successor terms')

  if (Date.parse(next.reviewedAt) < Date.parse(target.lastUpdated))
    throw Error('Successor review before revision')
  if (Date.parse(next.reviewedAt) > Date.parse(generatedAt))
    throw Error('Successor review after generation')
  if (!localWindow(target, next.firstDay, next, target.zone)) throw Error('Successor outside offer')
}

function current(target: Target, at: number, date: string, next?: Successor) {
  const historicalExamples = date > '2027-06-30'
  const context = { date, historicalExamples }
  const hold = (reason: string) => ({ ...context, status: 'held' as const, reason, window: null })
  if (!activeAt(target, at)) return hold('outside-effective-dates')
  let terms: ReturnType<typeof entitlement> | Successor
  if (historicalExamples) {
    if (!next || date > next.lastDay) return hold('unreviewed-period')
    if (at < Date.parse(next.reviewedAt)) return hold('review-inactive')
    terms = next
  } else {
    terms = target.original(date)
    if (!terms) return hold('unreviewed-period')
  }
  if (!localWindow(target, date, terms, target.zone)) return hold('partial-day')
  const { clock, from, until, dailyKWh } = terms
  return {
    ...context,
    status: 'conditional' as const,
    reason: null,
    window: { clock, from, until, dailyKWh },
  }
}

/** Resolve a conditional shared allowance for the local decision day, independently of
 * the fixed historical examples. No permission, remaining balance or price follows. */
export function regulation(targets: Target[], successors: Successor[], generatedAt: string) {
  const next = new Map(successors.map((r) => [r.key, r]))
  if (next.size !== successors.length) throw Error('Duplicate successor')
  for (const review of successors)
    checkSuccessor(
      targets.find((t) => t.key === review.key),
      review,
      generatedAt,
    )
  return (at: number, postcode: string) => {
    const matching = targets.filter((t) => t.postcode === postcode)
    // All targets in one network file use the same site time zone.
    const date = decisionDate(at, matching[0]?.zone)
    return Object.fromEntries(matching.map((t) => [t.key, current(t, at, date, next.get(t.key))]))
  }
}
