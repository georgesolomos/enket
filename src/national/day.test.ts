import { it } from 'node:test'
import assert from 'node:assert/strict'
import { settings } from '../../test/fixtures/national.ts'
import { balance, kWh } from './day.ts'
it('balances clipped production, self-use, spare energy and direct exports at a full reserve', () => {
  // 60 kWh before clipping. 4 × 9 + 4 × 6, clipped at 5 kW.
  const d = balance(
    settings({ solarYieldKWhPerKW: 6, exportLimitKW: 2, inverterKW: 5, reserveKWh: 32 }),
    0,
  )!
  assert.equal(d.sun.clipped, 20n * kWh)
  assert.equal(d.solarCharge, 0n)
  assert.equal(d.available, 0n)
  assert.equal(d.direct, 16n * kWh)
  assert.equal(d.curtailed, 20n * kWh)
  assert.equal(d.direct + d.curtailed + d.sun.clipped + 4n * kWh, d.sun.production)
})
it('takes solar from otherwise curtailed hours first and leaves no negative import room', () => {
  const d = balance(settings({ solarYieldKWhPerKW: 6, exportLimitKW: 1 }), 0)!
  assert.equal(d.direct, 8n * kWh)
  assert.equal(d.available, 3n * kWh)
  assert.equal(balance(settings({ solar: false, importLimitKW: 0 }), 6)?.room, 0n)
})
