// Exercise all locally captured detail responses, including initial P1a pilots.
import { readdirSync, readFileSync } from 'node:fs'
import { detail } from '../src/ingest/source.ts'
import { interpret } from '../src/interpret/rules.ts'
import { assessEffort } from '../src/interpret/preferences.ts'
import { preferences } from '../src/preferences.ts'
import { root } from './discovery/catalogue.mjs'

const read = (path) => JSON.parse(readFileSync(path, 'utf8'))
const profile = preferences.parse(read('examples/home.json'))
const inspect = (path) => {
  const d = detail.parse(read(path).data)
  return { ...interpret(d), geography: d.geography?.distributors }
}
const files = readdirSync(root).filter((name) => name.includes('%40') && name.endsWith('.json'))
if (!files.length) throw Error('P1a raw details required')
const offers = files.map((name) => inspect(root + '/' + name))
const count = (key) =>
  Object.fromEntries(
    Object.entries(Object.groupBy(offers, (x) => x[key].basis)).map(([name, group]) => [
      name,
      group.length,
    ]),
  )
const examples = [
  ...['ALI1164926MRE1', 'AGL1175228MRE2', 'GLO1127666MRE2'].map((id) =>
    inspect('audit/raw/' + id + '.json'),
  ),
  ...offers.filter((p) => ['FP11199050MRE2@EME', 'FLO806147MR@VEC'].includes(p.planId)),
].map((p) => ({
  planId: p.planId,
  name: p.name,
  distributors: p.geography,
  vpp: p.vpp,
  imports: p.imports.basis,
  exports: p.exports.basis,
  freeImport: p.freeImport,
  timedExport: p.exports.bands.filter((b) => b.windows),
  unverifiedTerms: p.unverifiedTerms,
  issues: [...p.imports.issues, ...p.exports.issues],
  effort: assessEffort(p, profile),
}))
console.log(
  JSON.stringify(
    {
      details: offers.length,
      imports: count('imports'),
      exports: count('exports'),
      adjustedWithTimedExports: offers.filter(
        (p) => p.imports.basis === 'adjusted' && p.timedExport.length,
      ).length,
      examples,
    },
    null,
    2,
  ),
)
