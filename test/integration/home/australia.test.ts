import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createStaticCatalogue } from '../../../src/home/snapshot.ts'
import { australianEdition } from '../../fixtures/australia.ts'
import { journeys, type Visit } from '../../helpers/australian-journeys.ts'

const files = await australianEdition()
function visitor(): Visit {
  const client = createStaticCatalogue(async (path) => {
    const body = files.get(path)
    assert.ok(body)
    return body
  })
  return async (q, choice) => {
    await client.refresh(q.home.postcode, choice)
    return client.compare(q, choice)
  }
}
describe('Australian acceptance through the static catalogue', () => {
  for (const journey of journeys) it(journey.name, () => journey.run(visitor()))
})
