import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { createStaticCatalogue } from '../src/national/snapshot.ts'
import type { Query } from '../src/national/request.ts'
import { at } from '../test/fixtures/national.ts'
import { australianEdition } from '../test/fixtures/australia.ts'
import { winter } from '../test/site/catalogue.ts'

// Run the worker's comparison once per synthetic input. No catalogue, network
// or second calculator is needed in the component preview.
async function batteryHome(files: Map<string, string>, postcode: string, network?: string) {
  const catalogue = createStaticCatalogue(async (path) => files.get(path)!)
  await catalogue.refresh(postcode, network)
  return (strategy: Query['strategy']) => {
    const { result } = catalogue.compare(
      { at, home: { postcode, solar: false, battery: true }, strategy },
      network,
    )
    if (!result) throw Error('Missing synthetic comparison')
    const { comparison, versions } = result.comparison
    return { comparison, versions }
  }
}

const priced = await batteryHome(await winter(), '5000')
const disputed = await batteryHome(
  await australianEdition(),
  '3062',
  'AusNet Services (electricity)',
)
const cases = {
  balanced: priced('balanced'),
  'set-and-forget': priced('set-and-forget'),
  'maximise-earnings': priced('maximise-earnings'),
  disputed: disputed('balanced'),
}

const out = 'showcase/generated'
mkdirSync(out + '/fonts', { recursive: true })
const font = 'node_modules/@fontsource-variable/nunito-sans'
copyFileSync(font + '/LICENSE', out + '/fonts/nunito-sans-OFL.txt')
writeFileSync(
  out + '/cases.ts',
  `import type { Model } from '../../site/html.ts'
import type { Query } from '../../src/national/request.ts'
export const examples: Record<Query['strategy'] | 'disputed', Pick<Model,'comparison' | 'versions'>> = ${JSON.stringify(cases, null, 2)}
`,
)
