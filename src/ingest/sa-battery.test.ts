import assert from 'node:assert/strict'
import { it } from 'node:test'
import { recurring } from '../../test/fixtures/national.ts'
import { revision, type Recurring } from '../national/terms.ts'
import { applySaBatteryEstimate } from './sa-battery.ts'

function offer(controlledLoad = false): Recurring {
  return {
    ...recurring(),
    endpoint: 'globird',
    distributor: 'SA Power Networks',
    postcode: '5024',
    observedAt: '2027-01-01T03:36:32.863Z',
    planId: controlledLoad ? 'GLO1231517MRE1@EME' : 'GLO1231516MRE1@EME',
    sha256: controlledLoad
      ? 'b750d9dcd4436a4bea3db0e001898cbe6d8acb0fadb16810075767f760883ed5'
      : 'feec6b9c9e32b3bcf9935e78b76f7d9827e533be01c33aeddb182f1794fcfbb2',
    lastUpdated: controlledLoad ? '2026-12-31T14:05:19.577Z' : '2026-12-31T14:05:19.495Z',
    effectiveFrom: '2027-01-01T00:00:00.000Z',
    reviewedAt: '2027-01-02T01:05:22Z',
    controlledLoad,
    requires: ['solar', 'battery'],
    signUp: ['other sign-up conditions'],
    vpp: 'assumed-required',
    retailerControl: 'assumed-required',
    creditDates: 'revision',
    imports: null,
    directAUDPerKWh: null,
    automatic: {
      circuits: [],
      changes: null,
      guaranteed: null,
      membership: null,
      metering: null,
      holds: ['confirm control and reward terms', 'missing-supply'],
    },
    schedule: {
      clock: 'LOCAL',
      buy: { default: '0.50', periods: [] },
      sell: {
        default: '0.00',
        periods: [{ from: '16:00', until: '23:00', days: 'daily', price: '0.01' }],
      },
    },
  }
}
it('scopes the inclusive evening credit and keeps unrelated holds on both SA revisions', () => {
  for (const circuit of [false, true]) {
    const r = offer(circuit)
    applySaBatteryEstimate(r)
    revision.parse(r)
    assert.equal(r.vpp, 'optional')
    assert.equal(r.retailerControl, 'optional')
    assert.deepEqual(r.signUp, ['solar and battery', 'VPP consent'])
    assert.deepEqual(r.automatic?.holds, ['missing-supply'])
    assert.equal(r.reward?.examplePercent, 100)
    assert.equal(r.reward?.noEveningImportsAUD, '1')
    assert.equal(r.reward?.hourly, 'under-0.03-local-18-21')
    assert.deepEqual(r.schedule?.stored?.periods, [
      {
        days: 'daily',
        from: '18:00',
        until: '21:00',
        price: '0.10',
        allowance: { firstKWh: 15, excess: '0.01' },
      },
    ])
  }
})
it('never transfers self-management or prices to a successor or conflicting evidence', () => {
  for (const patch of [
    { sha256: '0'.repeat(64) },
    { controlledLoad: true },
    { distributor: 'Ausgrid' },
    { planId: 'GLO1231518MRE1@EME' },
    { lastUpdated: '2027-01-01T01:00:00Z' },
    { reviewedAt: '2027-01-01T01:00:00Z' },
    { signUp: ['membership'] },
    { vpp: 'required' },
    { requires: [] },
    { creditDates: null },
  ] satisfies Partial<Recurring>[]) {
    const r = { ...offer(), ...patch }
    const original = structuredClone(r)
    applySaBatteryEstimate(r)
    assert.deepEqual(r, original)
  }
})
