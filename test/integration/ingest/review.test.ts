import assert from 'node:assert/strict'
import { describe, it, type TestContext } from 'node:test'
import { refresh } from '../../../src/ingest/snapshot.ts'
import { approve, check, queue } from '../../../src/ingest/review.ts'
import { inspectOffer } from '../../../src/interpret/inspect.ts'
import { capturedAt, createRetailer } from '../../fixtures/retailer.ts'
import { createTempDirectory } from '../../helpers/temp-directory.ts'

function onlyJob(root: string) {
  const { jobs } = queue(root)
  assert.equal(jobs.length, 1)
  return jobs[0]!
}

async function captureForReview(t: TestContext) {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse(capturedAt) })
  const retailer = createRetailer()
  const root = createTempDirectory(t)
  const options = { root, endpoints: ['grid'], reader: retailer.reader, delayMs: 0 }
  await refresh(options)
  const { reviewId } = onlyJob(root)
  const proposal = {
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
  }
  return { root, retailer, options, proposal }
}

const expiresAt = '2026-12-08T00:00:00Z'

describe('review approval', () => {
  it('validates the exact quote and scope without granting approval', async (t) => {
    const { root, proposal } = await captureForReview(t)

    assert.deepEqual(check(root, proposal), proposal)
    assert.throws(() => check(root, { ...proposal, approved: true }))
    assert.throws(() => check(root, { ...proposal, reviewId: 'a'.repeat(64) }), /absent/)
    proposal.findings[0]!.evidence[0]!.quote = 'Mandatory'
    assert.throws(() => check(root, proposal), /Unmatched quote/)
    assert.equal(onlyJob(root).state, 'pending')
  })

  it('rejects unanswered questions and an expiry equal to the approval instant', async (t) => {
    const { root, proposal } = await captureForReview(t)

    await assert.rejects(
      approve(root, { ...proposal, questions: ['Confirm?'] }, expiresAt),
      /unanswered/,
    )
    await assert.rejects(approve(root, proposal, capturedAt), /expire in the future/)

    assert.equal(onlyJob(root).state, 'pending')
  })

  it('removes the notes from the cached offer at the exact expiry instant', async (t) => {
    const { root, proposal, options } = await captureForReview(t)
    await approve(root, proposal, expiresAt)
    // Separate expiry from the original detail's seven-day freshness boundary.
    t.mock.timers.setTime(Date.parse('2026-12-02T00:00:00Z'))
    await refresh({ ...options, force: true })
    const read = () => inspectOffer(root, 'grid', 'one@EME').review

    t.mock.timers.setTime(Date.parse('2026-12-07T23:59:59.999Z'))
    assert.equal(onlyJob(root).state, 'approved')
    assert.deepEqual(read().notes, proposal.findings)

    t.mock.timers.setTime(Date.parse(expiresAt))
    assert.equal(onlyJob(root).state, 'expired')
    assert.deepEqual(read(), { reviewId: proposal.reviewId, state: 'expired' })
  })
})

describe('review after refresh', () => {
  it('requires a new proposal after a change in wording', async (t) => {
    const { root, proposal, options, retailer } = await captureForReview(t)
    await approve(root, proposal, expiresAt)
    retailer.contract.terms = 'New conditions'

    await refresh({ ...options, force: true })

    const job = onlyJob(root)
    assert.equal(job.state, 'pending')
    assert.deepEqual(job.plans[0]?.changes, ['wording'])
    assert.throws(() => check(root, proposal), /absent/)
  })

  it('retains a current approval across a positive price change and a replacement ID', async (t) => {
    const { root, proposal, options, retailer } = await captureForReview(t)
    await approve(root, proposal, expiresAt)
    t.mock.timers.setTime(Date.parse('2026-12-02T00:00:00Z'))
    retailer.rate.unitPrice = '0.45'
    retailer.listing.lastUpdated = '2026-12-02T00:00:00Z'

    await refresh(options)

    const job = onlyJob(root)
    assert.equal(job.state, 'approved')
    assert.deepEqual(job.plans[0]?.changes, ['prices'])

    retailer.listing.planId = 'new@EME'
    const next = await refresh(options)
    assert.deepEqual(next.data.retailers['grid']!.withdrawn, ['one@EME'])
    assert.equal(onlyJob(root).state, 'approved')
  })

  it('keeps approval after a timestamp change but reopens review for new postcode coverage', async (t) => {
    const { root, proposal, options, retailer } = await captureForReview(t)
    await approve(root, proposal, expiresAt)
    retailer.listing.lastUpdated = '2026-12-01T00:00:00Z'

    await refresh(options)

    const unchanged = onlyJob(root)
    assert.deepEqual(unchanged.plans[0]?.changes, ['metadata'])
    assert.equal(unchanged.state, 'approved')

    Object.assign(retailer.listing, { geography: { includedPostcodes: ['5000'] } })
    await refresh(options)

    const changed = onlyJob(root)
    assert.deepEqual(changed.plans[0]?.changes, ['context'])
    assert.equal(changed.state, 'pending')
    assert.notEqual(changed.reviewId, proposal.reviewId)
  })

  it('keeps identical wording grouped without extending approval to different hours', async (t) => {
    const { root, proposal, options, retailer } = await captureForReview(t)
    const old = onlyJob(root)
    await approve(root, proposal, expiresAt)
    retailer.window.startTime = '11:00'

    await refresh({ ...options, force: true })

    const fresh = onlyJob(root)
    assert.equal(fresh.wordingGroup, old.wordingGroup)
    assert.equal(fresh.state, 'pending')
    assert.ok(fresh.plans[0]?.changes.includes('schedule'))
  })

  it('requires fresh review when a positive price becomes free', async (t) => {
    const { root, proposal, options, retailer } = await captureForReview(t)
    await approve(root, proposal, expiresAt)
    retailer.rate.unitPrice = '0.00'

    await refresh({ ...options, force: true })

    const fresh = onlyJob(root)
    assert.notEqual(fresh.reviewId, proposal.reviewId)
    assert.equal(fresh.state, 'pending')
  })
})

it('retains matching notes without a deadline through a neighbour refresh until withdrawal', async (t) => {
  const { root, proposal, options, retailer } = await captureForReview(t)
  await approve(root, proposal)
  t.mock.timers.setTime(Date.parse('2026-12-06T00:00:00Z'))
  await refresh(options)
  t.mock.timers.setTime(Date.parse('2026-12-08T00:00:00Z'))
  await refresh({ ...options, endpoints: ['second'] })
  const report = queue(root)
  assert.deepEqual(queue(root), report)
  const grid = report.retailers.find((r) => r.endpoint === 'grid')!
  assert.equal(grid.failed, false)
  assert.equal(grid.ageMs, 172800000)
  assert.equal(grid.staleDetails, 0)
  assert.equal(report.jobs.find((j) => j.endpoint === 'grid')?.state, 'approved')
  assert.equal(report.jobs.find((j) => j.endpoint === 'second')?.state, 'pending')
  const cached = inspectOffer(root, 'grid', retailer.listing.planId)
  assert.equal(cached.source.fetchedAt, '2026-12-01T00:00:00.000Z')
  assert.equal(cached.review.state, 'approved')
  assert.deepEqual(cached.review.notes, proposal.findings)
  t.mock.timers.setTime(Date.parse('2027-03-01T00:00:00Z'))
  assert.equal(inspectOffer(root, 'grid', retailer.listing.planId).review.state, 'approved')
  assert.equal((await approve(root, proposal)).expiresAt, null)
  await refresh(options)
  assert.equal(inspectOffer(root, 'grid', retailer.listing.planId).review.state, 'approved')
  retailer.rows.length = 0
  await refresh(options)
  assert.deepEqual(queue(root).retailers.find((r) => r.endpoint === 'grid')?.withdrawn, ['one@EME'])
  assert.throws(() => check(root, proposal), /absent/)
  assert.ok(queue(root).retailers.every((r) => !r.stale && !r.failed))
})

it('flags changed listing evidence even when the detail bytes did not change', async (t) => {
  const { options, root, retailer } = await captureForReview(t)
  await refresh({
    ...options,
    reader: async (spec) => {
      const raw = await retailer.reader(spec)
      if (spec.version === 3) return raw
      const page = JSON.parse(raw.toString())
      page.data.plans[0].geography = { includedPostcodes: ['5000'] }
      return Buffer.from(JSON.stringify(page))
    },
  })
  assert.deepEqual(onlyJob(root).plans[0]?.changes, ['listing'])
})
