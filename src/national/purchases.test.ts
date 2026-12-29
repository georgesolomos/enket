import { it } from 'node:test'
import assert from 'node:assert/strict'
import { recurring, settings } from '../../test/fixtures/national.ts'
import { aud, kWh } from './day.ts'
import { pricesFor } from './purchases.ts'
import { dispatch } from './dispatch.ts'
function purchases(
  r: ReturnType<typeof recurring>,
  season: 'summer' | 'winter',
  s: ReturnType<typeof settings>,
) {
  const date = season === 'summer' ? '2027-01-01' : '2027-06-01'
  const { buys } = dispatch(s, pricesFor(r), date, r)[0]!
  return { ...buys, hold: [...buys.holds][0] }
}
it('charges the actual excess rate after the first 16 kWh and holds unknown excess', () => {
  const r = recurring()
  const w = r.imports!.window!
  w.dailyKWh = 16
  const s = settings({ solar: false, battery: false })
  const d = 'winter'
  assert.equal(purchases(r, d, s).hold, 'unknown-excess')
  w.excessAUDPerKWh = '0.30'
  assert.equal(aud(purchases(r, d, s).cost!), '5.324')
})
it('a free-only refusal leaves paid replenishment while all-grid refusal removes both', () => {
  const s = settings({ solar: false, freeCharging: 'decline' })
  const d = 'summer'
  const result = purchases(recurring(), d, s)
  assert.equal(result.freeCharge, 0n)
  assert.equal(result.delivered, 8n * kWh)
  const veto = settings({ solar: false }, { gridCharging: 'decline' })
  const held = purchases(recurring(), 'summer', veto)
  assert.equal(held.freeCharge, 0n)
  assert.equal(held.paidCharge, 0n)
})
it('does not rank an infeasible load as a cheap import', () => {
  const s = settings({ solar: false, importLimitKW: 4.69 })
  assert.equal(purchases(recurring(), 'winter', s).hold, 'import-limit')
})

it('refills overnight only below 36.1 cents for a 40 cent peak purchase', () => {
  const s = settings({ solar: false, freeCharging: 'decline' })
  const d = 'summer'
  const r = recurring()
  for (const [night, delivered] of [
    ['0.360999999999999999', 8n],
    ['0.361', 0n],
    ['0.361000000000000001', 0n],
  ] as const) {
    r.imports!.night = night
    const result = purchases(r, d, s)
    assert.equal(result.delivered, delivered * kWh, night)
    assert.equal(result.freeCharge, 0n)
  }
})

it('uses shoulder for the house before noon and night for paid charging', () => {
  const r = recurring()
  r.imports!.window!.from = '12:00'
  r.imports!.shoulder = '0.50'
  r.imports!.night = '0.1805'
  r.purchaseGST = 'included'
  const s = settings({ solar: false, freeCharging: 'decline' })
  const result = purchases(r, 'summer', s)
  // 1 kWh shoulder, 4 overnight, 8 delivered at 20 cents after both losses.
  assert.equal(result.freeHouse, 3n * kWh)
  assert.equal(result.delivered, 8n * kWh)
  assert.equal(aud(result.cost!), '2.822')
})

it('keeps the house allocation and the paid refill when only the excess price is missing', () => {
  const r = recurring()
  r.imports!.window!.dailyKWh = 16
  const s = settings({ solar: false })
  const result = purchases(r, 'winter', s)
  assert.equal(result.hold, 'unknown-excess')
  assert.equal(result.freeHouse, 16n * kWh)
  assert.equal(result.freeCharge, 0n)
  assert.equal(result.excess, (28n * kWh) / 10n)
  assert.equal(result.delivered, 8n * kWh)
  assert.equal(result.cost, undefined)
})
it('tests reward frequency for one revision without changing access', () => {
  const r = recurring()
  r.reward = { noEveningImportsAUD: '0.80', examplePercent: 85 }
  const s = settings({ solar: false }, { rewardPercent: { [r.key]: 0 } })
  const d = 'summer'
  assert.equal(purchases(r, d, s).reward, 0n)
  assert.equal(
    aud(purchases({ ...r, key: recurring(undefined, 'next').key }, d, s).reward!),
    '0.68',
  )
})
