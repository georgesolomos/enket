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

it('holds only an affected automatic row and keeps identical evidence on reobservation', () => {
  const { r, decision } = sample()
  const changed = new Set<string>()
  const apply = storedBenefits([decision], changed)
  const row = {
    ...r,
    automatic: {
      holds: [] as string[],
      circuits: [],
      guaranteed: null,
      changes: null,
      metering: null,
      membership: null,
    },
  }
  apply({ ...row, sha256: 'b'.repeat(64) })
  assert.equal(changed.size, 1)
  assert.deepEqual(row.automatic.holds, ['recheck changed stored export evidence'])
  assert.equal(row.schedule?.stored, undefined)
  apply({ ...r, observedAt: '2026-12-29T01:00:00Z', reviewedAt: '2026-12-29T01:00:00Z' })
  assert.ok(r.schedule?.stored)
})
