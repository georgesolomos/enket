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
