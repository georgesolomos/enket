import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { population } from '../../../audit/discovery/population.ts'
import { studyCoverage } from '../../../audit/sapn/study.ts'
import { volumeCounts, volumeEvidence, type MarketReview } from '../../../audit/sapn/volume.ts'
import { dodo } from '../../fixtures/offers/dodo.ts'
import { area, band } from '../../fixtures/tariff.ts'
import { at } from '../../fixtures/home.ts'
import { input } from '../../fixtures/catalogue.ts'

// Synthetic terms and review keys only. A new digest needs a new decision.
function fixture(
  product: 'standing' | MarketReview['product'] = 'standing',
  change: {
    bands?: object[]
    contract?: object
    end?: string
    controlled?: boolean
  } = {},
) {
  const base = dodo({ controlledLoad: change.controlled ?? false })
  const managed = product === 'set-and-forget'
  const standing = product === 'standing'
  const from = standing ? '12:00' : '11:00'
  const bands = managed
    ? [band('0', '06:00-09:59', '15:00-00:59'), band('0', '01:00-05:59'), band('0', '10:00-14:59')]
    : [
        { ...band('0.45000', '22:00-05:59'), displayName: 'Overnight' },
        {
          ...band('0.18001', '06:00-' + (standing ? '11:59' : '10:59'), '15:00-21:59'),
          displayName: 'Solar Soak',
        },
        { ...band('0', from + '-14:59'), period: 'P1Y' },
      ]
  const scope = { ...area, endpoint: 'sample', planId: product + '@EME', lastUpdated: at }
  const sample = {
    ...base,
    selection: { ...base.selection, scope },
    type: standing ? 'STANDING' : 'MARKET',
    effectiveTo: change.end,
    electricityContract: {
      ...base.electricityContract,
      timeZone: managed ? 'AEST' : 'LOCAL',
      tariffPeriod: [
        { ...base.electricityContract.tariffPeriod[0], timeOfUseRates: change.bands ?? bands },
      ],
      ...change.contract,
    },
  }
  const item = population([input(sample).capture])[0]!
  const pin = { ...scope, distributor: 'SA Power Networks' as const, sha256: item.capture.sha256 }
  const review = { ...pin, retailerDailyKWh: 24 }
  const reviews =
    product === 'standing' ? { standing: [review] } : { market: [{ ...pin, product }] }
  return { item, bands, pin, review, reviews, result: volumeEvidence(item, at, false, reviews) }
}

describe('Unlisted volumes', () => {
  it('an omitted volume can have a regulated minimum, a market allowance or a managed monthly limit', () => {
    const standing = fixture('standing', { controlled: true })
    const charge = fixture('battery-charge')
    const managed = fixture('set-and-forget')
    const result = volumeCounts(
      [standing, charge, managed].map(({ result }) => ({ volume: result })),
    )
    assert.deepEqual(result, {
      records: 3,
      multipleBands: 1,
      regulatedDaily: 1,
      marketDaily: 1,
      managedMonthly: 1,
      controlled: 1,
      excess: 1,
      physical: 2,
      conditional: 2,
    })
    assert.equal(standing.result!.daily!.basis, 'solar-sharer-2026-27')
    assert.equal(standing.result!.daily!.dailyKWh, 24)
    assert.equal(standing.result!.excess, null)
    assert.equal(standing.item.offer.interpretation.freeImport[0]!.volume, undefined)
    assert.equal(charge.result!.daily!.basis, 'battery-charge')
    assert.equal(charge.result!.daily!.dailyKWh, 28)
    assert.deepEqual(charge.result!.excess, {
      band: 'Overnight',
      path: '/electricityContract/tariffPeriod/0/timeOfUseRates/0/rates/0',
      audPerKWh: '0.45000',
    })
    assert.equal(managed.result!.zeroBands, 3)
    assert.equal(managed.result!.reason, 'monthly-allowance-and-retailer-control')
    assert.equal(managed.result!.daily, null)
    assert.equal(managed.result!.samples, null)
    assert.equal(managed.result!.excess, null)
  })

  it('with 5 kW solar an extra hour covers heating and closes the evening shortfall', () => {
    for (const product of ['standing', 'battery-charge'] as const) {
      const { solar10, solar5 } = fixture(product).result!.samples!
      const noon = product === 'standing'
      // PV supplies 1.95 kW of 4.7 kW, leaving 3.25 kW for the battery.
      // After 1.95 kWh of separate solar charging it needs 12/.95² - 1.95.
      assert.equal(solar5.from, noon ? '12:00' : '11:00')
      assert.equal(solar5.until, '15:00')
      assert.equal(solar5.houseKWh, noon ? '8.25' : '11')
      assert.equal(solar5.outsideHouseKWh, noon ? '2.75' : '0')
      assert.equal(solar5.solarChargeKWh, '1.95')
      assert.equal(solar5.physicalInputKWh, noon ? '9.75' : '13')
      assert.equal(solar5.conditional!.firstChargeKWh, noon ? '9.75' : '11.346398891967')
      assert.equal(solar5.conditional!.deliveredFromChargeKWh, noon ? '8.799375' : '10.240125')
      assert.equal(solar10.conditional!.firstChargeKWh, '9.396398891967')
      assert.equal(solar10.outsideHouseKWh, noon ? '0.8' : '0')
      for (const s of [solar5, solar10]) {
        assert.equal(s.gridCharging, 'ask')
        assert.equal(s.permission, 'unknown')
      }
    }
  })

  it('the minimum survives missing retailer terms and never caps a larger verified benefit', () => {
    const { item, review } = fixture()
    for (const retailerDailyKWh of [null, 30]) {
      const r = volumeEvidence(item, at, false, {
        standing: [{ ...review, retailerDailyKWh, excessBand: 'Solar Soak' }],
      })!
      assert.equal(r.samples!.solar5.conditional!.unusedKWh, retailerDailyKWh ? '12' : '6')
      assert.equal(r.excess!.audPerKWh, '0.18001')
    }
    assert.equal(
      volumeEvidence(item, at, false, { standing: [{ ...review, retailerDailyKWh: 0 }] })!.reason,
      'window',
    )
  })

  it('a missing, ambiguous, tiered or unitless excess price never suppresses a supported daily quantity', () => {
    const { bands } = fixture('battery-charge')
    const rate = { unitPrice: '0.34', measureUnit: 'KWH' }
    for (const change of [
      { displayName: 'Something else' },
      { rates: [{ unitPrice: '0.3' }] },
      { rates: [{ ...rate, volume: 3 }] },
      { rates: [{ ...rate, volume: 3 }, rate] },
      { rates: [{ ...rate, unitPrice: '-0.1' }] },
      { rates: [{ ...rate, unitPrice: '0.1234567890123456789' }] },
    ]) {
      const r = fixture('battery-charge', {
        bands: [{ ...bands[0], ...change }, ...bands.slice(1)],
      }).result!
      assert.equal(r.excess, null)
      assert.equal(r.daily!.dailyKWh, 28)
    }
    const duplicate = fixture('battery-charge', {
      bands: [bands[0]!, { ...bands[1], displayName: 'Overnight' }, bands[2]!],
    })
    assert.equal(duplicate.result!.excess, null)
  })

  it('standing and market reviews cannot cross classes or follow a changed response', () => {
    const { item, pin, review, reviews } = fixture('battery-charge')
    const decision = { ...pin, product: 'battery-charge' as const }
    const wrong = { ...decision, product: 'set-and-forget' as const }
    for (const attempt of [
      { standing: [review] },
      { market: [decision, wrong] },
      { market: [{ ...decision, lastUpdated: '2026-12-26T05:17:01Z' }] },
      { market: [{ ...decision, sha256: '0'.repeat(64) }] },
    ])
      assert.equal(volumeEvidence(item, at, false, attempt)!.reason, 'unreviewed')
    const s = fixture()
    assert.equal(
      volumeEvidence(s.item, at, false, { market: [{ ...s.pin, product: 'battery-charge' }] })!
        .daily,
      null,
    )
    item.capture.raw = Buffer.concat([item.capture.raw, Buffer.from(' ')])
    assert.equal(volumeEvidence(item, at, false, reviews)!.reason, 'unreviewed')
    assert.equal(
      volumeEvidence(population([item.capture])[0]!, at, false, reviews)!.reason,
      'unreviewed',
    )
  })

  it('a complete local day, circuit, price basis and matching hours are independently required', () => {
    const { item, reviews, bands } = fixture()
    assert.equal(volumeEvidence(item, at, true, reviews)!.reason, 'excluded')
    assert.equal(fixture('standing', { end: '2027-06-12T14:29:59Z' }).result!.reason, 'revision')
    assert.equal(fixture('standing', { end: '2027-06-12T14:30:00Z' }).result!.reason, null)
    assert.equal(
      fixture('standing', { contract: { pricingModel: 'TIME_OF_USE_CONT_LOAD' } }).result!.reason,
      'circuit',
    )
    assert.equal(fixture('standing', { contract: { timeZone: 'AEST' } }).result!.reason, 'clock')
    assert.equal(
      fixture('standing', { contract: { terms: 'Monthly PEA' } }).result!.reason,
      'schedule',
    )
    assert.equal(
      fixture('standing', {
        bands: [...bands.slice(0, 2), { ...bands[2], rates: [{ unitPrice: '0' }] }],
      }).result!.reason,
      'schedule',
    )
    const shorter = band('0', '12:00-14:59')
    shorter.timeOfUse[0]!.days.pop()
    assert.equal(
      fixture('standing', { bands: [...bands.slice(0, 2), shorter] }).result!.reason,
      'window',
    )
    assert.equal(
      fixture('standing', { bands: fixture('battery-charge').bands }).result!.reason,
      'window',
    )
    assert.equal(fixture('set-and-forget', { bands }).result!.reason, 'schedule')
    for (const end of ['05:58', '06:00']) {
      const night = band('0.4', '22:00-' + end)
      assert.equal(
        fixture('standing', { bands: [night, ...bands.slice(1)] }).result!.reason,
        'schedule',
      )
    }
    const missingFriday = band('0.4', '22:00-05:59')
    missingFriday.timeOfUse[0]!.days.splice(4, 1)
    assert.equal(
      fixture('standing', { bands: [missingFriday, ...bands.slice(1)] }).result!.reason,
      'schedule',
    )
  })

  it('the study keeps unreviewed windows visible, leaves listed volumes alone and grants no authority', () => {
    const r = studyCoverage(
      at,
      [fixture().item, fixture('battery-charge').item, ...population([input(dodo()).capture])],
      [],
    )
    assert.equal(r.volume.records, 2)
    assert.equal(r.volume.conditional, 0)
    assert.equal(r.withWindows.captures, 3)
    assert.equal(r.inDate.pricedBills, 0)
    assert.equal(r.inDate.confirmedPermissions, 0)
    assert.deepEqual(
      r.results.map((a) => a.volume?.reason),
      ['unreviewed', 'unreviewed', undefined],
    )
    assert.equal(r.results[0]!.freeImport[0]!.volume, null)
    assert.equal(r.results[2]!.freeImport[0]!.volume, 24)
  })
})
