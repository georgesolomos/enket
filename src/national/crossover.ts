import { retained } from './usage.ts'
import { displayAUD } from '../billing/money.ts'
import { kWh, output, type Day } from './day.ts'
import { sales } from './sales.ts'
import type { Recurring } from './terms.ts'
import type { recurringCosts } from './recurring.ts'
import type { Settings } from './request.ts'

type Plan = { facts: Recurring; costs: ReturnType<typeof recurringCosts> }
type Month = { day: Day; weight: bigint }
type Pair = [Plan, Plan]

// Each day's tier and the point where charging starts to displace direct
// exports can change the slope. Scale all shares to common integer units.
function bends(pair: Pair, months: Month[]) {
  const fractions: { amount: bigint; available: bigint }[] = []
  // Preserve exact conversion back to AC input at every possible bend.
  let scale = retained
  for (const { day } of months) {
    const { available } = day
    if (!available) continue
    const amounts = [
      output(day.curtailed),
      ...pair.map((p) => BigInt(p.facts.sale?.firstKWh ?? 0) * kWh),
    ]
    for (const amount of amounts)
      if (amount > 0n && amount < available) {
        fractions.push({ amount, available })
        scale *= available
      }
  }
  const shares = new Set([0n, scale, ...fractions.map((f) => (scale * f.amount) / f.available)])
  return { scale, shares: [...shares].sort((a, b) => (a < b ? -1 : 1)) }
}
type Point = { share: bigint; gap: bigint }

function crossingPoints(points: Point[], pair: Pair, range: bigint, denominator: bigint) {
  const crossingsKWh: string[] = []
  const volume = (share: bigint) => displayAUD(range * share, denominator, 12)
  function leader(point: Point | undefined) {
    if (!point) return null
    return point.gap < 0n ? pair[0].facts.key : pair[1].facts.key
  }
  function tie(
    before: Point | undefined,
    after: Point | undefined,
    fromKWh: string,
    throughKWh: string,
  ) {
    const leaderBefore = leader(before)
    const leaderAfter = leader(after)
    const reversal = leaderBefore !== null && leaderAfter !== null && leaderBefore !== leaderAfter
    return { fromKWh, throughKWh, leaderBefore, leaderAfter, reversal }
  }
  const ties = []
  for (let i = 0; i < points.length; i++) {
    const a = points[i - 1]
    const b = points[i]!
    if (b.gap === 0n) {
      // Linear segments joining consecutive exact ties tie everywhere between.
      const first = i
      while (points[i + 1]?.gap === 0n) i++
      const run = tie(a, points[i + 1], volume(b.share), volume(points[i]!.share))
      ties.push(run)
      if (first === i && run.reversal) crossingsKWh.push(run.fromKWh)
    } else if (a && a.gap * b.gap < 0n) {
      const left = a.gap < 0n ? -a.gap : a.gap
      const right = b.gap < 0n ? -b.gap : b.gap
      const crossing = displayAUD(
        range * (b.share * left + a.share * right),
        denominator * (left + right),
        12,
      )
      crossingsKWh.push(crossing)
      ties.push(tie(a, b, crossing, crossing))
    }
  }
  const first = points[0]!
  return { leaderAtZero: first.gap === 0n ? null : leader(first), crossingsKWh, ties }
}

/** Vary only the share of available stored solar offered for sale.
 * Reprice the same physical days at each reachable bend. Return all ties
 * in mean daily kWh, with null leaders at the limits of the range.
 * Only isolated reversals also appear in crossingsKWh. */
export function exportCurve(pair: Pair, period: 'summer' | 'winter', s: Settings, date: string) {
  const hold = (reason: string) => ({ status: 'held' as const, reason })
  if (s.storedSales === 'decline' || s.strategy === 'set-and-forget') return hold('stored-sale-off')
  if (pair.some((p) => p.costs.annual === null)) return hold('incomparable')
  if (s.usageRegion || pair.some((p) => p.facts.schedule)) return hold('scheduled-curve')
  // Collapse equal physical days before multiplying exact tier denominators.
  const unique = new Map<string, Month>()
  for (const { day, weight } of pair[0].costs[period].samples) {
    const key = [day.available, day.curtailed, day.direct].join('/')
    const prior = unique.get(key)
    if (prior) prior.weight += weight
    else unique.set(key, { day, weight })
  }
  const months = [...unique.values()]
  const range = months.reduce((sum, x) => sum + x.weight * x.day.available, 0n)
  if (!range) return hold('insufficient-surplus')
  const { scale, shares } = bends(pair, months)
  const denominator = scale * kWh * months.reduce((sum, x) => sum + x.weight, 0n)
  function net(p: Plan, share: bigint) {
    // An annual amount requires complete seasonal purchases.
    let value = p.costs[period].beforeExports! * scale
    for (const { day, weight } of months) {
      const result = sales(p.facts, day, day.available * share, date, scale)
      if (result.credit === null) return null
      value -= result.credit * weight
    }
    return value
  }
  const points = []
  for (const share of shares) {
    const a = net(pair[0], share),
      b = net(pair[1], share)
    if (a === null || b === null) return hold('export-price')
    points.push({ share, gap: a - b })
  }
  return {
    status: 'indicative' as const,
    keys: pair.map((p) => p.facts.key),
    maximumKWh: displayAUD(range * scale, denominator, 12),
    ...crossingPoints(points, pair, range, denominator),
  }
}
