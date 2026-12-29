import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import home from '../../../examples/home.json' with { type: 'json' }
import { example } from '../../../examples/opportunities.ts'
import { refresh, load } from '../../../src/ingest/snapshot.ts'
import { approve } from '../../../src/ingest/review.ts'
import { assessOffer, cachedCandidate } from '../../../src/interpret/inspect.ts'
import { compareScenario } from '../../../src/comparison/compare.ts'
import { createLegacyStudy } from '../../fixtures/legacy-study.ts'
import { capturedAt, createRetailer } from '../../fixtures/retailer.ts'
import { createTempDirectory } from '../../helpers/temp-directory.ts'

describe('cached evidence', () => {
  it('offline assessment keeps the cached revision and review separate from profile data', async (t) => {
    const root = createTempDirectory(t)
    t.mock.timers.enable({ apis: ['Date'], now: Date.parse(capturedAt) })
    const { reader, listing: row } = createRetailer()
    const { id } = await refresh({
      root,
      reader,
      endpoints: ['grid'],
      delayMs: 0,
      now: () => new Date(capturedAt),
    })

    const result = assessOffer(root, 'grid', row.planId, home, capturedAt)

    assert.equal(result.source.snapshot, id)
    assert.equal(result.source.endpoint, 'grid')
    assert.equal(result.plan.status, 'needs-confirmation')
    assert.ok(result.plan.reasons.some((r) => r.path === '/geography/distributors'))
    assert.ok(result.blockers.some((b) => b.affects === 'imports'))
    assert.equal(result.review.state, 'pending')
    assert.equal(load(root)?.id, id)
  })

  it('approved cached evidence identifies its snapshot and review without granting permission', async (t) => {
    t.mock.timers.enable({ apis: ['Date'], now: Date.parse(capturedAt) })
    const root = createTempDirectory(t)
    const { input } = createLegacyStudy()
    const d = {
      ...example,
      electricityContract: { ...example.electricityContract, terms: 'PRIVATE clause' },
    }
    const snapshot = await refresh({
      root,
      endpoints: [d.brand],
      delayMs: 0,
      reader: async ({ version }) =>
        Buffer.from(
          JSON.stringify(
            version === 1
              ? { data: { plans: [d] }, meta: { totalRecords: 1, totalPages: 1 } }
              : { data: d },
          ),
        ),
    })
    const read = () => cachedCandidate(root, d.brand, d.planId)
    const { reviewId, reviewState } = read().capture
    assert.equal(reviewState, 'pending')
    await approve(
      root,
      {
        format: 'enket.proposal',
        version: 1,
        reviewId,
        questions: [],
        findings: [
          {
            feature: 'grid-charge',
            status: 'stated',
            interpretation: 'PRIVATE note',
            evidence: [{ pointer: '/electricityContract/terms', quote: 'PRIVATE clause' }],
          },
        ],
      },
      '2026-12-08T00:00:00Z',
    )

    const row = compareScenario(input, [read()]).rows[0]!

    assert.equal(row.source?.snapshot, snapshot.id)
    assert.equal(row.source?.sha256, snapshot.data.retailers[d.brand]!.plans[0]!.detail.sha256)
    assert.equal(row.source?.reviewState, 'approved')
    assert.equal(row.source.reviewId, reviewId)
    assert.equal(row.evidence.freeImport.length, 1)
    assert.equal(row.result.status, 'needs-confirmation')
    assert.equal(row.assumptions, null)
    assert.doesNotMatch(JSON.stringify(row), /PRIVATE/)
  })
})
