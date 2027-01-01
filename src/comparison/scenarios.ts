import { displayAUD, priceUnits, scale } from '../billing/money.ts'
import { profile, type Profile } from '../profile.ts'
import {
  compareScenario,
  eveningLocalTime,
  type Candidate,
  type ComparisonInput,
} from './compare.ts'

type Case = Pick<ComparisonInput, 'scenario' | 'day'>
type Policy = ComparisonInput['policy']
type Comparison = ReturnType<typeof compareScenario>
type Row = Comparison['rows'][number]
type Result = Row['result']

/**
 * Apply every policy to every scenario for one household. Reference indices
 * are zero-based. Positive differences mean higher costs than the reference.
 */
export type ScenarioSet = {
  at: string
  profile: unknown
  cases: readonly Case[]
  policies: readonly Policy[]
  reference?: { offerIndex: number; policyIndex: number } | undefined
}

type Outcome =
  | Pick<Extract<Result, { status: 'modelled' }>, 'status' | 'comparisonAUD' | 'evening'>
  | { status: Exclude<Result['status'], 'modelled'> }

/**
 * Subtract the displayed scenario costs in AUD after rounding each one. A positive result
 * means the candidate costs more. Return null unless both runs are modelled.
 */
export function difference(result: Outcome, reference: Outcome | undefined) {
  if (result.status !== 'modelled' || reference?.status !== 'modelled') return null
  return displayAUD(
    priceUnits(result.comparisonAUD)! - priceUnits(reference.comparisonAUD)!,
    scale,
    2,
  )
}

type Context = Omit<Comparison, 'at' | 'rows' | 'policy'>

/**
 * Compare each scenario with the first in a nonempty set. Different durations, interval
 * sizes or storage assumptions make a common cost range misleading.
 */
export function incompatibleInputs(cases: Context[]) {
  const first = cases[0]!
  const duration = (c: Context) => Date.parse(c.range.end) - Date.parse(c.range.start)
  const prices = cases.map(({ terminalValueAUDPerKWh: price }) => {
    if (price === null) return null
    const units = priceUnits(price)
    if (units === null) throw Error('Unsupported terminal price precision')
    return units
  })
  const changes = []
  if (cases.some((c) => duration(c) !== duration(first))) changes.push('duration')
  if (prices.some((p) => p !== prices[0])) changes.push('terminalValueAUDPerKWh')
  for (const key of ['intervalMinutes', 'initialBatteryWh', 'terminalMinimumWh'] as const) {
    if (cases.some((c) => c[key] !== first[key])) changes.push(key)
  }
  return changes
}

/**
 * Report coverage even when the cost range is unknown. Omitting a difficult weather case
 * could make a plan look safer. Require every evening checkpoint before reporting the
 * minimum energy above reserve and preserve ties at both cost extremes.
 */
export function summarise(runs: { scenarioId: string; result: Outcome }[], incompatible: string[]) {
  const missing = []
  const costs: { scenarioId: string; cost: bigint; comparisonAUD: string }[] = []
  let minimumEveningWh: number | null = null
  let completeEvenings = true
  for (const { scenarioId, result } of runs) {
    if (result.status !== 'modelled') {
      missing.push({ scenarioId, status: result.status })
      continue
    }
    costs.push({
      scenarioId,
      cost: priceUnits(result.comparisonAUD)!,
      comparisonAUD: result.comparisonAUD,
    })
    if (!result.evening?.samples.length) completeEvenings = false
    for (const { aboveReserveWh } of result.evening?.samples ?? []) {
      if (aboveReserveWh === null) completeEvenings = false
      else if (minimumEveningWh === null || aboveReserveWh < minimumEveningWh)
        minimumEveningWh = aboveReserveWh
    }
  }
  const coverage = { modelled: costs.length, total: runs.length, missing, incompatible }
  if (missing.length || incompatible.length)
    return { coverage, range: null, minimumEveningWh: null }

  // Retain every tied scenario even though one row supplies the display price.
  const extreme = (side: 'worst' | 'best') => {
    const selected = costs.reduce((current, next) => {
      if (side === 'worst') return next.cost > current.cost ? next : current
      return next.cost < current.cost ? next : current
    })
    return {
      comparisonAUD: selected.comparisonAUD,
      scenarioIds: costs.filter((c) => c.cost === selected.cost).map((c) => c.scenarioId),
    }
  }
  return {
    coverage,
    range: { worst: extreme('worst'), best: extreme('best') },
    minimumEveningWh: completeEvenings ? minimumEveningWh : null,
  }
}

/**
 * Select facts in household priority order without changing offer order, policy choices,
 * eligibility or simulated costs.
 */
export function focus(
  priorities: Profile['priorities'],
  row: Pick<Row, 'evidence' | 'screen' | 'assumptions'>,
  policy: Policy,
  summary: ReturnType<typeof summarise>,
) {
  const { evidence, screen, assumptions } = row
  return [...new Set(priorities)].map((priority) => {
    switch (priority) {
      case 'lowerDownside':
        return { priority, worst: summary.range?.worst ?? null }
      case 'higherSurplus':
        return { priority, best: summary.range?.best ?? null }
      case 'reserveCoverage':
        return {
          priority,
          localTime: eveningLocalTime,
          minimumAboveReserveWh: summary.minimumEveningWh,
        }
      case 'stableRates':
        return {
          priority,
          fixed: evidence.fixed,
          variationPresent: evidence.variationPresent,
          imports: evidence.imports.basis,
          exports: evidence.exports.basis,
        }
      case 'simplerOperation':
        return {
          priority,
          requirements: assumptions?.requirements ?? null,
          gridCharge:
            policy.kind !== 'self-consumption' && policy.charge
              ? (assumptions?.charge.operation ?? null)
              : 'none',
          batteryExport:
            policy.kind === 'selective-export' ? (assumptions?.export.operation ?? null) : 'none',
          effort: screen.effort,
        }
    }
  })
}

/**
 * Run each policy across every case. Compare only matched outcomes against
 * the explicit reference. Check coverage before interpreting a cost range.
 * @throws For empty inputs, duplicate scenario IDs or an unknown reference.
 */
export function compareScenarios(input: ScenarioSet, candidates: readonly Candidate[]) {
  const { cases, policies, reference } = input
  if (!cases.length || !policies.length || !candidates.length)
    throw Error('Provide cases, policies and offers')
  if (reference) {
    const { offerIndex, policyIndex } = reference
    const knownOffer = Number.isInteger(offerIndex) && candidates[offerIndex]
    const knownPolicy = Number.isInteger(policyIndex) && policies[policyIndex]
    if (!knownOffer || !knownPolicy) throw Error('Unknown reference offer or policy')
  }
  if (new Set(cases.map(({ scenario }) => scenario.id.trim())).size !== cases.length)
    throw Error('Duplicate scenario ID')

  const home = profile.parse(input.profile)

  // The independent day assessment does not depend on the dispatch policy.
  // Compute it just once per offer and scenario.
  const matrix = policies.map((policy, i) =>
    cases.map(({ scenario, day }) =>
      compareScenario(
        {
          at: input.at,
          profile: home,
          scenario,
          policy,
          ...(day && i === 0 ? { day } : {}),
        },
        candidates,
      ),
    ),
  )

  // Every policy has the same cases and offers in the same order.
  // The first policy also carries the separate day assessments.
  const first = matrix[0]!
  const incompatible = incompatibleInputs(first)
  const offers = first[0]!.rows.map((row, offerIndex) => {
    const { evidence, source, screen, assumptions } = row
    return {
      evidence,
      source,
      screen,
      assumptions,
      days: first.map((c) => ({ scenarioId: c.scenarioId, day: c.rows[offerIndex]!.day })),
      policies: matrix.map((group) => {
        const policy = group[0]!.policy
        const runs = group.map(({ scenarioId, rows }, i) => {
          const result = rows[offerIndex]!.result
          const baseline =
            reference && matrix[reference.policyIndex]![i]!.rows[reference.offerIndex]!.result
          return { scenarioId, result, differenceAUD: difference(result, baseline) }
        })
        const summary = summarise(runs, incompatible)
        return { policy, runs, summary, focus: focus(home.priorities, row, policy, summary) }
      }),
    }
  })
  return {
    at: input.at,
    information: 'current-interval' as const,
    reference: reference
      ? { offerIndex: reference.offerIndex, policyIndex: reference.policyIndex }
      : null,
    cases: first.map(({ rows: _rows, policy: _policy, at: _at, ...context }) => context),
    offers,
  }
}
