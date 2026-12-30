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

it('keeps an offline edit when an older retry finishes late', async () => {
  const delayed = Promise.withResolvers<string>()
  let pause = false
  const visits = createVisits(async (path) => (pause ? delayed.promise : files.get(path)!))
  await visits.load(home)
  pause = true
  const retry = visits.load(home)
  const edit = visits.compare({ ...home, home: { ...home.home, exportLimitKW: 0 } })
  delayed.resolve(files.get('/v1/latest.json')!)
  assert.equal(await retry, undefined)
  assert.equal(edit.result?.comparison.assumptions.exportLimitKW, 0)
})

it('recovers town supply only with the same confirmed condition', async () => {
  let available = true
  const visits = createVisits(async (path) => (available ? files.get(path)! : '{'))
  const query = ask('6725')
  await visits.load(query, town)
  available = false
  const wrong = await visits.load(query, { ...town, confirmArea: 'Another area' })
  assert.ok(wrong && 'route' in wrong && wrong.route.status === 'choose-network')
  const retained = await visits.load(query, town)
  assert.ok(retained && 'result' in retained && retained.offline)
  assert.equal(retained.result.distributor, 'Horizon Power')
})

it('applies a verified withdrawal even after recovering the earlier comparison', async () => {
  let origin = files
  const visits = createVisits(async (path) => origin.get(path) ?? '{')
  const query = ask('6000')
  const first = await visits.load(query)
  assert.ok(first && 'result' in first)
  const day = Object.values(first.result.comparison.versions).find(
    (row) => row.label === 'Day saver',
  )
  assert.ok(day)
  const current = day.facts.key
  origin = new Map()
  const retained = await visits.load({ ...query, current })
  assert.ok(retained && 'result' in retained && retained.offline)
  assert.ok(retained.result.comparison.versions[current])
  origin = await australianEdition(first.response.snapshot)
  const update = await visits.load({ ...query, current })
  assert.ok(update && 'result' in update && !update.offline)
  assert.deepEqual(update.result.comparison.reference, {
    key: current,
    status: 'held',
    reasons: ['withdrawn'],
  })
  assert.equal(visits.compare(query).result?.comparison.versions[current], undefined)
})
