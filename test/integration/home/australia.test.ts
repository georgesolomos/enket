import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createStaticCatalogue } from '../../../src/national/snapshot.ts'
import { australianEdition } from '../../fixtures/australia.ts'
import { contractDays, importComponent } from '../../fixtures/contract-days.ts'
import { journeys, type Visit } from '../../helpers/australian-journeys.ts'
import { resolved } from '../../helpers/australian-gaps.ts'

const first = await australianEdition()
function visitor(): Visit {
  let files = first
  const client = createStaticCatalogue(async (path) => {
    const body = files.get(path)
    assert.ok(body)
    return body
  })
  return async (q, choice, replace) => {
    if (replace) files = await australianEdition(JSON.parse(first.get('/v1/latest.json')!).snapshot)
    await client.refresh(q.home.postcode, choice)
    return client.compare(q, choice)
  }
}
describe('Australian acceptance through the static catalogue', () => {
  for (const journey of journeys) it(journey.name, () => journey.run(visitor()))
})
describe('P11f household decisions', () => {
  for (const probe of resolved) it(probe.name, () => probe.run(visitor()))
})
describe('Tasmanian elapsed hours and contract weekdays', () => {
  for (const d of contractDays)
    it(d.clock + ' ' + d.start, () => assert.equal(importComponent(d), d.expected))
})
