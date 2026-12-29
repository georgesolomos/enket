import { it } from 'node:test'
import assert from 'node:assert/strict'
import { recurring, settings } from '../../test/fixtures/national.ts'
import { balance, aud, kWh } from './day.ts'
import { purchases } from './purchases.ts'
it('charges the actual excess rate after the first 16 kWh and holds unknown excess', () => {
  const r = recurring()
  const w = r.imports!.window!
  w.dailyKWh = 16
  const s = settings({ solar: false, battery: false })
  const d = balance(s, 5)!
  assert.equal(purchases(r, d, s).hold, 'unknown-excess')
  w.excessAUDPerKWh = '0.30'
  assert.equal(aud(purchases(r, d, s).cost!), '5.324')
})
it('a free-only refusal leaves paid replenishment while all-grid refusal removes both', () => {
  const s = settings({ solar: false, freeCharging: 'decline' })
  const d = balance(s, 0)!
  const result = purchases(recurring(), d, s)
  assert.equal(result.freeCharge, 0n)
  assert.equal(result.delivered, 8n * kWh)
  const veto = settings({ solar: false }, { gridCharging: 'decline' })
  const held = purchases(recurring(), balance(veto, 0)!, veto)
  assert.equal(held.freeCharge, 0n)
  assert.equal(held.paidCharge, 0n)
})
it('does not rank an infeasible load as a cheap import', () => {
  const s = settings({ solar: false, importLimitKW: 4.69 })
  assert.equal(purchases(recurring(), balance(s, 5)!, s).hold, 'import-limit')
})
