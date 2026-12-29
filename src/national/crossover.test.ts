import { it } from 'node:test'
import assert from 'node:assert/strict'
import { recurring, settings, at } from '../../test/fixtures/national.ts'
import { recurringCosts } from './recurring.ts'
import { exportCurve } from './crossover.ts'
it('requires 1.1 kWh of stored sales at 10 cents to offset 11 cents daily and loses that crossing at 0.3 kW', () => {
  const base = { ...recurring(), directAUDPerKWh: '0' }
  const premium = { ...recurring(undefined, 'SELL'), directAUDPerKWh: '0', supplyAUD: '1.10' }
  premium.sale = { from: '18:00', until: '21:00', firstKWh: 2, first: '0.10', tail: '0.05' }
  const wide = summer(base, premium, 1),
    narrow = summer(base, premium, 0.3)
  assert.equal(wide.status, 'indicative')
  assert.equal(narrow.status, 'indicative')
  assert.deepEqual(wide.crossingsKWh, ['1.1'])
  assert.deepEqual(narrow.crossingsKWh, [])
  assert.equal(narrow.leaderAtZero, base.key)
  assert.deepEqual(summer(base, premium, 0), { status: 'held', reason: 'insufficient-surplus' })
})

function tiered(id: string, supplyAUD: string, firstKWh: number, first: string, tail: string) {
  const r = recurring(undefined, id)
  r.purchaseGST = 'included'
  r.directAUDPerKWh = '0'
  r.supplyAUD = supplyAUD
  r.sale = { from: '18:00', until: '21:00', firstKWh, first, tail }
  return r
}

function summer(a: ReturnType<typeof recurring>, b: typeof a, exportLimitKW = 10) {
  const s = settings({ solarYieldKWhPerKW: 6, exportLimitKW })
  const date = '2026-12-29'
  const plan = (facts: typeof a) => ({
    facts,
    costs: recurringCosts(facts, s, date, Date.parse(at)),
  })
  return exportCurve([plan(a), plan(b)], 'summer', s, date)
}

it('keeps both ends of a tied tier when the cheaper plan changes', () => {
  // A saves 10 cents in supply. B recovers it at 1 kWh, matches the
  // next 10 cents and earns another 5 cents per kWh beyond 2.
  const a = tiered('A', '1', 2, '0.10', '0.05')
  const b = tiered('B', '1.10', 1, '0.20', '0.10')
  for (const curve of [summer(a, b), summer(b, a)]) {
    assert.equal(curve.status, 'indicative')
    assert.equal(curve.maximumKWh, '15.36')
    assert.deepEqual(curve.ties, [
      { fromKWh: '1', throughKWh: '2', leaderBefore: a.key, leaderAfter: b.key, reversal: true },
    ])
    assert.deepEqual(curve.crossingsKWh, [])
  }
})

it('distinguishes a touch from a reversal at the same bend', () => {
  const a = tiered('A', '1', 2, '0.10', '0.09')
  for (const [tail, reversal] of [
    ['0.08', false],
    ['0.12', true],
  ] as const) {
    const b = tiered('B', '1.10', 1, '0.20', tail)
    const curve = summer(a, b)
    assert.equal(curve.status, 'indicative')
    assert.deepEqual(curve.ties, [
      {
        fromKWh: '1',
        throughKWh: '1',
        leaderBefore: a.key,
        leaderAfter: reversal ? b.key : a.key,
        reversal,
      },
    ])
    assert.deepEqual(curve.crossingsKWh, reversal ? ['1'] : [])
  }
})

it('records ties at either endpoint and across the entire range without inventing a reversal', () => {
  const a = tiered('A', '1', 2, '0.10', '0.05')
  const start = tiered('B', '1', 1, '0.20', '0.10')
  const end = tiered('B', '1.35', 3, '0.20', '0.10')
  const finalTier = tiered('B', '1.10', 1, '0.20', '0.10')
  const flat = tiered('A', '1', 3, '0.10', '0.10')
  const equal = tiered('B', '1', 2, '0.10', '0.05')
  const terminal = summer(flat, finalTier, 1)
  assert.equal(terminal.status, 'indicative')
  assert.deepEqual(terminal.ties, [
    { fromKWh: '1', throughKWh: '3', leaderBefore: flat.key, leaderAfter: null, reversal: false },
  ])
  // A 1 kW connection permits 3 kWh. B needs 35 cents more
  // supply to tie exactly at 3 (60 cents versus 25).
  for (const [b, fromKWh, throughKWh, leaderBefore, leaderAfter] of [
    [start, '0', '0', null, start.key],
    [end, '3', '3', a.key, null],
    [equal, '0', '3', null, null],
  ] as const) {
    const curve = summer(a, b, 1)
    assert.equal(curve.status, 'indicative')
    assert.deepEqual(curve.ties, [
      { fromKWh, throughKWh, leaderBefore, leaderAfter, reversal: false },
    ])
    assert.deepEqual(curve.crossingsKWh, [])
  }
})

it('interpolates every isolated change across three successive price differences', () => {
  // A minus B starts at -5 cents. Slopes of +10, -8, +1 cents/kWh
  // leave gaps of +5 at 1 and -3 at 2 kWh.
  const a = tiered('A', '1', 2, '0.10', '0.01')
  const b = tiered('B', '1.05', 1, '0.20', '0.02')
  const curve = summer(a, b)
  assert.equal(curve.status, 'indicative')
  assert.deepEqual(curve.crossingsKWh, ['0.5', '1.625', '5'])
  assert.deepEqual(
    curve.ties.map((t) => t.leaderAfter),
    [b.key, a.key, b.key],
  )
})

it('withholds the curve when displaced direct exports lack a price', () => {
  const a = tiered('A', '1', 2, '0.10', '0.05')
  a.directAUDPerKWh = null
  assert.deepEqual(summer(a, recurring()), { status: 'held', reason: 'incomparable' })
})
