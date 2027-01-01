import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { compareHome } from '../../../src/engine.ts'
import { createCatalogue } from '../../fixtures/catalogue.ts'
import { createRequest } from '../../fixtures/home.ts'
import { origin } from '../../fixtures/offers/origin.ts'
import { originStanding, solarSharer } from '../../fixtures/offers/solar-sharer.ts'
import { onlyChargingVersion } from '../../helpers/comparison.ts'

const heating = createRequest({ home: { solar: false, battery: true, usableKWh: 32 } })

describe('Origin Standing Solar Sharer', () => {
  it('keeps the named excess price separate from the annual zero band and daily allowance', () => {
    const catalogue = createCatalogue(originStanding())
    const before = compareHome(catalogue, createRequest({ at: '2026-09-30T23:59:59.999Z' }))
    assert.deepEqual(before.versions, {})
    const row = onlyChargingVersion(
      compareHome(catalogue, { ...heating, at: '2026-10-01T00:00:00Z' }),
    )
    const { facts, checks, consecutiveDays: pair } = row
    assert.equal(facts.family, 'daily-24kWh')
    assert.equal(facts.lastUpdated, '2026-09-30T14:06:48.574Z')
    const w = facts.freeWindow
    assert.equal(w.period, 'P1Y')
    assert.equal(w.listedDailyKWh, null)
    assert.equal(w.listedBlockKWh, undefined)
    assert.equal(w.excessAUDPerKWh, null)
    assert.deepEqual(w.namedExcess, { band: 'Solar Soak', audPerKWh: '0.17875' })
    assert.ok(!checks.includes('missing-excess-price'))
    assert.ok(checks.includes('area-availability'))
    assert.ok(checks.includes('feed-in-eligibility'))
    assert.ok(pair && pair.status === 'indicative')
    assert.equal(pair.solarSharer.dailyKWh, 24)
    assert.equal(pair.second.firstChargeKWh, '3.9')
    assert.equal(pair.totalDeliveredKWh, '7.0395')
    assert.doesNotMatch(
      JSON.stringify(row),
      /Smart or digital meter|required\.|Check local availability/,
    )
  })

  it('withdrawing the price link changes only the excess evidence, even with a smaller solar array', () => {
    const request = createRequest({ home: { solarKW: 5, usableKWh: 32 } })
    const offer = originStanding()
    const before = createCatalogue(offer)
    delete offer.selection.excessBand
    const after = createCatalogue(offer)
    assert.notEqual(before.catalogueId, after.catalogueId)
    const original = onlyChargingVersion(compareHome(before, request))
    const row = onlyChargingVersion(compareHome(after, request))
    assert.equal(row.facts.key, original.facts.key)
    assert.equal(row.facts.family, 'daily-24kWh')
    assert.equal(row.facts.freeWindow.namedExcess, null)
    assert.ok(row.checks.includes('missing-excess-price'))
    assert.deepEqual(row.datedExamples, original.datedExamples)
    assert.deepEqual(row.consecutiveDays, original.consecutiveDays)
    const pair = row.consecutiveDays
    assert.ok(pair && pair.status === 'indicative')
    assert.equal(pair.first.firstChargeKWh, '9.75')
    assert.equal(pair.secondShortfallKWh, '1.44075')
  })

  it('withholds both reviewed facts after wording changes, retaining the physical limit', () => {
    const offer = originStanding()
    Object.assign(offer.electricityContract, { terms: 'New daily terms and excess rate.' })
    const row = onlyChargingVersion(compareHome(createCatalogue(offer), heating))
    assert.equal(row.facts.family, 'daily-24kWh')
    assert.equal(row.facts.freeWindow.reviewedSolarSharer, false)
    assert.equal(row.facts.freeWindow.namedExcess, null)
    for (const check of [
      'solar-sharer-review',
      'unverified-reset',
      'missing-volume',
      'missing-excess-price',
    ])
      assert.ok(row.checks.includes(check), check)
    const { saturday } = row.datedExamples
    assert.equal(saturday.status, 'held')
    assert.ok('physicalInputKWh' in saturday)
    assert.equal(saturday.physicalInputKWh, '3.9')
    assert.ok(!('firstChargeKWh' in saturday))
  })

  for (const change of ['changed wording', 'missing review', 'extra requirement']) {
    it('rejects an unreviewed OTHER condition with ' + change, () => {
      const offer = originStanding()
      if (change === 'changed wording')
        Object.assign(offer.electricityContract.eligibility![0]!, { description: 'Members only' })
      if (change === 'missing review') delete offer.selection.accessReview
      if (change === 'extra requirement')
        offer.selection.accessReview!.additionalRequirements.push('ev')
      assert.throws(() => createCatalogue(offer), /Unreviewed access conditions/)
    })
  }

  it('keeps the access and price reviews out of unrelated products', () => {
    const standing = originStanding()
    const ovo = solarSharer('ovo')
    ovo.selection.accessReview = standing.selection.accessReview!
    assert.throws(() => createCatalogue(ovo), /Unexpected access review/)
    const earner = origin()
    earner.selection.excessBand = 'Solar Soak'
    assert.throws(() => createCatalogue(earner), /Unexpected excess band/)
  })

  it('prevents OVO from inheriting a named price through selection or the public catalogue', () => {
    const offer = solarSharer('ovo')
    const catalogue = createCatalogue(offer)
    offer.selection.excessBand = 'Solar Soak'
    assert.throws(() => createCatalogue(offer), /Unexpected excess band/)
    const v = catalogue.versions[0]!
    assert.equal(v.family, 'daily-24kWh')
    v.freeWindow.namedExcess = { band: 'Solar Soak', audPerKWh: '0.17875' }
    assert.throws(() => compareHome(catalogue, heating), /Invalid input/)
  })

  it('does not relax unit checks on the free tier to accommodate an uncertain excess rate', () => {
    const offer = originStanding()
    const noon = offer.electricityContract.tariffPeriod[0]!.timeOfUseRates[0]!
    Reflect.deleteProperty(noon.rates[0]!, 'measureUnit')
    assert.throws(() => createCatalogue(offer), /Unreviewed daily/)
  })

  it('rechecks the exact price and its review before using public facts', () => {
    const catalogue = createCatalogue(originStanding())
    const v = catalogue.versions[0]!
    assert.equal(v.family, 'daily-24kWh')
    v.freeWindow.reviewedSolarSharer = false
    assert.throws(() => compareHome(catalogue, heating), /Invalid input/)
    v.freeWindow.reviewedSolarSharer = true
    v.freeWindow.namedExcess!.audPerKWh = '0.178756'
    assert.throws(() => compareHome(catalogue, heating), /Invalid input/)
  })
})

// Each synthetic variant has its own independent daily allowance review.
// None gives sufficient evidence to release the named excess rate.
describe('Solar Soak evidence', () => {
  type Bands = ReturnType<
    typeof originStanding
  >['electricityContract']['tariffPeriod'][number]['timeOfUseRates']
  const cases: [string, string, (bands: Bands) => void][] = [
    [
      'missing label',
      '1a15c3b4ca62b1fdbf52ec1338d898c0f788dbf354c7fdc3b1dd3ced9d271d44',
      (b) => Reflect.deleteProperty(b[3]!, 'displayName'),
    ],
    [
      'ambiguous label',
      '3e2b8199ec6bedd6649b070aa542b2c89779f9061f09616362b6667551efb62a',
      (b) => Object.assign(b[1]!, { displayName: 'Solar Soak' }),
    ],
    [
      'changed price',
      'e57baccd73f93f9ed86da93f11b06fc95a291c5a8526e8af123fa47c2cb9c8ac',
      (b) => {
        b[3]!.rates[0]!.unitPrice = '0.17876'
      },
    ],
    [
      'missing unit',
      'bf6c0b315f8add7f08422f1e83d2d4167cffd44e4bb1522782b4fd244fbce236',
      (b) => Reflect.deleteProperty(b[3]!.rates[0]!, 'measureUnit'),
    ],
    [
      'tiered price',
      '26d7073344c61b3c39fa6d51ece501c88739d1df2935fb095d5a65ae0a0204ad',
      (b) => Object.assign(b[3]!.rates[0]!, { volume: 5 }),
    ],
    [
      'matching price at different hours',
      'eb8cc685cdd9038ca309c3069b29d67fac5f2a2c1c1d8170ac881562f0a4ee30',
      (b) => {
        Reflect.deleteProperty(b[3]!, 'displayName')
        Object.assign(b[2]!, { displayName: 'Solar Soak' })
        b[2]!.rates[0]!.unitPrice = '0.17875'
      },
    ],
  ]
  for (const [reason, review, change] of cases) {
    it('holds only the price for ' + reason, () => {
      const offer = originStanding()
      change(offer.electricityContract.tariffPeriod[0]!.timeOfUseRates)
      offer.selection.solarSharerSha256 = review
      const row = onlyChargingVersion(compareHome(createCatalogue(offer), heating))
      assert.equal(row.facts.family, 'daily-24kWh')
      assert.equal(row.facts.freeWindow.namedExcess, null)
      assert.ok(row.checks.includes('missing-excess-price'))
      assert.equal(row.consecutiveDays?.status, 'indicative')
      assert.equal(row.consecutiveDays.second.firstChargeKWh, '3.9')
    })
  }
})
