import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createRequest } from '../../test/fixtures/home.ts'
import { aglRewards } from '../../test/fixtures/offers/agl-rewards.ts'
import { freeWindow } from '../../test/fixtures/recurring.ts'
import type { AdjustedVersion } from './catalogue.ts'
import { request } from './day.ts'
import { filterOffers } from './filters.ts'

const current = 'a'.repeat(64)
const other = 'b'.repeat(64)
const circuit = 'c'.repeat(64)

function row(key: string, annual: bigint | null, winter: bigint | null, controlledLoad = false) {
  const facts = freeWindow({ key, controlledLoad })
  return { annual, winter, result: { facts, exclusions: [] } }
}

function happyHour(key: string, usage: AdjustedVersion['usage'], options: { ev?: boolean } = {}) {
  const facts: AdjustedVersion = {
    ...freeWindow({ key }),
    family: 'happy-hour',
    endpoint: 'flow-power',
    controlledLoad: false,
    usage,
    requires: ['solar', 'battery', 'smart-meter'],
    importBasis: 'adjusted',
    purchases: null,
    fairUseExampleKWh: null,
    freeWindow: 'none',
    government: [],
    retailer: { basis: 'timed', outsideAUDPerKWh: '0', evening: null },
  }
  if (options.ev) facts.requires.push('ev', 'existing-customer')
  return { annual: null, winter: null, result: { facts, exclusions: [] } }
}

describe('Which recurring version to inspect first', () => {
  const query = request.parse(createRequest({ usage: 'any' }))

  const flatKey = '1'.repeat(64)
  const timedKey = '2'.repeat(64)
  const evKey = '3'.repeat(64)

  it('groups import variants in catalogue order but keeps the EV product separate', () => {
    const flat = happyHour(flatKey, 'SINGLE_RATE')
    const ev = happyHour(evKey, 'TIME_OF_USE', { ev: true })
    const timed = happyHour(timedKey, 'TIME_OF_USE')
    const rows = [flat, ev, timed]

    const { groups } = filterOffers(query, rows).filters
    assert.deepEqual(groups, [
      {
        plan: 'happy-hour',
        versionKeys: [flatKey, timedKey],
        matchingKeys: [flatKey, timedKey],
        inspectKey: flatKey,
        basis: 'catalogue',
      },
      {
        plan: 'happy-hour-ev',
        versionKeys: [evKey],
        matchingKeys: [evKey],
        inspectKey: evKey,
        basis: 'catalogue',
      },
    ])
    const reversed = filterOffers(query, [timed, flat]).filters
    assert.equal(reversed.groups[0]?.inspectKey, timedKey)
  })

  it('keeps nonmatching siblings inspectable but omits plans with no matches', () => {
    const rows = [
      happyHour(flatKey, 'SINGLE_RATE'),
      row(other, 0n, 0n),
      happyHour(timedKey, 'TIME_OF_USE'),
    ]
    const { groups } = filterOffers({ ...query, usage: 'single-rate' }, rows).filters
    assert.deepEqual(groups, [
      {
        plan: 'happy-hour',
        versionKeys: [flatKey, timedKey],
        matchingKeys: [flatKey],
        inspectKey: flatKey,
        basis: 'catalogue',
      },
    ])
  })
})

describe('Free 4 selection within matching imports and circuits', () => {
  const query = request.parse(createRequest({ current, usage: 'time-of-use', circuit: 'unsure' }))

  it('keeps an exact annual tie including the pin, with only other versions as alternatives', () => {
    const r = filterOffers(query, [
      row(circuit, null, -1n, true),
      row(other, 0n, 1n),
      row(current, 0n, 2n),
    ])

    assert.deepEqual(r.free4, { period: 'annual', keys: [other, current] })
    assert.equal(r.filters.groups[0]?.inspectKey, other)
    assert.equal(r.filters.groups[0]?.basis, 'annual')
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
    const rows = [row(circuit, null, 0n, true), row(current, null, null)]
    const unsure = filterOffers(query, rows)
    assert.deepEqual(unsure.free4, { period: 'review', keys: [] })
    assert.deepEqual(unsure.filters.groups, [
      {
        plan: 'free4',
        versionKeys: [circuit, current],
        matchingKeys: [circuit, current],
        inspectKey: current,
        basis: 'review',
      },
    ])
    const controlled = filterOffers({ ...query, circuit: 'yes' }, rows)
    assert.deepEqual(controlled.free4, { period: 'winter', keys: [circuit] })
    assert.equal(controlled.filters.groups[0]?.basis, 'winter')
    assert.deepEqual(controlled.filters.groups[0]?.matchingKeys, [circuit])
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
    assert.deepEqual(r.filters.groups, [])
  })
})
