import type { HomeRequest } from '../src/national/request.ts'
import type { EntryHome, Model, TableOrder } from './model.ts'
import type { Loaded, createSession } from './session.ts'
import type { Reference } from './ui/household.ts'
import {
  clearFilters,
  comparisonChoices,
  defaultPayment,
  defaults,
  preset,
  type Preferences,
} from './ui/preferences.ts'
import { defaultSystem, withSystem } from './ui/system.ts'
import {
  consumptionOnly,
  defaultTariff,
  defaultUsage,
  startingUsage,
  withUsage,
} from './ui/usage.ts'
import { shortlistLeaders } from './ui/shortlist.ts'
import type { SupplyAnswer } from './ui/supply.ts'

// Remember navigation separately so opening a panel never contacts the worker.
export type Navigation = {
  panel: 'household' | 'system' | 'battery' | null
  expanded: Record<string, boolean>
}

export function hasCircuitExamples(model: Model) {
  return Object.values(model.versions).some(
    ({ facts }) => facts.kind === 'recurring' && facts.controlledLoad && !!facts.automatic,
  )
}

export function initialSettings(baseline?: Model) {
  return {
    solarKW: baseline?.assumptions.solarKW,
    order: { sort: 'annual', descending: false } as TableOrder,
    ...defaultTariff,
    system: { ...defaultSystem },
    usage: baseline ? startingUsage(baseline.assumptions) : { ...defaultUsage },
    preferences: { ...defaults },
    payment: { ...defaultPayment },
    includeOffers: { seniors: false, ev: false },
    filters: { ...clearFilters },
    current: null as Reference,
    hiddenRetailers: [] as string[],
    starred: [] as string[],
    selected: [] as string[],
    comparing: false,
  }
}
export type Settings = ReturnType<typeof initialSettings>
/** Consumption follows the home. A change in panel size needs fresh generation estimates. */
export function restoreSettings(baseline: Model, saved?: Settings): Settings {
  if (!saved) return initialSettings(baseline)
  const { solarKW } = baseline.assumptions
  if (saved.solarKW === solarKW) return saved
  return { ...saved, solarKW, usage: consumptionOnly(saved.usage) }
}
type Pair = Model['comparison']['selectedPair']
type Keys = [string, string]
type Ask = (query: HomeRequest) => Promise<Model | undefined>

export function queryFor(
  home: EntryHome,
  options: Settings,
  at: string,
  preferences = options.preferences,
): HomeRequest {
  const { system, usage, payment, rates, circuit, order, filters, current, starred } = options
  return {
    at,
    estimateAtListedRates: true,
    ...comparisonChoices(withSystem(withUsage(home, usage), system), preferences, payment),
    includeOffers: options.includeOffers,
    usage: rates,
    circuit,
    ...order,
    ...filters,
    noVppOnly: home.battery && filters.noVppOnly,
    eveningBoostOnly: home.solar && home.battery && filters.eveningBoostOnly,
    hiddenRetailers: options.hiddenRetailers,
    starredKeys: starred,
    current: typeof current === 'string' ? current : undefined,
    manual: current && typeof current === 'object' ? current : undefined,
  }
}

// The worker resolves blank usage to the local profile. The starting
// sliders show those same means, so no second pass is needed to set them.
export function openingQuery(home: EntryHome, at: string): HomeRequest {
  return {
    at,
    estimateAtListedRates: true,
    ...comparisonChoices(withSystem(home, defaultSystem), defaults, defaultPayment),
    sort: 'annual',
    descending: false,
    circuit: defaultTariff.circuit,
  }
}

function alternative(home: EntryHome, preferences: Preferences) {
  if (!home.battery) return
  if (preferences.routine === 'custom')
    return home.solar && preferences.share ? { ...preferences, share: 0 } : undefined
  return preset(preferences.routine === 'set-and-forget' ? 'balanced' : 'set-and-forget')
}

async function seasonalPairs(model: Model, query: HomeRequest, ask: Ask) {
  const { annualPick, summerPick, winterPick, leadingPair } = model.comparison
  const pairs = new Map<string, Pair>()
  if (annualPick && leadingPair.status === 'indicative') {
    for (const key of new Set([summerPick, winterPick])) {
      if (!key || leadingPair.keys.includes(key)) continue
      const extra = await ask({ ...query, exportPair: [annualPick, key] })
      if (!extra) return
      pairs.set(key, extra.comparison.selectedPair)
    }
  }
  return ([, key]: Keys): Pair => pairs.get(key) ?? { status: 'held', reason: 'incomparable' }
}

async function leaders(model: Model, query: HomeRequest, ask: Ask) {
  const { comparison: c } = model
  const tied = new Set([
    c.leadingPair.status === 'indicative' && c.leadingPair.tie && c.annualPick,
    c.summerTie && c.summerPick,
    c.winterTie && c.winterPick,
  ])
  const pairs = new Map<string, Pair>()
  const id = (keys: Keys) => [...keys].sort().join(':')
  for (const first of tied) {
    if (!first) continue
    for (const next of c.comparableKeys) {
      const keys: Keys = [first, next]
      if (first === next || pairs.has(id(keys))) continue
      const result = await ask({ ...query, exportPair: keys })
      if (!result) return
      pairs.set(id(keys), result.comparison.selectedPair)
    }
  }
  return shortlistLeaders(c, (keys) => pairs.get(id(keys))!)
}

async function shortlist(keys: string[], query: HomeRequest, ask: Ask) {
  const [a, b] = keys
  if (!a || !b) return
  const subset: HomeRequest = {
    ...query,
    starredKeys: keys,
    shortlistOnly: true,
    exportPair: keys.length === 2 ? [a, b] : undefined,
  }
  const model = await ask(subset)
  if (!model) return
  const rows = keys.map((key) => model.versions[key]!)
  if (keys.length === 2) return { rows, pair: model.comparison.selectedPair, leaders: undefined }
  const winners = await leaders(model, subset, ask)
  if (winners) return { rows, pair: undefined, leaders: winners }
  return
}

type Session = Pick<ReturnType<typeof createSession>, 'load'>

// Keep every version
// for current-plan lookup, but only list matches for the home's circuit.
function circuitMatches(model: Model): Model {
  const { comparison, versions } = model
  const matchingKeys = comparison.matchingKeys.filter(
    (key) => !versions[key]!.blocks.includes('circuit-mismatch'),
  )
  return { ...model, comparison: { ...comparison, matchingKeys } }
}

/** Commit one complete set of results. Superseded requests stop before any further work. */
export async function calculate(
  session: Session,
  first: Loaded,
  home: EntryHome,
  choice: SupplyAnswer | undefined,
  options: Settings,
  at: string,
  operation: 'submit' | 'edit' = 'edit',
) {
  // Limited pages have no filter controls. Ignore display choices only for this request.
  const rows = Object.values(first.result.comparison.versions)
  const editable = rows.some((row) => row.facts.kind === 'recurring')
  // Only a fresh submission made with openingQuery can reuse the reply.
  const reuse =
    operation === 'submit' &&
    JSON.stringify(options) === JSON.stringify(initialSettings(first.result.comparison))
  const query = reuse ? openingQuery(home, at) : queryFor(home, options, at)
  if (!editable) Object.assign(query, clearFilters, { usage: 'any' })
  let response = first.response
  const ask: Ask = async (input) => {
    const result = await session.load(input, choice, false)
    if (!result) return
    if (
      !('result' in result) ||
      result.response.snapshot !== first.response.snapshot ||
      result.result.distributor !== first.result.distributor
    )
      throw Error('Comparison unavailable')
    if (input === query) response = result.response
    return result.result.comparison
  }
  const reply = reuse ? first.result.comparison : await ask(query)
  if (!reply) return
  const model = editable ? circuitMatches(reply) : reply
  const other = editable ? alternative(home, options.preferences) : undefined
  // Only expanded details use the second routine. Retain the exact decision
  // instant and edition, and let navigation or another edit cancel the work.
  const loadAlternative = other ? () => ask(queryFor(home, options, at, other)) : undefined
  const pairFor = await seasonalPairs(model, query, ask)
  if (!pairFor) return
  const keys = options.selected
  const comparing =
    editable &&
    options.comparing &&
    keys.length >= 2 &&
    keys.every((k) => model.comparison.matchingKeys.includes(k))
  const selection = comparing ? await shortlist(keys, query, ask) : undefined
  if (comparing && !selection) return
  return { response, model, editable, loadAlternative, pairFor, selection, options }
}
export type Results = NonNullable<Awaited<ReturnType<typeof calculate>>>
