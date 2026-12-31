import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { initialSettings, queryFor } from '../../site/comparison.ts'
import { at } from '../fixtures/national.ts'

describe('One household per comparison', () => {
  const home = { postcode: '5000', solar: true, battery: true, usableKWh: 13.5 }
  it('starts with time-of-use purchases and no controlled load for every equipment combination', () => {
    for (const solar of [true, false]) {
      for (const battery of [true, false]) {
        const query = queryFor({ postcode: '5000', solar, battery }, initialSettings(), at)
        assert.equal(query.usage, 'timed')
        assert.equal(query.circuit, 'no')
      }
    }
  })
  it('keeps the custom charging veto, reserve, and reference when isolating sales', () => {
    const options = initialSettings()
    options.current = 'a'.repeat(64)
    options.starred = ['b'.repeat(64)]
    options.preferences = { routine: 'custom', grid: 'never', share: 25 }
    options.system.minimumPercent = 20
    const selected = queryFor(home, options, at)
    assert.equal(selected.gridCharging, 'decline')
    assert.equal(selected.home.reserveKWh, 2.7)
    assert.equal(selected.current, options.current)
    assert.equal(selected.saleSharePercent, 25)
    assert.equal(selected.storedSales, 'ask')
    assert.deepEqual(queryFor(home, options, at, { ...options.preferences, share: 0 }), {
      ...selected,
      storedSales: 'decline',
      saleSharePercent: 0,
    })
  })
  it('ignores inapplicable filters and limits without overwriting the saved choices', () => {
    const settings = initialSettings()
    settings.filters.eveningBoostOnly = settings.filters.noVppOnly = true
    settings.system.exportLimitKW = 0
    const query = queryFor({ ...home, battery: false, solar: false }, settings, at)
    assert.equal(query.noVppOnly, false)
    assert.equal(query.eveningBoostOnly, false)
    assert.equal(query.home.exportLimitKW, undefined)
    assert.equal(query.home.reserveKWh, undefined)
    assert.equal(queryFor(home, settings, at).home.exportLimitKW, 0)
    assert.equal(queryFor(home, settings, at).eveningBoostOnly, true)
    assert.equal(initialSettings().filters.noVppOnly, false)
  })
})
