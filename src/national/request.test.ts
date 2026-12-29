import { it } from 'node:test'
import assert from 'node:assert/strict'
import { assumptions, request } from './request.ts'
const home = { postcode: '7000', solar: true, battery: true }
const at = '2026-12-29T04:00:00Z'
it('never borrows another city’s yields or accepts product switches', () => {
  const settings = assumptions(request.parse({ at, home }), {
    postcode: '7000',
    solarYield: null,
    zone: 'Australia/Hobart',
  })
  assert.equal(settings.solarYield, null)
  assert.equal(settings.solarKW, 10)
  assert.equal(settings.usableKWh, 32)
  assert.equal(settings.vpp, 'ask')
  assert.throws(() => request.parse({ at, home, solarMaxClock: 'AEST' }))
})
it('rejects impossible reserve and preserves an explicit zero', () => {
  assert.throws(() => request.parse({ at, home: { ...home, reserveKWh: 32.01 } }))
  assert.equal(
    assumptions(request.parse({ at, home: { ...home, reserveKWh: 0 } }), undefined).reserveKWh,
    0,
  )
})
