import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { compareHome } from '../../../src/engine.ts'
import { deferred, parseDetail } from '../../../src/ingest/source.ts'
import { interpret } from '../../../src/interpret/rules.ts'
import { createCatalogue, input } from '../../fixtures/catalogue.ts'
import { createRequest } from '../../fixtures/home.ts'
import { amberStanding, solarSharer } from '../../fixtures/offers/solar-sharer.ts'
import { anytime } from '../../fixtures/pilot.ts'
import { onlyChargingVersion } from '../../helpers/comparison.ts'

const heating = createRequest({ home: { solar: false, usableKWh: 32 }, retailerControl: 'decline' })

describe('Amber fixed standing offer', () => {
  it('keeps the historical brand screen while explaining the exact fixed offer and access conflicts', () => {
    const offer = amberStanding()
    const { capture } = input(offer)
    const { imports, exports, freeImport } = interpret(parseDetail(capture.raw, capture.listing))
    assert.equal(deferred('amber', capture.listing, 2), true)
    for (const side of [imports, exports]) {
      assert.equal(side.source, '/brand')
      assert.equal(side.basis, 'wholesale')
      assert.deepEqual(side.bands, [])
    }
    assert.equal(freeImport[0]?.status, 'verify')

    const catalogue = createCatalogue(offer)
    const row = onlyChargingVersion(compareHome(catalogue, heating))
    const { facts, checks } = row
    assert.equal(facts.family, 'daily-24kWh')
    assert.deepEqual(facts.fixedOffer, {
      marketExposure: false,
      smartShift: false,
      retailerApp: false,
      subscription: false,
      optIn: 'required',
      listedBilling: 'P1M',
      retailerBilling: 'quarterly',
    })
    assert.deepEqual(facts.meterTypes, ['Type 0'])
    assert.equal(row.eligibility, 'needs-confirmation')
    assert.deepEqual(row.exclusions, [])
    for (const check of [
      'smart-meter',
      'meter-conflict',
      'network-tariff',
      'billing-frequency',
      'direct-debit',
      'self-scheduling',
      'solar-sharer-opt-in',
      'grid-charging',
    ])
      assert.ok(checks.includes(check), check)
    assert.equal(facts.freeWindow.period, 'P1D')
    assert.equal(facts.freeWindow.listedBlockKWh, 24)
    assert.equal(facts.freeWindow.firstAUDPerKWh, '0.00')
    assert.equal(facts.freeWindow.excessAUDPerKWh, '0.178756')
    assert.equal(facts.freeWindow.assumption, null)
    assert.equal(facts.freeWindow.reviewedSolarSharer, true)
    assert.deepEqual(facts.retailer, { basis: 'listed', audPerKWh: '0.00', applies: null })
    assert.doesNotMatch(JSON.stringify([catalogue, row]), /variation|wholesale rate|sha256/i)
  })

  for (const [solarKW, gap] of [
    [0, '8.48025'],
    [5, '1.44075'],
    [10, '0'],
  ] as const) {
    it('shows the remaining winter need with ' + solarKW + ' kW solar on both local days', () => {
      const request = solarKW ? createRequest({ home: { solarKW, usableKWh: 32 } }) : heating
      const row = onlyChargingVersion(compareHome(createCatalogue(amberStanding()), request))
      const pair = row.consecutiveDays
      assert.ok(pair && pair.status === 'indicative')
      assert.equal(pair.solarSharer.basis, 'solar-sharer-2026-27')
      assert.equal(pair.from, '12:00')
      assert.equal(pair.until, '15:00')
      assert.equal(pair.solarSharer.dailyKWh, 24)
      assert.equal(pair.permission, 'unknown')
      assert.equal(pair.firstShortfallKWh, gap)
      assert.equal(pair.secondShortfallKWh, gap)
    })
  }

  it('respects the exact start and a grid veto even when retailer control is allowed', () => {
    const catalogue = createCatalogue(amberStanding())
    const before = compareHome(catalogue, { ...heating, at: '2026-07-01T23:59:59.999Z' })
    assert.deepEqual(before.versions, {})
    const row = onlyChargingVersion(
      compareHome(catalogue, {
        ...heating,
        at: '2026-07-02T00:00:00.000Z',
        gridCharging: 'decline',
        retailerControl: 'allow',
      }),
    )
    const pair = row.consecutiveDays
    assert.ok(pair && pair.status === 'indicative')
    assert.equal(pair.physicalInputKWh, '3.9')
    assert.equal(pair.first.firstHouseKWh, '14.1')
    assert.equal(pair.totalChargeKWh, '0')
    assert.equal(pair.firstShortfallKWh, '12')
    assert.equal(row.gridPermission, 'unknown')
  })
})

describe('Amber review boundaries', () => {
  type Offer = ReturnType<typeof amberStanding>
  // Simulate a mistaken renewal to exercise the structural checks even with
  // matching digests. The real selection must never derive its own review.
  function renewed(change: (c: Offer['electricityContract']) => void) {
    return (offer: Offer) => {
      change(offer.electricityContract)
      const digest = input(offer).capture.sha256
      offer.selection.fixedPriceSha256 = digest
      offer.selection.solarSharerSha256 = digest
    }
  }
  const changes: Record<string, (offer: Offer) => void> = {
    'withdrawn pricing review': ({ selection }) => {
      delete selection.fixedPriceSha256
    },
    'borrowed pricing review': ({ selection }) => {
      selection.fixedPriceSha256 = solarSharer('agl').selection.solarSharerSha256!
    },
    'changed terms under the original review': ({ electricityContract }) => {
      Object.assign(electricityContract, { terms: 'Charging excluded' })
    },
    'variable tariff': renewed((c) => {
      c.isFixed = false
    }),
    'contradictory variation': renewed((c) => {
      c.variation += ' Wholesale usage charges apply.'
    }),
    'missing credit': renewed((c) => {
      c.solarFeedInTariff = []
    }),
    'positive credit': renewed((c) => {
      c.solarFeedInTariff[0]!.singleTariff.rates[0]!.unitPrice = '0.01'
    }),
  }

  for (const [name, change] of Object.entries(changes)) {
    it('holds the split and fixed claims for ' + name, () => {
      const offer = amberStanding()
      change(offer)
      const row = onlyChargingVersion(compareHome(createCatalogue(offer), heating))
      assert.equal(row.facts.family, 'daily-24kWh')
      assert.equal(row.facts.fixedOffer, null)
      assert.equal(row.facts.retailer.basis, 'unresolved')
      assert.equal(row.facts.freeWindow.reviewedSolarSharer, false)
      assert.ok(row.checks.includes('meter-conflict'))
      assert.ok(row.checks.includes('fixed-price-review'))
      const { saturday } = row.datedExamples
      assert.equal(saturday.status, 'held')
      assert.equal(saturday.reason, 'unverified-pricing')
      assert.ok('physicalInputKWh' in saturday)
      assert.equal(saturday.physicalInputKWh, '3.9')
      assert.equal(saturday.assumedDailyKWh, null)
      assert.ok(!('firstChargeKWh' in saturday))
      assert.equal(row.consecutiveDays?.status, 'held')
    })
  }

  it('keeps fixed pricing but never falls back to the published block after allowance withdrawal', () => {
    const offer = amberStanding()
    delete offer.selection.solarSharerSha256
    const row = onlyChargingVersion(compareHome(createCatalogue(offer), heating))
    assert.equal(row.facts.family, 'daily-24kWh')
    assert.equal(row.facts.fixedOffer?.marketExposure, false)
    assert.equal(row.facts.freeWindow.listedBlockKWh, 24)
    assert.ok(row.checks.includes('solar-sharer-review'))
    assert.ok(!row.checks.includes('missing-volume'))
    const pair = row.consecutiveDays
    assert.ok(pair && pair.status === 'held')
    assert.equal(pair.reason, 'unverified-allowance')
    assert.equal(row.datedExamples.monday.status, 'held')
  })

  it('rejects a new revision, another Amber plan or a review attached to a different standing offer', () => {
    const offer = amberStanding()
    offer.selection.scope.lastUpdated = '2026-07-02T00:00:00Z'
    assert.throws(() => createCatalogue(offer), /Unexpected Solar Sharer review/)
    const other = amberStanding()
    other.selection.scope.planId = 'AMB9999999SRE1@EME'
    delete other.selection.solarSharerSha256
    delete other.selection.fixedPriceSha256
    assert.throws(() => createCatalogue(other), /Unreviewed daily pricing/)
    const agl = solarSharer('agl')
    agl.selection.fixedPriceSha256 = offer.selection.fixedPriceSha256!
    assert.throws(() => createCatalogue(agl), /Unexpected fixed price review/)
    assert.throws(
      () => createCatalogue({ ...amberStanding(), type: 'MARKET' }),
      /Unreviewed product/,
    )
  })

  it('cannot bypass the brand screen through the generic flat comparison', () => {
    const offer = anytime()
    const catalogue = createCatalogue(offer)
    offer.selection.scope.endpoint = 'amber'
    assert.throws(() => createCatalogue(offer), /Unreviewed product/)
    catalogue.versions[0]!.endpoint = 'amber'
    assert.throws(() => compareHome(catalogue, heating), { name: 'ZodError' })
  })

  it('requires fresh review of changed billing terms', () => {
    const offer = amberStanding()
    offer.electricityContract.billFrequency = ['P3M']
    assert.throws(() => createCatalogue(offer), /Unreviewed billing conditions/)
  })

  for (const [name, change] of [
    ['remapped meter', { meterTypes: ['Type 4'] }],
    ['missing review state', { fixedOffer: undefined }],
    ['withdrawn review paired with an active allowance', { fixedOffer: null }],
    ['different credit', { retailer: { basis: 'listed', audPerKWh: '0.01', applies: null } }],
    ['different update', { lastUpdated: '2026-07-02T00:00:00Z' }],
  ] as const) {
    it('rejects a catalogue with a ' + name, () => {
      const catalogue = createCatalogue(amberStanding())
      Object.assign(catalogue.versions[0]!, change)
      assert.throws(() => compareHome(catalogue, heating), { name: 'ZodError' })
    })
  }
})
