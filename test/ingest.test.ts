import test, { type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { refresh, verify, load, type Snapshot } from '../src/ingest/snapshot.ts'
import { httpReader, type RequestSpec } from '../src/ingest/source.ts'
import { approve, check, task, queue } from '../src/ingest/review.ts'
import { assessOffer, inspectOffer } from '../src/interpret/inspect.ts'
import home from '../examples/home.json' with { type: 'json' }
import { exclusive } from '../src/ingest/store.ts'

function retailer(snapshot: { data: Snapshot }, endpoint = 'grid') {
  const entry = snapshot.data.retailers[endpoint]
  assert.ok(entry, 'Missing retailer ' + endpoint)
  return entry
}

function firstJob(...args: Parameters<typeof queue>) {
  const [job] = queue(...args).jobs
  assert.ok(job, 'Expected a review job')
  return job
}

function setup(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), 'enket-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  let time = Date.now()
  const row = {
    brand: 'grid',
    displayName: 'Solar',
    customerType: 'RESIDENTIAL',
    fuelType: 'ELECTRICITY',
    planId: 'one@EME',
    lastUpdated: new Date(time).toISOString(),
  }
  const rate = { unitPrice: '0.32' }
  const window = { startTime: '12:00' }
  const contract = {
    terms: 'Participation is optional.',
    tariffPeriod: [
      {
        rateBlockUType: 'timeOfUseRates',
        timeOfUseRates: [
          {
            rates: [rate],
            timeOfUse: [window],
          },
        ],
      },
    ],
  }
  const state = {
    rows: [row],
    contract,
    details: 0,
    fail: false,
    duplicate: false,
    wrongId: false,
    empty: false,
  }
  const reader = async ({ url, version }: RequestSpec) => {
    const u = new URL(url)
    if (version === 1) {
      const page = Number(u.searchParams.get('page'))
      if (page === 2 && state.fail) throw Error('interrupted')
      const pick = state.duplicate ? 0 : page - 1
      return Buffer.from(
        JSON.stringify({
          data: { plans: state.empty ? [] : state.rows.slice(pick, pick + 1) },
          meta: { totalPages: state.rows.length, totalRecords: state.rows.length },
        }),
      )
    }
    state.details++
    const id = decodeURIComponent(u.pathname.slice(u.pathname.lastIndexOf('/') + 1))
    const p = state.rows.find((p) => p.planId === id)
    assert.ok(p, 'Unexpected detail request ' + id)
    return Buffer.from(
      JSON.stringify({
        data: { ...p, planId: state.wrongId ? 'wrong' : p.planId, electricityContract: contract },
      }),
    )
  }
  const tick = (days = 1) => {
    time += days * 86400000
  }
  const run = (force = false) =>
    refresh({ root, endpoints: ['grid'], reader, delayMs: 0, now: () => new Date(time), force })
  return { root, state, row, run, tick, rate, window }
}
const proposalFor = (reviewId: string) => ({
  format: 'enket.proposal',
  version: 1,
  reviewId,
  findings: [
    {
      feature: 'eligibility',
      status: 'optional',
      interpretation: 'Participation is optional.',
      evidence: [{ pointer: '/electricityContract/terms', quote: 'Participation is optional.' }],
    },
  ],
  questions: [],
})
const expiry = () => new Date(Date.now() + 86400000).toISOString()

test('offline assessment keeps the cached revision and review separate from profile data', async (t) => {
  const { root, run, row } = setup(t)
  const { id } = await run()
  const result = assessOffer(root, 'grid', row.planId, home, row.lastUpdated)
  assert.equal(result.source.snapshot, id)
  assert.equal(result.source.endpoint, 'grid')
  assert.equal(result.plan.status, 'needs-confirmation')
  assert.ok(result.plan.reasons.some((r) => r.path === '/geography/distributors'))
  assert.ok(result.blockers.some((b) => b.affects === 'imports'))
  assert.deepEqual(result.review, inspectOffer(root, 'grid', row.planId).review)
  assert.equal(load(root)?.id, id)
})

test('paged list, deferred wholesale, weekly refetch and immutable replay', async (t) => {
  const { root, state, row, run, tick } = setup(t)
  state.rows.push({ ...row, planId: 'two', displayName: 'Wholesale prices' })
  const first = await run()
  assert.deepEqual(retailer(first).deferred, ['two'])
  tick()
  await run()
  assert.equal(state.details, 1)
  tick(6)
  await run()
  assert.equal(state.details, 2)
  state.rows = []
  const last = await run()
  assert.deepEqual(retailer(last).withdrawn, ['one@EME', 'two'])
  assert.equal((await verify(root, first.id)).verified, 1)
  assert.equal((await verify(root)).verified, 0)
})

test('failed refreshes retain previous retailer and never infer withdrawals', async (t) => {
  const { state, row, run, root } = setup(t)
  const initial = retailer(await run())
  state.rows = [
    { ...row, planId: 'new' },
    { ...row, planId: 'more' },
  ]
  for (const flag of ['fail', 'duplicate', 'wrongId', 'empty'] as const) {
    state[flag] = true
    const r = retailer(await run())
    assert.ok(r.error)
    assert.deepEqual(r.plans, initial.plans)
    assert.deepEqual(r.withdrawn, [])
    const job = firstJob(root)
    assert.equal(job.state, 'stale')
    assert.throws(() => task(root, job.reviewId))
    state[flag] = false
  }
  const recovered = retailer(await run())
  assert.equal(recovered.error, null)
  assert.deepEqual(recovered.withdrawn, ['one@EME'])
  assert.equal((await verify(root)).verified, 2)
})

test('proposals require current quoted evidence, human approval and expiry', async (t) => {
  const { root, run, state } = setup(t)
  await run()
  const id = firstJob(root).reviewId
  const p = proposalFor(id)
  assert.deepEqual(check(root, p), p)
  assert.equal(firstJob(root).state, 'pending')
  assert.throws(() => check(root, { ...p, approved: true }))
  assert.throws(() => check(root, { ...p, reviewId: 'a'.repeat(64) }))
  const bad = structuredClone(p)
  const evidence = bad.findings[0]?.evidence[0]
  assert.ok(evidence)
  evidence.quote = 'Mandatory'
  assert.throws(() => check(root, bad), /Unmatched/)
  await assert.rejects(approve(root, { ...p, questions: ['Confirm?'] }, expiry()))
  await assert.rejects(approve(root, p, '2000-01-01T00:00:00.000Z'))
  await approve(root, p, expiry())
  assert.equal(firstJob(root).state, 'approved')
  assert.deepEqual(inspectOffer(root, 'grid', 'one@EME').review.notes, p.findings)
  assert.equal(firstJob(root, new Date(Date.now() + 172800000)).state, 'expired')
  state.contract.terms = 'New conditions'
  await run(true)
  assert.deepEqual(firstJob(root).plans[0]?.changes, ['wording'])
  assert.throws(() => check(root, p))
})

test('positive prices reuse a reviewed scope, changed IDs retain evidence and schedule changes reopen it', async (t) => {
  const { root, state, row, run, tick, rate, window } = setup(t)
  await run()
  const id = firstJob(root).reviewId
  await approve(root, proposalFor(id), expiry())
  rate.unitPrice = '0.45'
  tick()
  row.lastUpdated = new Date(Date.parse(row.lastUpdated) + 1000).toISOString()
  await run()
  assert.equal(state.details, 2)
  let job = firstJob(root)
  assert.equal(job.state, 'approved')
  assert.deepEqual(job.plans[0]?.changes, ['prices'])
  row.planId = 'new@EME'
  const r = await run()
  assert.deepEqual(retailer(r).withdrawn, ['one@EME'])
  assert.equal(firstJob(root).state, 'approved')
  window.startTime = '13:00'
  await run(true)
  job = firstJob(root)
  assert.equal(job.state, 'pending')
  assert.ok(job.plans[0]?.changes.includes('schedule'))
  rate.unitPrice = '0.00'
  await run(true)
  assert.notEqual(firstJob(root).reviewId, job.reviewId)
})

test('concurrent publishers are excluded and replay detects damaged objects', async (t) => {
  const { root, run } = setup(t)
  await exclusive(root, async () => {
    await assert.rejects(run(), /EEXIST/)
  })
  assert.equal(load(root), null)
  const ref = retailer(await run()).plans[0]?.detail
  assert.ok(ref)
  writeFileSync(join(root, 'objects', ref.sha256), 'corrupt')
  await assert.rejects(verify(root), /Corrupt/)
})

test('AER Retry-After is respected and HTTP failures have a finite budget', async () => {
  let tries = 0
  const delays: number[] = []
  const reader = httpReader(
    async () => {
      tries++
      return new Response(null, { status: 429, headers: { 'Retry-After': '4' } })
    },
    async (ms) => delays.push(ms),
  )
  await assert.rejects(reader({ url: 'example', version: 1 }), /429/)
  assert.equal(tries, 3)
  assert.deepEqual(delays, [4000, 4000])
})

test('partial refresh isolates retailers and leaves successful neighbours available', async (t) => {
  const { root, run } = setup(t)
  const first = await run()
  const other = await refresh({
    root,
    endpoints: ['second'],
    delayMs: 0,
    reader: async () => {
      throw Error('offline')
    },
  })
  assert.equal(other.data.parent, first.id)
  assert.deepEqual(retailer(other), retailer(first))
  const second = retailer(other, 'second')
  assert.equal(second.lastSuccess, null)
  assert.ok(second.error)
  assert.match(second.error, /offline/)
  assert.equal((await verify(root)).verified, 1)
})

test('identical wording is a review aid across different schedules, not shared approval', async (t) => {
  const { root, run, window } = setup(t)
  await run()
  const old = firstJob(root)
  await approve(root, proposalFor(old.reviewId), expiry())
  window.startTime = '11:00'
  await run(true)
  const fresh = firstJob(root)
  assert.equal(fresh.wordingGroup, old.wordingGroup)
  assert.equal(fresh.state, 'pending')
})
