import { recurringCosts } from './recurring.ts'
import type { Recurring } from './terms.ts'
import type { Settings } from './request.ts'
import { aud, kWh, rate } from './day.ts'

type Season = { net: bigint | null }
type Estimate = {
  facts: { key: string }
  costs: { annual: bigint | null; summer: Season; winter: Season }
}

/** Compare two eligible estimates in the requested order. A positive
 * first-minus-second amount favours the second plan. Seasonal differences
 * are totals over the same dates. Threshold is validated AUD, including zero.
 * Never decide ties, order or closeness from the displayed strings. */
export function annualGap(a: Estimate | undefined, b: Estimate | undefined, thresholdAUD: number) {
  const held = { status: 'held', reason: 'incomparable' } as const
  if (!a || !b || a.costs.annual === null || b.costs.annual === null) return held
  const { summer, winter } = a.costs
  if (
    summer.net === null ||
    winter.net === null ||
    b.costs.summer.net === null ||
    b.costs.winter.net === null
  )
    return held
  const keys = [a.facts.key, b.facts.key] as const
  function difference(value: bigint) {
    let cheaperKey: string | null = null
    if (value < 0n) cheaperKey = keys[0]
    if (value > 0n) cheaperKey = keys[1]
    return { differenceAUD: aud(value), cheaperKey, tie: value === 0n }
  }
  const gap = a.costs.annual - b.costs.annual
  const warm = summer.net - b.costs.summer.net
  const cold = winter.net - b.costs.winter.net
  const limit = rate(String(thresholdAUD)) * 10n * kWh
  return {
    status: 'indicative' as const,
    keys,
    ...difference(gap),
    close: gap > -limit && gap < limit,
    summer: difference(warm),
    winter: difference(cold),
    seasonalTradeOff: warm * cold < 0n,
  }
}

type Candidate = {
  facts: Recurring
  costs: { annual: bigint | null }
}

// Each scenario prices all dates before weighting. Monthly export pools
// and monthly maxima cannot combine this way. A missing amount stays held.
function variedCost(plan: Candidate, home: Settings, date: string, at: number) {
  const { facts, costs } = plan
  if (costs.annual === null || facts.automatic?.peak || facts.automatic?.averageMonths) return null
  const run = (eveningVariation: 'mild' | 'busy') =>
    recurringCosts(facts, { ...home, eveningVariation }, date, at).annual
  const mild = run('mild')
  const busy = run('busy')
  if (mild === null || busy === null) return null
  return mild + 2n * costs.annual + busy
}

/** Flag a cheaper close alternative under a quarter mild, half ordinary,
 * and quarter busy evening mix. Input is in eligible annual order. Reuse
 * equivalent prices across tied versions. Compare exact quarter units.
 * An absent warning does not establish that the choice is robust. */
export function eveningChange(
  ranked: Candidate[],
  home: Settings,
  date: string,
  at: number,
  thresholdAUD: number,
) {
  const leader = ranked[0]
  if (!home.battery || !home.usageRegion || leader?.costs.annual == null || ranked.length < 2)
    return
  const ceiling = leader.costs.annual + rate(String(thresholdAUD)) * 10n * kWh
  const seen = new Set([leader.costs])
  let original: bigint | undefined
  let saving = 0n
  let key = ''
  for (const plan of ranked) {
    if (plan.costs.annual === null || plan.costs.annual >= ceiling) break
    if (seen.has(plan.costs)) continue
    seen.add(plan.costs)
    if (original === undefined) {
      const cost = variedCost(leader, home, date, at)
      if (cost === null) return
      original = cost
    }
    const cost = variedCost(plan, home, date, at)
    if (cost !== null && original - cost > saving) {
      saving = original - cost
      key = plan.facts.key
    }
  }
  return key ? { key, savingAUD: aud(saving / 4n) } : undefined
}
