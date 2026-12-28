import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createRequest } from '../../test/fixtures/home.ts'
import { aglRewards } from '../../test/fixtures/offers/agl-rewards.ts'
import { freeWindow } from '../../test/fixtures/recurring.ts'
import { request } from './day.ts'
import { filterOffers } from './filters.ts'

const current = 'a'.repeat(64)
const other = 'b'.repeat(64)
const circuit = 'c'.repeat(64)

function row(key: string, annual: bigint | null, winter: bigint | null, controlledLoad = false) {
  const facts = freeWindow({ key, controlledLoad })
  return { annual, winter, result: { facts, exclusions: [] } }
}

describe('Free 4 selection within matching imports and circuits', () => {
  const query = request.parse(createRequest({ current, usage: 'time-of-use', circuit: 'unsure' }))

  it('keeps an exact annual tie including the pin, with only other versions as alternatives', () => {
    const r = filterOffers(query, [
      row(circuit, null, -1n, true),
      row(other, 0n, 1n),
      row(current, 0n, 2n),
    ])

    assert.deepEqual(r.free4, { period: 'annual', keys: [other, current] })
    assert.deepEqual(r.filters.alternativeKeys, [circuit, other])
  })

  it('uses a supported annual amount before a better winter day on a held version', () => {
    const r = filterOffers(query, [row(current, null, -1n), row(other, 1n, 2n)])
    assert.deepEqual(r.free4, { period: 'annual', keys: [other] })
  })

  it('replaces earlier ties with a one-unit saving, even for negative costs', () => {
    const best = 'd'.repeat(64)
    const r = filterOffers(query, [row(current, -2n, 0n), row(other, -2n, 0n), row(best, -3n, 1n)])
    assert.deepEqual(r.free4, { period: 'annual', keys: [best] })
  })

  it('falls back to winter only within the chosen circuit, even when general costs are all held', () => {
    const rows = [row(current, null, null), row(circuit, null, 0n, true)]
    assert.deepEqual(filterOffers(query, rows).free4, { period: 'review', keys: [] })
    const controlled = filterOffers({ ...query, circuit: 'yes' }, rows)
    assert.deepEqual(controlled.free4, { period: 'winter', keys: [circuit] })
    assert.deepEqual(controlled.filters.byKey[current]?.reasons, ['circuit'])
  })

  it('retains every independent mismatch even without a priced quote', () => {
    const quote = aglRewards()
    const r = filterOffers(
      { ...query, home: { ...query.home, battery: false }, usage: 'single-rate', circuit: 'yes' },
      [
        {
          result: { facts: quote, exclusions: ['requires-battery'] },
          annual: null,
          winter: null,
        },
      ],
    )
    assert.deepEqual(r.filters.byKey[quote.key], {
      usage: 'time-of-use',
      controlledLoad: null,
      reasons: ['usage', 'circuit', 'equipment-excluded'],
    })
    assert.deepEqual(r.filters.alternativeKeys, [])
  })
})
