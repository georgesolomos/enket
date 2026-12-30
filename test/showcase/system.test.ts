import assert from 'node:assert/strict'
import { it } from 'node:test'
import { defaultSystem, minimumCharge, withSystem } from '../../site/ui/system.ts'
import { request } from '../../src/national/request.ts'

const home = { postcode: '5000', battery: true, solar: true }
const at = '2026-12-29T04:00:00Z'

it('keeps the chosen percentage as the battery shrinks and grows', () => {
  const system = { ...defaultSystem, minimumPercent: 20 }
  for (const [usableKWh, expected] of [
    [32, 6.4],
    [13.5, 2.7],
    [32, 6.4],
  ] as const) {
    const input = withSystem({ ...home, usableKWh }, system)
    assert.equal(request.parse({ at, home: input }).home.reserveKWh, expected)
  }
})

it('protects at least the chosen minimum at whole Wh precision', () => {
  // 11% of 13.51 kWh = 1486.1 Wh. Never release the last fraction for sale.
  assert.equal(minimumCharge(13.51, 11), 1.487)
  assert.equal(minimumCharge(13.51, 100), 13.51)
  assert.equal(minimumCharge(0.01, 1), 0.001)
  assert.equal(minimumCharge(0.01, 0), 0)
  assert.equal(minimumCharge(13.5, 10), 1.35)
})

it('starts with example equipment and no whole-home cap', () => {
  const input = withSystem(home, defaultSystem)
  const parsed = request.parse({ at, home: input }).home
  assert.equal(parsed.reserveKWh, 3.2)
  assert.equal(parsed.inverterKW, 10)
  assert.equal(parsed.exportLimitKW, 10)
  assert.equal(parsed.importLimitKW, undefined)
})

it('keeps explicit zeroes and omits settings for absent equipment', () => {
  const zero = { minimumPercent: 0, exportLimitKW: 0, importLimitKW: 0, inverterKW: 0 }
  for (const solar of [true, false]) {
    for (const battery of [true, false]) {
      const input = withSystem({ ...home, solar, battery }, zero)
      assert.equal(input.importLimitKW, 0)
      assert.equal(input.exportLimitKW, solar ? 0 : undefined)
      assert.equal(input.inverterKW, solar || battery ? 0 : undefined)
      assert.equal(input.reserveKWh, battery ? 0 : undefined)
    }
  }
})
