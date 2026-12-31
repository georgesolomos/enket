import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { classifyVpp } from './vpp.ts'

describe('VPP membership and optional extras in the same clause', () => {
  const path = '/electricityContract/terms'
  const review = { reason: 'Optional membership' }
  for (const statement of [
    'VPP add-on participation is mandatory.',
    'You must stay a member of the Virtual Power Plant.',
    'You need to stay enrolled in our VPP.',
    'Customers must join a VPP add-on.',
    'The VPP add-on is not optional.',
    'Customers must be enrolled in our VPP.',
    'VPP add-on available but compulsory.',
    'VPP add-on available. You must participate to qualify.',
    'VPP add-on available. Participation is a mandatory condition.',
    'VPP add-on available. Participation is required to qualify.',
    'VPP membership is no longer optional.',
    'The VPP add-on is available, but you are required to enrol.',
    'Mandatory membership in the VPP applies.',
    'VPP add-on available. Membership is now compulsory.',
    'Customers are required to join a Virtual Power Plant (VPP) add on.',
    'The optional VPP add-on is available, but participation is required.',
    'VPP add-on available. You must join it to qualify.',
    'VPP participation is optional but VPP membership is mandatory.',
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
      assert.equal(classifyVpp(review, [{ path, statement }]).conflict, 'review-contradicted')
    })
  }

  for (const statement of [
    'VPP add-on is available. Customers must remain enrolled in the VPP.',
    'VPP add-on is available. You must connect your battery to our VPP.',
    'VPP add-on is optional. You must not opt out of the VPP.',
    'VPP add-on is available; you are required to remain a VPP member.',
  ]) {
    it('flags the continuing obligation in “' + statement + '”', () => {
      const mentions = [{ path: '/terms', statement }]
      assert.equal(classifyVpp(null, mentions).participation, 'assumed-required')
      assert.deepEqual(classifyVpp({ reason: 'opt' }, mentions), {
        participation: 'assumed-required',
        basis: 'vpp-label',
        conflict: 'review-contradicted',
      })
    })
  }

  for (const statement of [
    'VPP participation is not required.',
    'VPP membership is optional. You can opt out at any time.',
    'VPP add-on is optional. You must connect your battery to the grid.',
    'VPP add-on is available. Customers must remain enrolled in paperless billing.',
    'VPP add-on is optional. You must not opt out of electronic billing.',
    'VPP add-on is available. You must remain a rewards member.',
    'Participation in the VPP is not mandatory.',
    'Customers are not required to join a VPP add-on.',
    'You do not have to join our VPP.',
    'You are not required to join the VPP for this plan.',
    'VPP add-on available. You must participate in a meter trial.',
    'VPP add-on available. Participation is not compulsory.',
    'VPP add-on available. You do not have to participate.',
    'VPP membership is optional. It is mandatory to have a smart meter.',
    'VPP add-on participation is optional.',
    'An optional VPP add-on is available.',
    'A meter is required, but joining the VPP is optional.',
    'You must join a rewards program. VPP participation is optional.',
    'Customers must have solar and VPP membership is optional.',
    'VPP participation is optional. A smart meter is mandatory.',
    'VPP add-on that allows customers to participate in the VPP.',
    'Virtual Power Plant (VPP) enrolment is optional.',
    'VPP add-on available. VPP Services Agreement terms apply.',
  ]) {
    it('keeps membership optional for “' + statement + '”', () => {
      assert.equal(classifyVpp(null, [{ path, statement }]).participation, 'optional')
      assert.equal(classifyVpp(review, [{ path, statement }]).basis, 'manual')
    })
  }
})

it('retains an ordinary VPP mention but flags compulsory membership against reviewed self-scheduling', () => {
  const review = { reason: 'Optional membership' }
  const clause = (statement: string) => [{ path: '/terms', statement }]
  for (const statement of [
    'VPP events',
    'You may opt out of the VPP at any time.',
    'You do not have to remain enrolled in our VPP.',
    'You are not required to connect your battery to the VPP.',
  ]) {
    assert.equal(classifyVpp(review, clause(statement)).participation, 'optional', statement)
  }
  assert.deepEqual(classifyVpp(review, clause('You must join our virtual power plant.')), {
    participation: 'assumed-required',
    basis: 'vpp-label',
    conflict: 'review-contradicted',
  })
})

it('does not take the name of an extra or the choice of rewards as optional membership', () => {
  for (const statement of ['VPP add-on', 'Optional VPP rewards', 'VPP add-on terms apply']) {
    assert.equal(
      classifyVpp(null, [{ path: '/terms', statement }]).participation,
      'assumed-required',
      statement,
    )
  }
})
