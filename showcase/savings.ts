import { createStaticCatalogue } from '../src/national/snapshot.ts'
import type { EntryHome, TableOrder } from '../site/model.ts'
import type { Query } from '../src/national/request.ts'
import type { Reference } from '../site/ui/household.ts'
import {
  comparisonChoices,
  defaultPayment,
  clearFilters,
  preset,
  type Preferences,
} from '../site/ui/preferences.ts'
import { defaultSystem, withSystem } from '../site/ui/system.ts'
import { defaultTariff, defaultUsage, withUsage, type HouseholdTariff } from '../site/ui/usage.ts'
import { at, editions } from './generated/editions.ts'

type Scenario = keyof typeof editions
async function load(scenario: Scenario) {
  const files = new Map(editions[scenario])
  const catalogue = createStaticCatalogue(async (path) => files.get(path)!)
  await catalogue.refresh('5000')
  return catalogue
}

// The small fictional catalogues travel with Storybook. Use the worker's
// own validated comparison in memory, without a request or a second calculator.
const catalogues = {
  winter: await load('winter'),
  solar: await load('solar'),
  payment: await load('payment'),
  filters: await load('filters'),
}
export type LocalEdition = {
  at: string
  compare: ReturnType<typeof createStaticCatalogue>['compare']
}

type Edits = HouseholdTariff & {
  edition?: LocalEdition | undefined
  home: EntryHome
  order: TableOrder
  usage: typeof defaultUsage
  system: typeof defaultSystem
  payment: typeof defaultPayment
  includeOffers: Query['includeOffers']
  filters: typeof clearFilters
  hiddenRetailers: string[]
  starredKeys: string[]
  exportPair: Query['exportPair']
}

export function compare(
  scenario: Scenario,
  routine: Query['strategy'] | Preferences,
  current: Reference,
  edits: Partial<Edits> = {},
) {
  const {
    home = { postcode: '5000', solar: scenario !== 'winter', battery: true },
    rates = defaultTariff.rates,
    circuit = defaultTariff.circuit,
    order = { sort: 'annual', descending: false },
    usage = defaultUsage,
    system = defaultSystem,
    payment = defaultPayment,
    filters = clearFilters,
    starredKeys = [],
    exportPair,
  } = edits
  const { result } = (edits.edition ?? catalogues[scenario]).compare({
    at: edits.edition?.at ?? at,
    ...comparisonChoices(
      withSystem(
        withUsage(
          scenario === 'payment' && edits.usage ? { ...home, overnightKWh: 9 } : home,
          usage,
        ),
        system,
      ),
      typeof routine === 'string' ? preset(routine) : routine,
      payment,
    ),
    includeOffers: edits.includeOffers,
    usage: rates,
    circuit,
    ...order,
    ...filters,
    hiddenRetailers: edits.hiddenRetailers,
    starredKeys,
    exportPair,
    current: typeof current === 'string' ? current : undefined,
    manual: current && typeof current === 'object' ? current : undefined,
  })
  if (!result) throw Error('Missing savings example')
  return result.comparison
}
