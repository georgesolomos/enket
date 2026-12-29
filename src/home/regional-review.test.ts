import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ausgrid, ausnet, energex } from '../ingest/regional-reviews.ts'
import { regionalReview } from './regional-review.ts'

describe('supported regional evidence', () => {
  const [sydney] = ausgrid
  const [standing, disputed] = ausnet
  const window = sydney.window
  for (const [label, review, change] of [
    ['missing import unit', sydney, { window: { ...window, unit: null } }],
    ['billing period allowance', sydney, { window: { ...window, period: 'P1M' } }],
    ['negative allowance', sydney, { window: { ...window, volume: -1 } }],
    ['positive standing price', sydney, { window: { ...window, unitPrice: '0.01' } }],
    ['exclusive 13:59', sydney, { window: { ...window, end: 'exclusive' } }],
    ['unsupported zero credit', standing, { exportAUDPerKWh: '0.00' }],
    ['altered credit', energex, { listedExportUnitPrice: '0.12' }],
    [
      'reversed credit dates',
      energex,
      { exportDates: { from: '2026-07-01', through: '2026-06-30' } },
    ],
    ['expired at start', sydney, { effectiveTo: sydney.effectiveFrom }],
    ['review before update', sydney, { reviewedOn: '2026-09-07' }],
    ['foreign clock', energex, { zone: 'Australia/Sydney' }],
    ['omitted clock warning', sydney, { checks: energex.checks }],
    ['missing access checks', standing, { checks: [] }],
    ['market as standing', disputed, { offerType: 'STANDING' }],
    ['wrong source class', standing, { planId: disputed.planId }],
    [
      'disputed price replaced by zero',
      disputed,
      { window: { ...disputed.window, unitPrice: '0.00' } },
    ],
    [
      'incentive for a controlled load',
      disputed,
      { incentive: { ...disputed.incentive, controlledLoad: true } },
    ],
    [
      'nonseasonal start on seasonal window',
      standing,
      { window: { ...standing.window, from: '10:00' } },
    ],
    ['season without a start', standing, { seasons: energex.seasons }],
    ['unreviewed clock', standing, { listedClock: 'LOCAL' }],
    ['unrecognised claim', sydney, { eligible: true }],
    ['private evidence', sydney, { citations: ['private'] }],
  ] as const)
    it('rejects ' + label, () => {
      assert.equal(regionalReview.safeParse({ ...review, ...change }).success, false)
    })
})

it('requires exactly one season on every day, including leap day and the year boundary', () => {
  const valid = [
    { from: '11-01', through: '02-29' },
    { from: '03-01', through: '10-31' },
  ]
  const supports = (seasons: unknown) => regionalReview.safeParse({ ...energex, seasons }).success
  assert.ok(supports(valid))
  for (const through of ['02-28', '03-01', '02-30'])
    assert.equal(supports([{ from: '11-01', through }, valid[1]]), false)
  assert.equal(supports([...energex.seasons, ...energex.seasons]), false)
})
