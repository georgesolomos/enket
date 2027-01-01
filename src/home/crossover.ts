import { displayAUD, scale } from '../billing/money.ts'
import { retained, creditFor, kWh, storedSaleVeto, type household } from './day.ts'
import type { evaluate } from './recurring.ts'
import type { RecurringContext } from './season.ts'
import { solarSale } from './sales.ts'

type Month = { sample: Pick<ReturnType<typeof household>, 'direct' | 'available'>; weight: bigint }
type Plan = {
  key: string
  beforeExports: bigint
  daytime: string
  timed: Parameters<typeof solarSale>[0] | null
}
type Pair = [Plan, Plan]
type Missing = { key: string; reason: string }
const held = (reason: string) => ({ status: 'held' as const, reason })

function block({ timed }: Plan, incentive: boolean) {
  if (!timed || 'pricing' in timed) return null
  if ('base' in timed) return incentive ? timed.inclusive?.firstKWh : null
  return timed.evening?.firstKWh
}

// A single share applies to each month's own available energy. Give every
// reachable tier fraction an exact integer position on the same axis.
// 361 keeps the displaced input exact and 2 includes the Balanced share.
function bounds(pair: Pair, months: Month[], incentive: boolean) {
  const tiers = pair.flatMap((plan) => {
    const limit = block(plan, incentive)
    return limit ? [BigInt(limit) * kWh] : []
  })
  const limits = new Set(months.map(({ sample }) => sample.available))
  const bends = []
  let units = 2n * retained
  for (const available of limits) {
    for (const tier of tiers) {
      if (tier >= available) continue
      bends.push({ tier, available })
      units *= available
    }
  }
  const shares = new Set([0n, units])
  for (const { tier, available } of bends) shares.add((units * tier) / available)
  return { units, shares: [...shares].sort((a, b) => (a < b ? -1 : 1)) }
}

type Axis = { months: Month[]; incentive: boolean; units: bigint; days: bigint; available: bigint }
function price(
  plan: Plan,
  share: bigint,
  { months, incentive, units }: Axis,
): Missing | { net: bigint; sold: bigint } {
  let net = plan.beforeExports * units
  let sold = 0n
  for (const { sample, weight } of months) {
    const direct = sample.direct * units
    const offered = sample.available * share
    const sale = plan.timed
      ? solarSale(plan.timed, { direct, offered }, incentive, units)
      : { direct, sold: 0n, credit: 0n }
    if ('hold' in sale) return { key: plan.key, reason: sale.hold }
    net -= weight * (sale.credit + creditFor(sale.direct, plan.daytime))
    sold += weight * sale.sold
  }
  return { net, sold }
}

function compareAt(pair: Pair, share: bigint, axis: Axis) {
  const first = price(pair[0], share, axis)
  if ('reason' in first) return first
  const second = price(pair[1], share, axis)
  if ('reason' in second) return second
  const difference = first.net - second.net
  const denominator = axis.days * axis.units * kWh
  const daily = ({ net, sold }: { net: bigint; sold: bigint }) => ({
    netAUD: displayAUD(net, denominator * scale * 10n, 12),
    soldKWh: displayAUD(sold, denominator, 12),
  })
  const leader = difference < 0n ? pair[0] : pair[1]
  const point = {
    offeredKWh: displayAUD(axis.available * share, denominator, 12),
    leaderKey: difference === 0n ? null : leader.key,
    first: daily(first),
    second: daily(second),
  }
  return { share, difference, point }
}

type Vertex = Exclude<ReturnType<typeof compareAt>, Missing>

// Between consecutive monthly boundaries the tariff and the loss decision
// are constant per kWh. Only opposite signs establish a change of lead.
// A touch at the end or an interval of equal costs is not a crossing.
function changes(vertices: Vertex[], axis: Axis) {
  const crossingsKWh: string[] = []
  for (const [i, right] of vertices.entries()) {
    const left = vertices[i - 1]
    if (!left || right.difference === 0n) continue
    if (left.difference === 0n) {
      const previous = vertices[i - 2]
      if (previous && previous.difference * right.difference < 0n)
        crossingsKWh.push(left.point.offeredKWh)
      continue
    }
    if (left.difference * right.difference >= 0n) continue
    const a = left.difference < 0n ? -left.difference : left.difference
    const b = right.difference < 0n ? -right.difference : right.difference
    const weighted = left.share * b + right.share * a
    crossingsKWh.push(
      displayAUD(axis.available * weighted, axis.units * (a + b) * axis.days * kWh, 12),
    )
  }
  return crossingsKWh
}

/**
 * Compare two priced seasonal examples on matching physical days. Vary the
 * same fraction of each day's spare stored solar, retaining direct exports
 * on flat plans. Stop at the last priced tier if a higher one is unresolved.
 * When the active strategy falls beyond that point, return a partial curve
 * with no active price. Inputs use exact household units. Outputs are mean daily kWh and AUD.
 */
export function exportCurve(
  pair: Pair,
  months: Month[],
  incentive: boolean,
  strategy: 'balanced' | 'maximise-earnings' = 'balanced',
) {
  const available = months.reduce((sum, m) => sum + m.sample.available * m.weight, 0n)
  const days = months.reduce((sum, m) => sum + m.weight, 0n)
  if (available === 0n) return held('insufficient-surplus')
  const { units, shares } = bounds(pair, months, incentive)
  const axis = { units, available, days, months, incentive }
  const vertices: Vertex[] = []
  let truncated: Missing | null = null
  for (const share of shares) {
    const result = compareAt(pair, share, axis)
    if ('reason' in result) {
      if (vertices.length < 2) return { ...held(result.reason), key: result.key }
      truncated = result
      break
    }
    vertices.push(result)
  }
  const active = compareAt(pair, strategy === 'balanced' ? units / 2n : units, axis)
  const curve = {
    points: vertices.map((v) => v.point),
    crossingsKWh: changes(vertices, axis),
    truncated,
  }
  if ('reason' in active)
    return { ...curve, status: 'partial' as const, active: null, truncated: active }
  return { status: 'indicative' as const, ...curve, active: active.point }
}

type Row = ReturnType<typeof evaluate>

function exportPlan(row: Row, period: 'summer' | 'winter'): Plan {
  const { facts, directSolarRate } = row.result
  // Only comparable keys with known daytime rates enter the pair.
  return {
    key: facts.key,
    beforeExports: row.exportSeasons[period]!.beforeExports,
    timed: facts.retailer.basis === 'timed' ? facts.retailer : null,
    daytime: directSolarRate.price!,
  }
}

function periodCurve(
  first: Row,
  second: Row,
  period: 'summer' | 'winter',
  query: RecurringContext['request'],
) {
  const { months } = first.exportSeasons[period]!
  const other = second.exportSeasons[period]!.months
  // A shifted SolarMax timer can change inverter sharing. One offered
  // quantity cannot describe two different physical settings.
  if (months.some(({ sample }, i) => sample.available !== other[i]!.sample.available))
    return held('different-sale-limits')
  if (query.strategy === 'set-and-forget') return held('set-and-forget')
  return exportCurve(
    [exportPlan(first, period), exportPlan(second, period)],
    months,
    query.zerohero.eveningIncentive,
    query.strategy,
  )
}

/**
 * Offer a stable pair from complete whole-home rows before display sorting.
 * Keep an explicit unavailable pair held. Neither a strategy nor a chart
 * can override an owner's veto or confirm permission to sell stored solar.
 */
export function crossovers(
  rows: Row[],
  comparableKeys: string[],
  { request, settings }: Pick<RecurringContext, 'request' | 'settings'>,
) {
  const byKey = new Map(rows.map((row) => [row.result.facts.key, row]))
  const optionKeys = comparableKeys.filter((key) => {
    const row = byKey.get(key)
    return (
      row?.annual != null &&
      row.result.directSolarRate.price !== null &&
      row.exportSeasons.summer &&
      row.exportSeasons.winter
    )
  })
  const pair = request.exportPair ?? optionKeys.slice(0, 2)
  const unavailable = (reason: string) => ({
    optionKeys,
    pair,
    summer: held(reason),
    winter: held(reason),
  })
  if (!request.home.solar || !request.home.battery) return unavailable('requires-solar-and-battery')
  if (request.circuit === 'yes') return unavailable('controlled-load')
  const veto = storedSaleVeto(settings)
  if (veto) return unavailable(veto)
  const [a, b] = pair
  if (!a || !b) return unavailable('need-two-plans')
  const first = byKey.get(a)
  const second = byKey.get(b)
  if (!first || !second || !optionKeys.includes(a) || !optionKeys.includes(b))
    return unavailable('pair-unavailable')
  return {
    optionKeys,
    pair,
    summer: periodCurve(first, second, 'summer', request),
    winter: periodCurve(first, second, 'winter', request),
  }
}
