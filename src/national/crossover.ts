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
  let scale = 361n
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
function crossingPoints(
  points: { share: bigint; gap: bigint }[],
  range: bigint,
  denominator: bigint,
) {
  const crossingsKWh: string[] = []
  for (const [i, b] of points.entries()) {
    const a = points[i - 1]
    if (!a || !b.gap) continue
    if (!a.gap) {
      const previous = points[i - 2]
      if (previous && previous.gap * b.gap < 0n)
        crossingsKWh.push(displayAUD(range * a.share, denominator, 12))
    } else if (a.gap * b.gap < 0n) {
      const left = a.gap < 0n ? -a.gap : a.gap
      const right = b.gap < 0n ? -b.gap : b.gap
      crossingsKWh.push(
        displayAUD(range * (b.share * left + a.share * right), denominator * (left + right), 12),
      )
    }
  }
  return crossingsKWh
}

/** Vary only the share of available stored solar offered for sale.
 * Reprice the same physical days at each reachable bend. */
export function exportCurve(pair: Pair, period: 'summer' | 'winter', s: Settings, date: string) {
  const hold = (reason: string) => ({ status: 'held' as const, reason })
  if (s.storedSales === 'decline' || s.strategy === 'set-and-forget') return hold('stored-sale-off')
  if (pair.some((p) => p.costs.annual === null)) return hold('incomparable')
  const months = pair[0].costs[period].samples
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
    crossingsKWh: crossingPoints(points, range, denominator),
  }
}
