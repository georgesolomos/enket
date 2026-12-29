import { it } from 'node:test'
import assert from 'node:assert/strict'
import { recurring, settings } from '../../test/fixtures/national.ts'
import { balance, kWh, quantity, aud } from './day.ts'
import { offered, sales } from './sales.ts'
it('a 1 cent stored sale pays only up to the curtailed input when it displaces a 4 cent sale', () => {
  const r = recurring()
  r.sale = { from: '18:00', until: '21:00', firstKWh: 2, first: '0.01', tail: '0.01' }
  const day = balance(settings({ solarYieldKWhPerKW: 6 }), 0)!
  const d = { ...day, curtailed: kWh, direct: 10n * kWh }
  const sale = sales(r, d, 2n * kWh, '2026-12-01')
  assert.equal(quantity(sale.sold), '0.9025')
  assert.equal(sale.direct, 10n * kWh)
  assert.equal(sale.curtailed, 0n)
  assert.equal(aud(sale.credit!), '0.409025')
})

it('sells beyond the first tier only above the price of displaced direct solar after losses', () => {
  const day = balance(settings({ solarYieldKWhPerKW: 6 }), 0)!
  assert.equal(day.curtailed, 0n)
  const r = recurring()
  r.directAUDPerKWh = '0.0361'
  // 4 cents for each 0.9025 kWh delivered exactly replaces 3.61 cents.
  for (const [tail, sold] of [
    ['0.039999999999999999', 1n],
    ['0.04', 1n],
    ['0.040000000000000001', 2n],
  ] as const) {
    r.sale = { from: '18:00', until: '21:00', firstKWh: 1, first: '0.10', tail }
    assert.equal(sales(r, day, 2n * kWh, '2026-12-29').sold, sold * kWh, tail)
  }
})
it('offers the edited share only when scheduled sales are possible', () => {
  const s = settings({ solarYieldKWhPerKW: 6 }, { saleSharePercent: 40 })
  const d = balance(s, 0)!
  assert.equal(quantity(offered(d, s)), '6.144')
  assert.equal(offered(d, { ...s, strategy: 'set-and-forget' }), 0n)
  assert.equal(offered(d, { ...s, storedSales: 'decline' }), 0n)
})
