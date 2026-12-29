import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createHome } from '../../test/fixtures/home.ts'
import { aglRewards } from '../../test/fixtures/offers/agl-rewards.ts'
import { freeWindow } from '../../test/fixtures/recurring.ts'
import { adjustedAccess } from './pilot-access.ts'
import { recurringAccess } from './access.ts'

describe('Equipment exclusions and conditions still to check', () => {
  it('separates the quote battery prerequisite from unresolved access without solar', () => {
    const result = recurringAccess(aglRewards(), createHome({ battery: false, solar: false }))
    assert.deepEqual(result.exclusions, ['requires-battery'])
    assert.deepEqual(result.annualHolds, ['access-without-solar'])
    assert.ok(result.checks.includes('digital-meter'))
    assert.ok(result.checks.includes('access-without-solar'))
  })

  it('retains scheme checks on a controlled circuit even with a zero government rate', () => {
    const offer = freeWindow({
      controlledLoad: true,
      government: [{ scheme: 'PREMIUM', applies: null, audPerKWh: '0' }],
    })
    const r = recurringAccess(offer, createHome())
    assert.deepEqual(r.exclusions, [])
    assert.deepEqual(r.annualHolds, ['controlled-load'])
    assert.ok(r.checks.includes('government-eligibility'))
    assert.ok(r.checks.includes('scheme-combination'))
  })

  const ev = {
    planId: 'FP11199061MRE2@EME',
    lastUpdated: '2026-11-25T01:00:32.214Z',
    usage: 'SINGLE_RATE',
    family: 'happy-hour',
  }
  it('retains EV and existing customer restrictions on the reviewed Happy Hour revision', () => {
    assert.deepEqual(adjustedAccess(ev), [
      'solar',
      'battery',
      'smart-meter',
      'ev',
      'existing-customer',
    ])
  })
  for (const change of [
    { usage: 'TIME_OF_USE' },
    { family: 'flow-4free' },
    { lastUpdated: '2026-11-25T01:00:32.215Z' },
  ]) {
    it('withholds the review after a change to ' + Object.keys(change)[0], () => {
      assert.equal(adjustedAccess({ ...ev, ...change }), undefined)
    })
  }
})
