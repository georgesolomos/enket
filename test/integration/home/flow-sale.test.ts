import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { compareHome } from '../../../src/engine.ts'
import { createCatalogue, input } from '../../fixtures/catalogue.ts'
import { createRequest } from '../../fixtures/home.ts'
import { flowSaleOffer, saleFixtures } from '../../fixtures/offers/flow.ts'
import { onlyDatedVersion } from '../../helpers/comparison.ts'

function saleRow(result: ReturnType<typeof compareHome>) {
  const row = onlyDatedVersion(result)
  assert.equal(row.exampleKind, 'tiered-sale')
  return row
}

describe('Flow comparisons for already spare solar', () => {
  // One kWh returns 0.9025 kWh. After 14.5 kWh the first 0.5 kWh
  // earns the premium and only the remaining 0.4025 earns the tail.
  const happy = ['0.315875', '0.21525', '0.09025']
  const plus = ['0.361', '0.24025', '0.09025']
  const four = ['0.1805', '0.120125', '0.045125']
  for (const [id, usage, ev, closed, period, credits] of [
    ['FP11199031MRE2@EME', 'SINGLE_RATE', false, true, 'P1Y', happy],
    ['FP11199034MRE2@EME', 'TIME_OF_USE', false, true, 'P1Y', happy],
    ['FP11199061MRE2@EME', 'SINGLE_RATE', true, true, 'P1D', happy],
    ['FP11199062MRE2@EME', 'TIME_OF_USE', true, true, 'P1D', happy],
    ['FP11215332MRE1@EME', 'SINGLE_RATE', false, false, 'P1Y', plus],
    ['FP11215331MRE1@EME', 'TIME_OF_USE', false, false, 'P1Y', plus],
    ['FP11199364MRE1@EME', 'TIME_OF_USE', false, false, 'P1D', four],
    ['FP11199377MRE1@EME', 'TIME_OF_USE', true, false, 'P1D', four],
  ] as const) {
    it(id + ' retains access limits and uses only the remaining daily balance', () => {
      const offer = flowSaleOffer(saleFixtures.find(([planId]) => id === planId)!)
      const result = compareHome(createCatalogue(offer), createRequest())
      const row = saleRow(result)
      const f = row.facts
      assert.equal(f.usage, usage)
      assert.equal(f.purchases, null)
      assert.equal(row.comparisonOnly, true)
      assert.equal(row.eligibility, 'needs-confirmation')
      assert.equal(row.purchasesHold, ev ? 'adjusted-imports' : 'unresolved-imports')
      assert.deepEqual(row.pilotScreen, {
        status: 'excluded',
        reason: ev ? 'market-exposure-veto' : 'meter',
      })
      assert.deepEqual(f.meterTypes, [ev ? 'Type 4' : 'Type 0'])
      assert.equal(row.checks.includes('requires-ev'), ev)
      assert.equal(row.checks.includes('closed-to-new-customers'), closed)
      assert.equal(row.checks.includes('meter-conflict'), !ev)
      assert.equal(row.storedExportPermission, 'unknown')
      assert.equal(row.directExportPermission, 'unknown')
      assert.equal(row.annualAUD.status, 'held')
      assert.deepEqual(result.free4.keys, [])
      assert.equal(f.retailer.firstPeriod, 'P1D')
      assert.equal(f.retailer.tailPeriod, period)
      assert.equal(f.retailer.outsidePeriod, period)
      for (const sample of Object.values(row.datedExamples)) {
        assert.equal(sample.status, 'indicative')
        assert.deepEqual([sample.from, sample.until], ['17:30', '21:30'])
        assert.deepEqual([sample.directAt, sample.storedAt], ['16:00', '20:30'])
        assert.deepEqual(
          sample.cases.map((c) => c.remainingWh),
          [15000, 500, 0],
        )
        assert.deepEqual(
          sample.cases.map((c) => c.shiftGainAUD),
          credits,
        )
        for (const c of sample.cases) {
          assert.equal(c.directCreditAUD, '0')
          assert.equal(c.storedExportKWh, '0.9025')
        }
      }
      if (credits === four) {
        assert.deepEqual(f.freeWindow, {
          from: '11:00',
          until: '15:00',
          hourlyKWh: 8,
          totalKWh: 32,
          hourlyCarry: false,
          status: 'unverified',
        })
        assert.ok(row.checks.includes('unverified-free-tier'))
        assert.ok(!('charging' in row.datedExamples.june))
      } else assert.equal(f.freeWindow, null)
    })
  }
  it('requires prior Plus enrolment after the trial closes and drops the listing at expiry', () => {
    const catalogue = createCatalogue(flowSaleOffer(saleFixtures[4]))
    const result = compareHome(catalogue, createRequest({ at: '2027-01-01T00:00:00Z' }))
    const row = saleRow(result)
    assert.equal(row.facts.joinBy, '2026-12-31')
    for (const check of ['prior-trial-enrolment', 'two-way-tariff', 'owner-schedules-stored-solar'])
      assert.ok(row.checks.includes(check))
    assert.deepEqual(
      compareHome(catalogue, createRequest({ at: '2027-07-31T00:00:00Z' })).versions,
      {},
    )
  })
  for (const [name, solar, battery, exclusions] of [
    ['solar only', true, false, ['requires-battery']],
    ['battery only', false, true, ['requires-solar']],
    ['neither', false, false, ['requires-solar', 'requires-battery']],
  ] as const) {
    it(name + ' cannot use the EV versions even when willing to sell', () => {
      const catalogue = createCatalogue(
        ...saleFixtures.filter((f) => f[3] === 'ev').map(flowSaleOffer),
      )
      const request = createRequest({ home: { solar, battery }, storedSales: 'allow' })
      const rows = Object.values(compareHome(catalogue, request).versions)
      assert.equal(rows.length, 3)
      for (const row of rows) {
        assert.ok('datedExamples' in row && row.exampleKind === 'tiered-sale')
        assert.equal(row.eligibility, 'excluded')
        assert.deepEqual(row.exclusions, exclusions)
        assert.ok(row.checks.includes('requires-ev'))
        assert.equal(row.datedExamples.june.status, 'inapplicable')
        assert.ok(!('cases' in row.datedExamples.june))
      }
    })
  }
  it('declining stored sales leaves only one direct zero and no assumed balance', () => {
    const catalogue = createCatalogue(flowSaleOffer(saleFixtures[7]))
    const row = saleRow(compareHome(catalogue, createRequest({ storedSales: 'decline' })))
    const { june } = row.datedExamples
    assert.equal(june.status, 'indicative')
    assert.equal(june.cases.length, 1)
    const [direct] = june.cases
    assert.equal(direct?.directCreditAUD, '0')
    assert.equal(direct?.remainingWh, null)
    assert.equal(direct?.storedHold, 'declined')
    assert.equal(direct?.storedExportKWh, null)
    assert.equal(direct?.shiftGainAUD, null)
  })
})

describe('Flow sale review boundaries', () => {
  it('retains the first sale but holds crossings without an excess price', () => {
    const offer = flowSaleOffer(saleFixtures[0])
    const feed = offer.electricityContract.solarFeedInTariff
    Reflect.deleteProperty(feed[1]!.timeVaryingTariffs[0]!.rates[0]!, 'unitPrice')
    feed.reverse()
    offer.selection.marketTermsSha256 = input(offer).capture.sha256
    const row = saleRow(compareHome(createCatalogue(offer), createRequest()))
    const { january } = row.datedExamples
    assert.equal(january.status, 'indicative')
    assert.deepEqual(
      january.cases.map((c) => c.storedCreditAUD),
      ['0.315875', null, null],
    )
    assert.equal(january.cases[1]?.storedHold, 'rate')
  })
  it('rejects withdrawn tier order, changed descriptions and an absent EV access review', () => {
    const offer = flowSaleOffer(saleFixtures[7])
    delete offer.selection.eveningOrder
    assert.throws(() => createCatalogue(offer), /Unreviewed Flow sale terms/)
    offer.selection.eveningOrder = 'volume-first'
    delete offer.selection.accessReview
    assert.throws(() => createCatalogue(offer), /Unreviewed access conditions/)
    const plus = flowSaleOffer(saleFixtures[5])
    Object.assign(plus.electricityContract.solarFeedInTariff[0]!, { description: 'Cumulative' })
    assert.throws(() => createCatalogue(plus), /Unreviewed Flow sale terms/)
  })
  it('rechecks the equipment, terms and usage before a worker can show a comparison', () => {
    const catalogue = createCatalogue(flowSaleOffer(saleFixtures[2]))
    const v = catalogue.versions[0]!
    assert.equal(v.family, 'flow-sale')
    for (const change of [
      { requires: ['solar', 'battery', 'smart-meter'] },
      { meterTypes: ['Type 0'] },
      { usage: 'TIME_OF_USE' },
      { retailer: { ...v.retailer, firstAUDPerKWh: '0.40' } },
      { importBasis: 'unresolved' },
    ]) {
      const changed = Object.assign(structuredClone(v), change)
      assert.throws(() => compareHome({ ...catalogue, versions: [changed] }, createRequest()), {
        name: 'ZodError',
      })
    }
  })
})
