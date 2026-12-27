import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { catalogue, root } from './catalogue.mjs'
import { page } from '../../src/ingest/source.ts'
import { population } from './population.ts'

export function discoveryCaptures(offers = catalogue().offers) {
  const listings = new Map(
    offers.map((p) => [p.endpoint + '-' + encodeURIComponent(p.planId) + '.json', p]),
  )
  const files = readdirSync(root)
    .filter((f) => f.includes('%40') && f.endsWith('.json'))
    .sort()
  assert.equal(files.length, 981, 'Requires the P1c discovery archive including pilots')
  return population(
    files.map((file) => {
      const p = listings.get(file)
      const listing = page.shape.data.shape.plans.element.parse(p)
      return { endpoint: p.endpoint, listing, raw: readFileSync(root + '/' + file) }
    }),
  )
}
