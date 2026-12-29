import assert from 'node:assert/strict'
import { it } from 'node:test'
import { at, recurring } from '../../test/fixtures/national.ts'
import { access, visible } from './access.ts'
import { request } from './request.ts'
const home = { postcode: '2113', solar: false, battery: true }
it('keeps control refusal independent of membership and search', () => {
  const r = recurring()
  r.vpp = 'optional'
  r.retailerControl = 'required'
  const q = request.parse({ at, home, noVppOnly: true, retailerControl: 'decline', search: 'buy' })
  assert.equal(visible(r, q), true)
  assert.deepEqual(access(r, q).blocks, ['retailerControl'])
  assert.equal(visible(r, { ...q, shortlistOnly: true }), false)
  assert.deepEqual(access(r, { ...q, retailerControl: 'allow' }).blocks, [])
  assert.equal(access(r, { ...q, retailerControl: 'allow' }).retailerControlPermission, 'unknown')
})
it('does not infer consent to compulsory grid charging from a preset', () => {
  const r = recurring()
  r.requires = ['grid-charging']
  const q = request.parse({ at, home, strategy: 'maximise-earnings' })
  assert.deepEqual(access(r, q).ownerQuestions, ['gridCharging'])
  assert.deepEqual(access(r, { ...q, gridCharging: 'decline' }).ownerConflicts, ['gridCharging'])
})
it('willingness cannot enable required sales when the site cannot discharge or export', () => {
  const r = recurring()
  r.requires = ['stored-sales']
  for (const limit of [
    { battery: false },
    { inverterKW: 0 },
    { reserveKWh: 32 },
    { exportLimitKW: 0 },
  ]) {
    const q = request.parse({ at, home: { ...home, ...limit }, storedSales: 'allow' })
    assert.deepEqual(access(r, q).exclusions, ['stored-sales'])
  }
})
