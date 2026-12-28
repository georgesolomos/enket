import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { compareHome } from '../../../src/engine.ts'
import { createCatalogue } from '../../fixtures/catalogue.ts'
import { createRequest } from '../../fixtures/home.ts'
import { createCorrection, pilot, versions } from '../../fixtures/pilot.ts'

describe('Exact current plan identity', () => {
  const lookup = { endpoint: 'ovo-energy', planId: 'OVO704473MRE26@EME' }

  it('never pins an ID, partial match, wrong suffix or different retailer', () => {
    const c = pilot()
    for (const query of [
      { planId: 'OVO704473MRE26' },
      { planId: 'OVO704473MRE26@OTHER' },
      { ...lookup, endpoint: 'globird' },
    ]) {
      const result = compareHome(c, createRequest({ lookup: query }))
      assert.deepEqual(result.lookup, [])
      assert.equal(result.reference, null)
    }
    assert.throws(() => compareHome(c, createRequest({ current: lookup.planId })))
  })

  it('requires a new choice when the same ID and update have different source bytes', () => {
    const offer = versions()[0]
    const original = createCatalogue(offer)
    const current = original.versions[0]!.key
    offer.electricityContract.tariffPeriod[0]!.dailySupplyCharge = '1.88'
    const replacement = createCatalogue(offer)
    const result = compareHome(
      replacement,
      createRequest({
        home: { solar: false },
        current,
        lookup,
        keptKeys: [current],
        starredKeys: [current],
        shortlistOnly: true,
      }),
    )

    assert.deepEqual(result.lookup, [replacement.versions[0]!.key])
    assert.deepEqual(result.filters.groups, [])
    assert.deepEqual(result.filters.retained, [
      { key: current, kept: true, starred: true, status: 'unavailable' },
    ])
    assert.deepEqual(result.reference, {
      key: current,
      status: 'held',
      reasons: ['missing-revision'],
    })
  })

  it('rechecks a retained revision when a test credit is withdrawn', () => {
    const corrected = pilot([createCorrection()])
    const current = corrected.versions.find((v) => v.planId === 'OVO704475MRE26@EME')!.key
    const q = createRequest({ home: { battery: false }, current })
    assert.equal(compareHome(corrected, q).reference?.status, 'indicative')
    assert.deepEqual(compareHome(pilot(), q).reference, {
      key: current,
      status: 'held',
      reasons: ['retailer-applicability'],
    })
  })

  it('distinguishes a change of postcode from the exclusive end of an offer', () => {
    const c = pilot()
    const future = c.versions.find((v) => v.planId === 'FXP1125552SRE1@EME')!
    const q = createRequest({ current: future.key, lookup: { planId: future.planId } })
    const outside = compareHome(c, { ...q, home: { ...q.home, postcode: '0800' } })
    assert.deepEqual(outside.lookup, [])
    assert.deepEqual(outside.reference, {
      key: future.key,
      status: 'held',
      reasons: ['unsupported-postcode'],
    })
    const expired = compareHome(c, { ...q, at: '2027-06-30T00:00:00Z' })
    assert.deepEqual(expired.lookup, [])
    assert.deepEqual(expired.reference, {
      key: future.key,
      status: 'held',
      reasons: ['outside-effective-dates'],
    })
  })

  it('keeps a real tie and subtracts exact totals before rounding the difference', () => {
    const [one, , other] = versions()
    other.electricityContract = structuredClone(one.electricityContract)
    one.electricityContract.tariffPeriod[0]!.dailySupplyCharge = '1.000000000000004'
    for (const [supply, saving] of [
      ['1.000000000000004', '0'],
      // 365 × 1.1 × 3e-15 = 1.2045e-12. Separately rounded costs differ by 2e-12.
      ['1.000000000000001', '0.000000000001'],
    ] as const) {
      other.electricityContract.tariffPeriod[0]!.dailySupplyCharge = supply
      const c = createCatalogue(one, other)
      const current = c.versions[0]!.key
      const r = compareHome(c, createRequest({ home: { solar: false, battery: false }, current }))
      assert.equal(r.reference?.status, 'indicative')
      assert.deepEqual(r.reference.savingsAUD, { [c.versions[1]!.key]: saving })
    }
  })
})
