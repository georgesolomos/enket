import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { createStaticCatalogue } from '../src/national/snapshot.ts'
import type { Query } from '../src/national/request.ts'
import type { DetailHome } from '../site/ui/details.ts'
import { at } from '../test/fixtures/national.ts'
import { australianEdition, adelaideEdition } from '../test/fixtures/australia.ts'
import { lookupExample } from './lookup.ts'
import { solarEdition } from './solar.ts'
import { tiers, winter } from '../test/fixtures/comparison.ts'

// Prepare the fixed examples once. Only the editable savings examples also
// need the synthetic editions to reprice a household's draft offline.
async function batteryHome(
  files: Map<string, string>,
  { postcode, solar = false, network }: { postcode: string; solar?: boolean; network?: string },
) {
  const catalogue = createStaticCatalogue(async (path) => files.get(path)!)
  await catalogue.refresh(postcode, network)
  return (strategy: Query['strategy']) => {
    const { result } = catalogue.compare(
      { at, home: { postcode, solar, battery: true }, strategy },
      network,
    )
    if (!result) throw Error('Missing synthetic comparison')
    const { comparison, versions, assumptions } = result.comparison
    const {
      reserveKWh,
      efficiencyEachWay,
      importLimitKW,
      inverterKW,
      exportLimitKW,
      zone,
      rewardPercent,
    } = assumptions
    const home: DetailHome = {
      solar,
      battery: assumptions.battery,
      usableKWh: assumptions.usableKWh,
      reserveKWh,
      efficiencyEachWay,
      importLimitKW,
      inverterKW,
      exportLimitKW,
      zone,
      rewardPercent,
    }
    return {
      comparison,
      versions,
      assumptions: home,
      profile: { solarKW: assumptions.solarKW, monthly: assumptions.solarYield },
    }
  }
}

function routines(compare: Awaited<ReturnType<typeof batteryHome>>) {
  return {
    balanced: compare('balanced'),
    'set-and-forget': compare('set-and-forget'),
    'maximise-earnings': compare('maximise-earnings'),
  }
}
const national = await australianEdition()
const offers = (await batteryHome(national, { postcode: '5000', solar: true }))('balanced')
const features = Object.values(offers.versions).filter((row) =>
  ['REWARD1@EME', 'MANAGED1@EME', 'DISCOUNT1@EME'].includes(row.facts.planId),
)
const disputed = await batteryHome(national, {
  postcode: '3062',
  network: 'AusNet Services (electricity)',
})
const lookup = await lookupExample()
const simple = (await batteryHome(await tiers(), { postcode: '5000', solar: true }))('balanced')
const editions = {
  winter: await winter(),
  solar: await solarEdition(),
  payment: await adelaideEdition('payment'),
  filters: await adelaideEdition('filters'),
}
const cases = {
  winter: routines(await batteryHome(editions.winter, { postcode: '5000' })),
  solar: routines(await batteryHome(editions.solar, { postcode: '5000', solar: true })),
  payment: (await batteryHome(editions.payment, { postcode: '5000', solar: true }))('balanced'),
  filters: (await batteryHome(editions.filters, { postcode: '5000', solar: true }))('balanced'),
  disputed: disputed('balanced'),
}

const out = 'showcase/generated'
mkdirSync(out + '/fonts', { recursive: true })
writeFileSync(
  out + '/editions.ts',
  `export const at = ${JSON.stringify(at)}
export const supplyFiles: [string,string][] = ${JSON.stringify([...national])}
export const editions: Record<'winter'|'solar'|'payment'|'filters',[string,string][]> = ${JSON.stringify(Object.fromEntries(Object.entries(editions).map(([key, files]) => [key, [...files]])))}
`,
)
const font = 'node_modules/@fontsource-variable/nunito-sans'
copyFileSync(font + '/LICENSE', out + '/fonts/nunito-sans-OFL.txt')
writeFileSync(
  out + '/cases.ts',
  `import type { Model } from '../../site/model.ts'
import type { Query } from '../../src/national/request.ts'
import type { DetailHome } from '../../site/ui/details.ts'
type Example=Pick<Model,'comparison' | 'versions'> & { assumptions:DetailHome, profile:import('../../site/ui/usage.ts').SolarProfile }
type Routines=Record<Query['strategy'], Example>
type Summary=NonNullable<ReturnType<typeof import('../../site/ui/savings.ts').savingsSummary>>
export const lookup: {earlier:Summary,closed:Summary,area: {postcode: string, distributor: string}, versions: Model['versions'], zone: string, recent: string, old: string, other: string} = ${JSON.stringify(lookup, null, 2)}
export const features: { rows:Model['versions'][string][], assumptions: DetailHome } = ${JSON.stringify({ rows: features, assumptions: offers.assumptions })}
export const simpleHome: DetailHome = ${JSON.stringify(simple.assumptions)}
export const simpleVersions: Model['versions'] = ${JSON.stringify(simple.versions, null, 2)}
export const examples: {winter:Routines, solar:Routines, payment:Example, filters:Example, disputed:Example} = ${JSON.stringify(cases, null, 2)}
`,
)
