import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ZodError } from 'zod'
import { createStaticCatalogue } from '../../../src/home/snapshot.ts'
import { australianEdition } from '../../fixtures/australia.ts'
import { contractDays, importComponent } from '../../fixtures/contract-days.ts'
import { journeys, type Visit } from '../../helpers/australian-journeys.ts'
import { gaps } from '../../helpers/australian-gaps.ts'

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
    try {
      return client.compare(q, choice)
    } catch (error) {
      if (!(error instanceof ZodError)) throw error
      assert.equal(error.issues.length, 1)
      const issue = error.issues[0]!
      assert.equal(issue.code, 'unrecognized_keys')
      assert.deepEqual(issue.path, ['home'])
      assert.equal(issue.keys.length, 1)
      assert.ok(Object.hasOwn(q.home, issue.keys[0]!))
      return { failed: true }
    }
  }
}
describe('Australian acceptance through the static catalogue', () => {
  for (const journey of journeys) it(journey.name, () => journey.run(visitor()))
})
describe('Open Australian discrepancies · strict replay compares to household targets', () => {
  for (const probe of gaps) it(probe.name, () => probe.run(visitor()))
})
describe('Tasmanian elapsed hours and contract weekdays', () => {
  for (const d of contractDays)
    it(d.clock + ' ' + d.start, () => assert.equal(importComponent(d), d.expected))
})
