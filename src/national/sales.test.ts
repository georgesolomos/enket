import { it } from 'node:test'
import assert from 'node:assert/strict'
import { recurring, settings } from '../../test/fixtures/national.ts'
import { balance, kWh, quantity, aud } from './day.ts'
import { sales } from './sales.ts'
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
