import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createCatalogue } from '../../test/fixtures/catalogue.ts'
import { fourFree } from '../../test/fixtures/offers/flow.ts'
import { createRequest } from '../../test/fixtures/home.ts'
import { example, request, household } from './day.ts'
import { refill, cappedRefill } from './adjusted.ts'

describe('cappedRefill', () => {
  const empty = { house: 0n, room: 0n } as const

  for (const [room, expected] of [
    [5999n, 5999n],
    [6000n, 6000n],
    [6001n, 6000n],
  ] as const) {
    it(`leaves at most 6 kWh after 2 kWh of heating with ${room} Wh of charging room`, () => {
      const hours = [empty, { house: 2000n, room }, empty, empty]

      const refill = cappedRefill(hours, 32000n, 8000n, 32000n)

      assert.deepEqual(refill, { freeHouse: 2000n, freeCharge: expected })
    })
  }

  for (const [needed, expected] of [
    [23999n, 23999n],
    [24000n, 24000n],
    [24001n, 24000n],
  ] as const) {
    it(`shares the daily tier after 8 kWh of heating when the battery needs ${needed} Wh`, () => {
      // A 10 kWh hourly allowance lets the daily cap bind independently.
      const hours = Array.from({ length: 4 }, () => ({ house: 2000n, room: 7000n }))

      const refill = cappedRefill(hours, needed, 10000n, 32000n)

      assert.deepEqual(refill, { freeHouse: 8000n, freeCharge: expected })
    })
  }

  it('leaves no free charging when the house consumes the whole hourly allowance', () => {
    const hour = { house: 8000n, room: 1n }

    assert.deepEqual(cappedRefill([hour], 1n, 8000n, 32000n), { freeHouse: 8000n, freeCharge: 0n })
    assert.deepEqual(cappedRefill([{ ...hour, house: 8001n }], 0n, 8000n, 32000n), {
      hold: 'unknown-excess',
    })
  })

  it('distinguishes an exhausted daily allowance from unpriced excess use', () => {
    const hours = Array.from({ length: 4 }, () => ({ house: 8000n, room: 1n }))

    assert.deepEqual(cappedRefill(hours, 1n, 10000n, 32000n), { freeHouse: 32000n, freeCharge: 0n })
    assert.deepEqual(cappedRefill(hours, 1n, 10000n, 31999n), { hold: 'unknown-excess' })
  })

  it('requires both limits only when the home can use the window', () => {
    const hour = { house: 0n, room: 1n }
    assert.deepEqual(cappedRefill([hour], 1n, null, 32000n), { hold: 'missing-hourly-limit' })
    assert.deepEqual(cappedRefill([hour], 1n, 8000n, null), { hold: 'missing-total-limit' })
    assert.deepEqual(cappedRefill([hour], 0n, null, null), { freeHouse: 0n, freeCharge: 0n })
  })

  it('treats explicit zero limits as binding', () => {
    const hour = { house: 2000n, room: 7000n }

    assert.deepEqual(cappedRefill([hour], 1n, 0n, 32000n), { hold: 'unknown-excess' })
    assert.deepEqual(cappedRefill([{ house: 0n, room: 1n }], 1n, 8000n, 0n), {
      freeHouse: 0n,
      freeCharge: 0n,
    })
  })
})

it('respects zero hourly or total room on direct calls without inventing a missing allowance', () => {
  const v = createCatalogue(fourFree()).versions[0]!
  assert.equal(v.family, 'flow-4free')
  assert.ok(v.freeWindow && v.freeWindow !== 'none')
  const f = household(example(request.parse(createRequest({ home: { solar: false } }))), 5, 4, 0)
  for (const key of ['hourlyKWh', 'totalKWh']) {
    const terms: Parameters<typeof refill>[0] = { ...v, freeWindow: { ...v.freeWindow, [key]: 0 } }
    const r = refill(terms, f)
    assert.ok(!('hold' in r))
    assert.equal(r.freeCharge, 0n)
  }
})
