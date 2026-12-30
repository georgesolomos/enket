import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createVisits } from '../../showcase/visits.ts'
import { australianEdition, town } from '../fixtures/australia.ts'
import { ask } from '../helpers/australian-journeys.ts'

const files = await australianEdition()
const home = ask('5000')

describe('Recovering the submitted supply', () => {
  it('needs a verified file before the first comparison, then accepts an offline edit', async () => {
    let available = false
    const visits = createVisits(async (path) => {
      if (!available) throw Error('Interrupted')
      return files.get(path)!
    })
    assert.deepEqual(await visits.load(home), { problem: 'download' })
    available = true
    const loaded = await visits.load(home)
    assert.ok(loaded && 'result' in loaded && !loaded.offline)
    available = false
    const saved = await visits.load(ask('5000', { solar: false, battery: true }))
    assert.ok(saved && 'result' in saved && saved.offline)
    assert.equal(saved.result.comparison.assumptions.solar, false)
    assert.equal(saved.response.freshness.ageMs, 28 * 3600000)
    assert.equal(saved.response.snapshot, loaded.response.snapshot)
  })

  it('keeps a missing network file distinct from a town prompt or a coverage gap', async () => {
    let available = true
    const visits = createVisits(async (path) => (available ? files.get(path)! : '{'))
    await visits.load(home)
    available = false
    assert.deepEqual(await visits.load(ask('2113'), 'Ausgrid'), { problem: 'download' })
    assert.deepEqual(await visits.load(ask('6725'), town), { problem: 'download' })
    const prompt = await visits.load(ask('6725'))
    assert.ok(prompt && 'route' in prompt && prompt.route.status === 'choose-network')
    assert.equal(prompt.route.confirmArea, 'Town supply only')
    assert.deepEqual(await visits.load(ask('0872')), { route: { status: 'unsupported' } })
  })

  it('holds results for an early clock and rejects bad input without a read', async () => {
    let reads = 0
    const visits = createVisits(async (path) => {
      reads++
      return files.get(path)!
    })
    assert.deepEqual(await visits.load({ ...home, at: 'invalid' }), { problem: 'input' })
    assert.equal(reads, 0)
    assert.deepEqual(await visits.load({ ...home, at: '2026-12-27T23:59:59Z' }), {
      problem: 'clock',
    })
  })

  it('discards a delayed refresh when the household leaves or resubmits', async () => {
    const delayed = Promise.withResolvers<string>()
    let pause = true
    const visits = createVisits(async (path) => (pause ? delayed.promise : files.get(path)!))
    const first = visits.load(home)
    const second = visits.load(ask('2113'))
    visits.cancel()
    pause = false
    const current = await visits.load(ask('6725'))
    delayed.resolve(files.get('/v1/latest.json')!)
    assert.equal(await first, undefined)
    assert.equal(await second, undefined)
    assert.ok(current && 'route' in current && current.route.status === 'choose-network')
    assert.deepEqual(current.route.networks, ['Horizon Power'])
  })
})
