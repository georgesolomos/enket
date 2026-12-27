import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { aud, kWh, lowImportReward, sharedWindow } from './day.ts'

describe('sharedWindow', () => {
  const Wh = kWh / 1000n
  for (const [charge, freeCharge] of [
    [5199n, 5199n],
    [5200n, 5200n],
    [5201n, 5200n],
  ] as const) {
    it(`allocates household demand before a charge of ${charge} Wh`, () => {
      const result = sharedWindow(true, 24n * kWh, 18800n * Wh, charge * Wh)

      assert.deepEqual(result, { freeHouse: 18800n * Wh, freeCharge: freeCharge * Wh })
    })
  }

  it('leaves no room for charging when the house exactly consumes the allowance', () => {
    assert.deepEqual(sharedWindow(true, 24n * kWh, 24n * kWh, Wh), {
      freeHouse: 24n * kWh,
      freeCharge: 0n,
    })
  })

  it('distinguishes an unknown excess price from a missing allowance', () => {
    assert.deepEqual(sharedWindow(true, 24n * kWh, 24001n * Wh, 0n), { hold: 'unknown-excess' })
    assert.deepEqual(sharedWindow(true, null, 0n, Wh), { hold: 'missing-fair-use' })
  })
})

describe('lowImportReward', () => {
  const terms = { from: '18:00', until: '21:00', maxKWhPerHour: '0.03', audPerDay: '1' } as const
  for (const [wh, expected] of [
    [7999n, '0'],
    [8000n, '0.85'],
    [8001n, '0.85'],
  ] as const) {
    it(`allows ${expected} AUD of the daily reward with ${wh} Wh for the evening load`, () => {
      const reward = lowImportReward((wh * kWh) / 1000n, terms, 85)

      assert.equal(aud(reward!), expected)
    })
  }
})
