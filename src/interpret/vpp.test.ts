import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { classifyVpp } from './vpp.ts'

describe('VPP membership and optional extras in the same clause', () => {
  const path = '/electricityContract/terms'
  for (const statement of [
    'You must join the VPP. The VPP add-on also offers event bonuses.',
    'The VPP add-on also offers event bonuses. You must join the VPP.',
    'Optional VPP rewards are available, but Virtual Power Plant membership is compulsory.',
    'VPP membership is required even with the optional VPP add-on.',
    'You must join the VPP add-on.',
    'Non-optional VPP membership applies. A VPP add-on earns additional rewards.',
    'The VPP add-on is mandatory.',
  ]) {
    it('requires review of membership for “' + statement + '”', () => {
      assert.equal(classifyVpp(null, [{ path, statement }]).participation, 'assumed-required')
    })
  }

  for (const statement of [
    'VPP participation is not required.',
    'Virtual Power Plant (VPP) enrolment is optional.',
    'VPP add-on available. VPP Services Agreement terms apply.',
  ]) {
    it('keeps membership optional for “' + statement + '”', () => {
      assert.equal(classifyVpp(null, [{ path, statement }]).participation, 'optional')
    })
  }
})

it('retains an ordinary VPP mention but flags compulsory membership against reviewed self-scheduling', () => {
  const review = { reason: 'Optional membership' }
  const clause = (statement: string) => [{ path: '/terms', statement }]
  assert.equal(classifyVpp(review, clause('VPP events')).participation, 'optional')
  assert.deepEqual(classifyVpp(review, clause('You must join our virtual power plant.')), {
    participation: 'assumed-required',
    basis: 'vpp-label',
    conflict: 'review-contradicted',
  })
})
