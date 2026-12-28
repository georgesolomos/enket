import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { compareHome } from '../../../src/engine.ts'
import { createCatalogue } from '../../fixtures/catalogue.ts'
import { createRequest } from '../../fixtures/home.ts'
import {
  dailyFixtures,
  dailyOffer,
  freeLunch,
  marketFixtures,
  marketOffer,
} from '../../fixtures/offers/daily.ts'
import { onlyChargingVersion } from '../../helpers/comparison.ts'

const heating = createRequest({ home: { solar: false, battery: true, usableKWh: 32 } })

describe('Reviewed market noon tiers', () => {
  it('keeps the six conditional refills separate from standing guarantees and exact circuits', () => {
    const catalogue = createCatalogue(...marketFixtures.toReversed().map(marketOffer))
    const result = compareHome(catalogue, heating)
    const rows = Object.values(result.versions)
    assert.equal(rows.length, 6)
    for (const [id, endpoint, blocks, tail, credit] of [
      ['DIA1122059MRE2@EME', 'diamond', 0, '0.143915', '0.031'],
      ['DIA1122060MRE2@EME', 'diamond', 1, '0.143915', '0.031'],
      ['KOG1221648MRE1@EME', 'kogan', 0, '0.178756', '0.01'],
      ['KOG1221651MRE1@EME', 'kogan', 1, '0.178756', '0.01'],
      ['PSH1221610MRE1@EME', 'powershop', 0, '0.178756', '0.01'],
      ['PSH1221649MRE1@EME', 'powershop', 1, '0.178756', '0.01'],
    ] as const) {
      const row = rows.find((r) => r.facts.planId === id)
      assert.ok(row && 'datedExamples' in row && row.exampleKind === 'charging', id)
      const {
        facts,
        checks,
        datedExamples: { saturday },
      } = row
      assert.equal(facts.family, 'daily-24kWh')
      assert.equal(facts.endpoint, endpoint)
      assert.equal(facts.offerType, 'MARKET')
      assert.equal(facts.controlledLoadBlocks, blocks)
      assert.equal(checks.includes('controlled-load'), blocks === 1)
      assert.equal(checks.includes('daylight-opt-in'), endpoint === 'diamond')
      assert.equal(checks.includes('interval-meter'), endpoint === 'diamond')
      assert.equal(checks.includes('signup-card-or-direct-debit'), endpoint !== 'diamond')
      assert.equal(checks.includes('smart-meter'), endpoint !== 'diamond')
      assert.equal(checks.includes('excess-rate'), endpoint === 'kogan')
      assert.equal(checks.includes('greenpower'), endpoint !== 'kogan')
      for (const check of [
        'network-tariff',
        'government-eligibility',
        'feed-in-eligibility',
        'scheme-combination',
      ])
        assert.ok(checks.includes(check), check)
      assert.ok(!checks.includes('solar-sharer-opt-in'))
      assert.equal(facts.freeWindow.reviewedSolarSharer, undefined)
      assert.equal(facts.freeWindow.reviewedMarketTerms, true)
      assert.equal(facts.freeWindow.listedDailyKWh, 24)
      assert.equal(facts.freeWindow.excessAUDPerKWh, tail)
      assert.deepEqual(facts.retailer, { basis: 'listed', audPerKWh: credit, applies: null })
      assert.equal(saturday.status, 'indicative')
      assert.equal(saturday.from, '12:00')
      assert.equal(saturday.until, '15:00')
      assert.equal(saturday.firstHouseKWh, '14.1')
      assert.equal(saturday.firstChargeKWh, '3.9')
      assert.equal(saturday.assumption, 'shared-daily-house-first')
      assert.ok(!('solarSharer' in saturday))
      assert.ok(!('consecutiveDays' in row))
      assert.equal(row.eligibility, 'needs-confirmation')
      assert.equal(row.gridPermission, 'unknown')
      assert.deepEqual(row.annualAUD, { status: 'held', reasons: ['dated-window-only'] })
    }
  })

  it('admits the December pairs only from the 10th and expires Daylight at the July boundary', () => {
    const catalogue = createCatalogue(...marketFixtures.map(marketOffer))
    const count = (at: string) =>
      Object.keys(compareHome(catalogue, createRequest({ at })).versions).length
    assert.equal(count('2026-08-06T23:59:59.999Z'), 0)
    assert.equal(count('2026-08-07T00:00:00Z'), 2)
    assert.equal(count('2026-12-09T23:59:59.999Z'), 2)
    assert.equal(count('2026-12-10T00:00:00Z'), 6)
    assert.equal(count('2027-07-01T00:00:00Z'), 4)
  })

  for (const reason of [
    'withdrawn review',
    'other circuit',
    'changed terms',
    'new incentive',
    'missing tier',
    'missing excess',
  ]) {
    it('shows only physical charging after ' + reason, () => {
      const offer = marketOffer(marketFixtures[3])
      const c = offer.electricityContract
      const rates = c.tariffPeriod[0]!.timeOfUseRates[0]!.rates
      if (reason === 'withdrawn review') delete offer.selection.marketTermsSha256
      if (reason === 'other circuit') offer.selection.marketTermsSha256 = marketFixtures[2].pin
      if (reason === 'changed terms') Object.assign(c, { terms: 'Excludes grid charging.' })
      if (reason === 'new incentive') c.incentives = [{ description: 'Starts at 11am.' }]
      if (reason === 'missing tier') Reflect.deleteProperty(rates[0]!, 'volume')
      if (reason === 'missing excess') rates.pop()
      const row = onlyChargingVersion(compareHome(createCatalogue(offer), heating))
      const { monday } = row.datedExamples
      assert.equal(monday.status, 'held')
      assert.equal(
        monday.reason,
        reason === 'missing tier'
          ? 'missing-volume'
          : reason === 'missing excess'
            ? 'missing-excess-price'
            : 'unverified-market-terms',
      )
      assert.ok(row.checks.includes('market-terms-review'))
      assert.equal(monday.physicalInputKWh, '3.9')
      assert.equal(monday.assumedDailyKWh, null)
      assert.ok(!('firstChargeKWh' in monday))
      assert.equal(row.checks.includes('missing-volume'), reason === 'missing tier')
      assert.equal(row.checks.includes('missing-excess-price'), reason === 'missing excess')
    })
  }

  it('rejects crossed reviews even for the same retailer and hours', () => {
    const standing = dailyOffer(dailyFixtures.powershopGeneral)
    const market = marketOffer(marketFixtures[4])
    market.selection.solarSharerSha256 = dailyFixtures.diamondGeneral.solarSharerSha256
    assert.throws(() => createCatalogue(market), /Unexpected Solar Sharer review/)
    standing.selection.marketTermsSha256 = marketFixtures[4].pin
    assert.throws(() => createCatalogue(standing), /Unexpected market review/)
    const conflict = freeLunch()
    conflict.selection.marketTermsSha256 = marketFixtures[4].pin
    assert.throws(() => createCatalogue(conflict), /Unexpected market review/)
  })

  it('rejects an invented standing guarantee or conflicting incentive in the worker', () => {
    const catalogue = createCatalogue(marketOffer(marketFixtures[4]))
    const v = catalogue.versions[0]!
    assert.equal(v.family, 'daily-24kWh')
    for (const change of [
      { reviewedSolarSharer: true },
      { reviewedMarketTerms: false },
      {
        assumption: null,
        hoursHold: { reason: 'conflicting-hours', incentiveFrom: '11:00', incentiveUntil: '14:00' },
      },
      { hoursHold: { reason: 'unverified-hours' } },
    ] as const)
      assert.throws(
        () =>
          compareHome(
            { ...catalogue, versions: [{ ...v, freeWindow: { ...v.freeWindow, ...change } }] },
            heating,
          ),
        /Invalid input/,
      )
  })
})
