import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createDailyLookup } from './daily.ts'
import type { DailyVersion } from './catalogue.ts'

describe('Two daily revisions at one endpoint', () => {
  const first = {
    offerType: 'STANDING',
    endpoint: 'globird',
    planId: 'TEST1@EME',
    lastUpdated: '2026-07-01T01:00:00Z',
    effectiveFrom: '2026-07-01T00:00:00.000Z',
    effectiveTo: '2027-06-12T00:00:00.000Z',
    controlledLoadTypes: [],
    meterTypes: ['Type 4'],
    clock: 'LOCAL',
    season: { from: '07-01', through: '06-30' },
    tail: '0.178756',
    checks: ['type-4-meter'],
  } as const
  const second = {
    ...first,
    planId: 'TEST2@EME',
    lastUpdated: '2026-07-02T01:00:00Z',
    effectiveFrom: '2026-07-02T00:00:00.000Z',
    effectiveTo: '2027-06-30T00:00:00.000Z',
    controlledLoadTypes: ['singleRate'],
    checks: ['network-tariff', 'offer-end'],
  } as const

  const freeWindow: DailyVersion['freeWindow'] = {
    circuit: 'general',
    period: 'P1D',
    clock: 'LOCAL',
    days: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
    from: '12:00',
    until: '15:00',
    season: { from: '07-01', through: '06-30' },
    hoursHold: null,
    listedDailyKWh: 24,
    firstAUDPerKWh: '0',
    excessAUDPerKWh: '0.178756',
    assumption: 'shared-daily-house-first',
  }
  const general = {
    ...first,
    meterTypes: ['Type 4'],
    freeWindow,
    controlledLoad: false,
    controlledLoadBlocks: 0,
  }
  const controlled = {
    ...second,
    meterTypes: ['Type 4'],
    freeWindow,
    controlledLoad: true,
    controlledLoadBlocks: 1,
  }

  for (const order of [
    [first, second],
    [second, first],
  ] as const) {
    it('keeps each circuit’s dates and checks with ' + order[0].planId + ' first', () => {
      const lookup = createDailyLookup(order)
      assert.deepEqual(lookup(general)?.checks, ['type-4-meter'])
      assert.deepEqual(lookup(controlled)?.checks, ['network-tariff', 'offer-end'])
      assert.equal(lookup({ ...general, effectiveTo: controlled.effectiveTo }), undefined)
      assert.equal(
        lookup({ ...controlled, controlledLoadBlocks: 0, controlledLoad: false }),
        undefined,
      )
    })
  }

  it('distinguishes two updates of the same full plan ID', () => {
    const revised = { ...second, planId: first.planId }
    const lookup = createDailyLookup([first, revised])
    assert.deepEqual(lookup(general)?.checks, ['type-4-meter'])
    assert.deepEqual(lookup({ ...controlled, planId: first.planId })?.checks, [
      'network-tariff',
      'offer-end',
    ])
  })

  it('requires the endpoint, full ID and update even when all terms match', () => {
    const lookup = createDailyLookup([first, second])
    assert.equal(lookup({ ...general, endpoint: 'alinta' }), undefined)
    assert.equal(lookup({ ...general, planId: second.planId }), undefined)
    assert.equal(lookup({ ...general, lastUpdated: second.lastUpdated }), undefined)
    assert.equal(lookup({ ...general, controlledLoad: true }), undefined)
  })

  it('rejects duplicate identity before a circuit difference can break the tie', () => {
    const lookup = createDailyLookup([first, { ...first, controlledLoadTypes: ['singleRate'] }])
    assert.equal(lookup(general), undefined)
  })

  it('keeps disputed market hours on hold even if the incentive disappears', () => {
    const market = { ...first, offerType: 'MARKET', marketHours: '23:00' } as const
    const lookup = createDailyLookup([market])
    const listed = { ...general, offerType: 'MARKET' } as const
    assert.equal(lookup(listed), undefined)
    assert.equal(lookup({ ...listed, freeWindow: { ...freeWindow, assumption: null } }), undefined)
    assert.ok(
      lookup({
        ...listed,
        freeWindow: { ...freeWindow, assumption: null, hoursHold: { reason: 'unverified-hours' } },
      }),
    )
  })
})
