import { createStaticCatalogue } from '../src/national/snapshot.ts'
import type { Query } from '../src/national/request.ts'
import type { Reference } from '../site/ui/household.ts'
import { batteryChoices, preset, type Preferences } from '../site/ui/preferences.ts'
import { defaultSystem, withSystem } from '../site/ui/system.ts'
import { defaultUsage, withUsage } from '../site/ui/usage.ts'
import { at, editions } from './generated/editions.ts'

type Scenario = keyof typeof editions
async function load(scenario: Scenario) {
  const files = new Map(editions[scenario])
  const catalogue = createStaticCatalogue(async (path) => files.get(path)!)
  await catalogue.refresh('5000')
  return catalogue
}

// The two tiny fictional catalogues travel with Storybook. Use the worker's
// own validated comparison in memory, without a request or a second calculator.
const catalogues = { winter: await load('winter'), solar: await load('solar') }
export function compare(
  scenario: Scenario,
  routine: Query['strategy'] | Preferences,
  current: Reference,
  usage = defaultUsage,
  system = defaultSystem,
) {
  const { result } = catalogues[scenario].compare({
    at,
    ...batteryChoices(
      withSystem(
        withUsage({ postcode: '5000', solar: scenario === 'solar', battery: true }, usage),
        system,
      ),
      typeof routine === 'string' ? preset(routine) : routine,
    ),
    current: typeof current === 'string' ? current : undefined,
    manual: current && typeof current === 'object' ? current : undefined,
  })
  if (!result) throw Error('Missing savings example')
  return result.comparison
}
