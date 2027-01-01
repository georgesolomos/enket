import assert from 'node:assert/strict'
import { it } from 'node:test'
import { recurring } from '../../test/fixtures/national.ts'
import { storedBenefits } from './benefits.ts'
function sample() {
  const r = recurring()
  const { endpoint, planId, lastUpdated, sha256, distributor, reviewedAt } = r
  const window = { from: '17:00', until: '21:00', price: '0.2', days: 'daily' as const }
  r.schedule = {
    clock: 'LOCAL',
    buy: { default: '0.3', periods: [] },
    sell: { default: '0.01', periods: [window] },
  }
  r.imports = null
  r.directAUDPerKWh = null
  const decision = {
    endpoint,
    planId,
    lastUpdated,
    sha256,
    distributor,
    reviewedAt,
    from: window.from,
    until: window.until,
    evidence: 'https://example.org/conditions',
  }
  return { r, decision }
}
it('confines the retained sale to the checked window, revision, and supply', () => {
  const { r, decision } = sample()
  const apply = storedBenefits([decision])
  apply(r)
  assert.deepEqual(r.schedule?.stored, { default: null, periods: r.schedule?.sell.periods })
  const other = sample().r
  other.distributor = 'Neighbour'
  apply(other)
  assert.equal(other.schedule?.stored, undefined)
  assert.throws(() => apply({ ...r, sha256: 'a'.repeat(64) }), /Changed/)
  assert.throws(() => apply({ ...r, vpp: 'required' }), /Changed/)
  assert.throws(() => storedBenefits([decision, decision]), /Duplicate/)
})
