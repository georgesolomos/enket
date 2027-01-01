import { reviewedPlan, type filterOffers } from './filters.ts'
import type { evaluate } from './recurring.ts'
import type { request } from './day.ts'

type Filters = ReturnType<typeof filterOffers>['filters']
type Plan = Filters['groups'][number]['plan']
type Season = Pick<
  ReturnType<typeof evaluate>['result']['summer'],
  | 'storedSolarKWh'
  | 'directSolarKWh'
  | 'freeHouseKWh'
  | 'freeChargeKWh'
  | 'paidChargeKWh'
  | 'middayChargeKWh'
  | 'lowImportRewardAUD'
>
type Example = { summer: Season; winter: Season }
type View = 'suggested' | 'all' | 'shortlist'

// Reviewed product labels, independent of mutable source titles and endpoints.
const labels = {
  free4: ['OVO', 'Free 4'],
  anytime: ['Future X', 'Anytime'],
  'agl-standing': ['AGL', 'Standing Offer'],
  'agl-rewards': ['AGL', 'Battery Rewards'],
  'happy-hour': ['Flow Power', 'Happy Hour'],
  'happy-hour-ev': ['Flow Power', 'Happy Hour EV'],
  'flow-4free': ['Flow Power', '4Free'],
  'flow-4free-ev': ['Flow Power', '4Free EV'],
  zerohero: ['GloBird', 'ZEROHERO'],
  four4free: ['GloBird', 'FOUR4FREE'],
  solarmax: ['CovaU', 'SolarMax'],
  dodo: ['Dodo', 'Solar Sharer'],
  origin: ['Origin', 'Battery Earner'],
} as const satisfies Record<Plan, readonly [string, string]>

// Seasonal flows and rewards are nonnegative canonical decimal strings.
function positive(value: string | null | undefined) {
  return value != null && value !== '0'
}

function use({ summer, winter }: Example, field: keyof Season) {
  const values = [summer[field], winter[field]]
  if (values.some(positive)) return 'used'
  return values.includes(null) ? 'unknown' : 'idle'
}

const action = <T extends string>(name: T) => ({ action: name, omission: null })
const omit = <T extends string>(reason: T) => ({ action: null, omission: reason })

function peakAction(days: Example, solar: boolean, plan: Plan) {
  const paid = use(days, 'paidChargeKWh')
  if (paid === 'used') {
    if (use(days, 'middayChargeKWh') === 'used') return action('daytime-refill')
    return action('overnight-refill')
  }
  if (!solar) return omit(paid === 'unknown' ? 'refill-unknown' : 'no-paid-refill')
  if (paid === 'unknown') return action('check-purchases')
  return action(plan === 'agl-rewards' ? 'shift-to-daytime' : 'avoid-evening-peak')
}

function windowAction(plan: Plan, days: Example) {
  const charge = use(days, 'freeChargeKWh')
  const house = use(days, 'freeHouseKWh')
  // A paid top-up changes the advice even when the home uses free hours.
  if (use(days, 'paidChargeKWh') === 'used') {
    if (plan === 'solarmax') return action('overnight-refill')
    if (plan === 'dodo') return action('paid-refill')
  }

  if (charge === 'used') return action('charge-in-free-hours')
  if (house === 'used') return action('use-free-hours')
  if (charge === 'unknown' || house === 'unknown') return action('check-window')
  if (plan === 'solarmax' && use(days, 'directSolarKWh') === 'used')
    return action('compare-direct-exports')
  return action('consider-shifting-load')
}

function adjustedAction(plan: Plan, days: Example, sale: 'unknown' | 'idle') {
  if (plan === 'happy-hour' || plan === 'happy-hour-ev')
    return omit(sale === 'unknown' ? 'sale-unknown' : 'no-stored-sale')
  const window = windowAction(plan, days)
  const { action } = window
  if (action === 'use-free-hours' || action === 'charge-in-free-hours') return window
  if (action === 'check-window' || sale === 'unknown') return omit('free-use-or-sale-unknown')
  return omit('no-free-use-or-sale')
}

function flatAction(plan: Plan, days: Example, anytime: boolean) {
  if (use(days, 'directSolarKWh') === 'used') return action('compare-direct-exports')
  if (plan === 'agl-standing' && anytime) return omit('duplicate-anytime')
  return action('buy-anytime')
}

/**
 * Explain one inspected alternative using its mean daily flows. An unknown
 * flow cannot demonstrate a sale or refill. An action is conditional on the
 * version's checks, even if no annual estimate is available.
 */
export function describeAction(
  plan: Plan,
  days: Example,
  { solar, anytime }: { solar: boolean; anytime: boolean },
) {
  if (plan === 'zerohero' && use(days, 'lowImportRewardAUD') === 'used')
    return action('avoid-evening-imports')
  const sale = use(days, 'storedSolarKWh')
  if (sale === 'used') return action('sell-stored-solar')
  if (plan === 'origin' || plan === 'agl-rewards') return peakAction(days, solar, plan)
  if (plan === 'anytime' || plan === 'agl-standing') return flatAction(plan, days, anytime)
  if (
    plan === 'happy-hour' ||
    plan === 'happy-hour-ev' ||
    plan === 'flow-4free' ||
    plan === 'flow-4free-ev'
  )
    return adjustedAction(plan, days, sale)
  return windowAction(plan, days)
}

type Candidate = {
  key: string
  retailer: string
  retained: boolean
  omission: ReturnType<typeof describeAction>['omission']
}

/** Limit automatic suggestions in catalogue order. Input already respects the shortlist filter. */
export function selectSuggestions<T extends Candidate>(matches: T[], view: View) {
  const counts = new Map<string, number>()
  const suggestedKeys: string[] = []
  const extras: string[] = []
  const candidates = matches.map(({ omission: original, ...row }) => {
    const count = counts.get(row.retailer) ?? 0
    let omission: Candidate['omission'] | 'retailer-limit' | 'suggestion-limit' = original
    if (count >= 2) omission ??= 'retailer-limit'
    if (suggestedKeys.length >= 12) omission ??= 'suggestion-limit'
    if (!omission) {
      counts.set(row.retailer, count + 1)
      suggestedKeys.push(row.key)
    } else if (row.retained) extras.push(row.key)
    return { ...row, omission }
  })
  const visibleKeys =
    view === 'suggested' ? [...suggestedKeys, ...extras] : matches.map((row) => row.key)
  return { view, candidates, suggestedKeys, visibleKeys }
}

/** Select actions after filtering and grouping. Never spend a suggestion slot on the pin. */
export function recommend(
  query: ReturnType<typeof request.parse>,
  filters: Filters,
  rows: ReturnType<typeof evaluate>[],
) {
  const byKey = new Map(rows.map(({ result }) => [result.facts.key, result]))
  const groups = filters.groups.filter((group) => group.inspectKey !== query.current)
  const anytime = groups.some((group) => group.plan === 'anytime')
  const matches = groups.map(({ plan, inspectKey: key, keptKey }) => {
    const [retailer, name] = labels[plan]
    const retained = keptKey === key || query.starredKeys.includes(key)
    // Each group was built from these active rows on this call.
    const decision = describeAction(plan, byKey.get(key)!, { solar: query.home.solar, anytime })
    return { key, plan, retailer, name, retained, ...decision }
  })
  let view: View = query.allMatches ? 'all' : 'suggested'
  if (query.shortlistOnly) view = 'shortlist'
  return selectSuggestions(matches, view)
}

/**
 * Choose one positive daily quantity to illustrate a season, including on
 * a partial estimate. Null leaves no highlighted flow. Read the net status
 * and checks separately before describing any benefit.
 */
export function highlight(day: Season, period: 'summer' | 'winter') {
  if (period === 'winter' && positive(day.freeChargeKWh)) return 'freeChargeKWh'
  const fields = [
    'storedSolarKWh',
    'freeChargeKWh',
    'lowImportRewardAUD',
    'middayChargeKWh',
    'paidChargeKWh',
    'directSolarKWh',
    'freeHouseKWh',
  ] as const
  return fields.find((field) => positive(day[field])) ?? null
}

/** Label all recurring keys, including the pin and saved versions outside filters. Solar enables the sell track. */
export function explanations(
  home: Pick<ReturnType<typeof request.parse>['home'], 'solar'>,
  rows: ReturnType<typeof evaluate>[],
) {
  const tracks = home.solar ? (['buy', 'sell'] as const) : (['buy'] as const)
  const byKey = Object.fromEntries(
    rows.map(({ result }) => {
      const plan = reviewedPlan(result.facts)
      const [retailer, name] = labels[plan]
      return [
        result.facts.key,
        {
          plan,
          retailer,
          name,
          summer: highlight(result.summer, 'summer'),
          winter: highlight(result.winter, 'winter'),
        },
      ]
    }),
  )
  return { tracks, byKey }
}
