import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createRequest } from '../../test/fixtures/home.ts'
import { example, request } from './day.ts'
import { crossovers, exportCurve } from './crossover.ts'
import { kWh } from './day.ts'
import type { ZeroheroVersion } from './catalogue.ts'

const dollar = kWh * 10n ** 19n
const prices: ZeroheroVersion['retailer'] = {
  basis: 'timed',
  outsideAUDPerKWh: '0',
  base: { from: '16:00', until: '23:00', audPerKWh: '0.02' },
  inclusive: { from: '18:00', until: '21:00', firstKWh: 15, audPerKWh: '0.10' },
}
const flat = { key: 'direct', beforeExports: 0n, timed: null, daytime: '0' }
const tier = { key: 'tier', beforeExports: (15n * dollar) / 10n, timed: prices, daytime: '0' }
const month = (available: bigint, weight = 1n) => ({
  sample: { direct: 40n * kWh, available },
  weight,
})
const full = [month(20n * kWh)]

describe('Physically reachable export comparisons', () => {
  it('changes lead exactly at a tier only when the other side is cheaper beyond it', () => {
    const result = exportCurve([tier, flat], full, true)
    assert.equal(result.status, 'indicative')
    assert.deepEqual(result.crossingsKWh, ['15'])
    assert.deepEqual(
      result.points.map((p) => [p.offeredKWh, p.leaderKey, p.first.netAUD]),
      [
        ['0', 'direct', '1.5'],
        ['15', null, '0'],
        ['20', 'tier', '-0.1'],
      ],
    )
    assert.equal(result.points.at(-1)?.second.soldKWh, '0')
    const capped = { ...prices, base: { ...prices.base, audPerKWh: '0' } }
    const tie = exportCurve([{ ...tier, timed: capped }, flat], full, true)
    assert.equal(tie.status, 'indicative')
    assert.deepEqual(tie.crossingsKWh, [])
    assert.equal(tie.points.at(-1)?.first.soldKWh, '15')
    assert.equal(tie.points.at(-1)?.leaderKey, null)
  })
  it('finds both changes even when the same plan leads at both ends', () => {
    // A 60c head start against 5c/kWh disappears at 12. Beyond 15,
    // the 3c/kWh advantage returns the lead at 20.
    const steady = {
      ...flat,
      timed: {
        basis: 'timed',
        pricing: 'single-per-window',
        outsideAUDPerKWh: '0',
        evening: { from: '17:00', until: '21:00', audPerKWh: '0.05' },
      },
    } as const
    const result = exportCurve(
      [{ ...tier, beforeExports: (6n * dollar) / 10n }, steady],
      [month(24n * kWh)],
      true,
    )
    assert.equal(result.status, 'indicative')
    assert.deepEqual(result.crossingsKWh, ['12', '20'])
  })
  it('weights the same fraction of different months and never extrapolates beyond missing tail evidence', () => {
    const missing = { ...prices, base: { ...prices.base, audPerKWh: null } }
    const plan = { ...tier, timed: missing }
    const at = exportCurve([plan, flat], [month(15n * kWh)], true)
    assert.equal(at.status, 'indicative')
    assert.deepEqual(at.crossingsKWh, [])
    // A 75% share offers 15 and 7.5 on days weighted 1:2.
    const partial = exportCurve([plan, flat], [month(20n * kWh), month(10n * kWh, 2n)], true)
    assert.equal(partial.status, 'indicative')
    assert.equal(partial.points.at(-1)?.offeredKWh, '10')
    assert.deepEqual(partial.truncated, { key: 'tier', reason: 'tail-price' })
    // $1.50 over three days at 10c/kWh needs a daily mean of 5 kWh.
    assert.deepEqual(partial.crossingsKWh, ['5'])
  })
  it('distinguishes no surplus, identical costs and missing incentive evidence', () => {
    assert.deepEqual(exportCurve([tier, flat], [month(0n)], true), {
      status: 'held',
      reason: 'insufficient-surplus',
    })
    const identical = exportCurve([flat, { ...flat, key: 'other' }], full, true)
    assert.equal(identical.status, 'indicative')
    assert.ok(identical.points.every((p) => p.leaderKey === null))
    const missing = { ...tier, timed: { ...prices, inclusive: null } }
    assert.deepEqual(exportCurve([missing, flat], full, true), {
      status: 'held',
      reason: 'evening-incentive',
      key: 'tier',
    })
    const base = exportCurve([missing, flat], full, false)
    assert.equal(base.status, 'indicative')
    assert.deepEqual(
      base.points.map((p) => p.first.netAUD),
      ['1.5', '1.1'],
    )
  })
})

it('keeps the supported part of a curve when the selected strategy reaches an unknown tail', () => {
  const plan = { ...tier, timed: { ...prices, base: { ...prices.base, audPerKWh: null } } }
  const partial = exportCurve([plan, flat], full, true, 'maximise-earnings')
  assert.equal(partial.status, 'partial')
  assert.equal(partial.active, null)
  assert.equal(partial.points.at(-1)?.offeredKWh, '15')
  assert.deepEqual(partial.truncated, { key: 'tier', reason: 'tail-price' })
})

it('withholds a pair when supplied keys have no matching rows', () => {
  const a = '1'.repeat(64),
    b = '2'.repeat(64)
  const q = request.parse(createRequest({ exportPair: [a, b] }))
  const result = crossovers([], [a, b], { request: q, settings: example(q) })
  assert.deepEqual(result.optionKeys, [])
  assert.deepEqual(result.summer, { status: 'held', reason: 'pair-unavailable' })
})
