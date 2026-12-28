import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { compareHome } from '../../../src/engine.ts'
import { createCatalogue, input } from '../../fixtures/catalogue.ts'
import { createRequest } from '../../fixtures/home.ts'
import { linkedFixtures, linkedOffer } from '../../fixtures/offers/linked.ts'
import { onlyDatedVersion } from '../../helpers/comparison.ts'

const [conflict, timed, single, general, controlled] = linkedFixtures
function linkedRow(result: ReturnType<typeof compareHome>) {
  const row = onlyDatedVersion(result)
  assert.equal(row.exampleKind, 'linked-sale')
  const day = row.datedExamples.june
  assert.equal(day.status, 'example')
  return { row, ...day }
}

describe('Replacing a morning solar kWh on 12 June', () => {
  for (const [fixture, id, blocks, from, allowance] of [
    [timed, 'AGL1175233MRE2@EME', 3, '12:00', 24],
    [single, 'AGL1175234MRE3@EME', 1, '12:00', 24],
    [general, 'ORI1202136MRE1@EME', 0, '11:00', 28],
    [controlled, 'ORI1202137MRE2@EME', 1, '11:00', 28],
  ] as const) {
    it(id + ' can replace a sale while meeting the same 12 kWh of home use', () => {
      const result = compareHome(createCatalogue(linkedOffer(fixture)), createRequest())
      const { row, charging, alternatives: a, spareSale, date } = linkedRow(result)
      assert.equal(row.facts.planId, id)
      assert.equal(row.facts.controlledLoadBlocks, blocks)
      assert.equal(row.checks.includes('controlled-load'), blocks !== 0)
      assert.equal(date, '2027-06-12')
      assert.equal(row.eligibility, 'needs-confirmation')
      assert.equal(row.directExportPermission, 'unknown')
      assert.equal(row.storedExportPermission, 'unknown')
      assert.equal(row.gridPermission, 'unknown')
      assert.equal(row.annualAUD.status, 'held')
      assert.equal(charging.from, from)
      assert.equal(charging.until, '15:00')
      assert.equal(charging.assumedDailyKWh, allowance)
      assert.equal(charging.conditional?.firstChargeKWh, '9.396398891967')
      // The house needs 4.7 kW less 3.9 kW PV during three or four hours.
      assert.equal(charging.conditional?.firstHouseKWh, allowance === 24 ? '2.4' : '3.2')
      assert.equal(a.status, 'indicative')
      assert.deepEqual(a.keep, {
        solarForHomeKWh: '3.9',
        gridForHomeKWh: '9.396398891967',
        shortfallKWh: '0',
      })
      for (const route of [a.direct, a.evening]) {
        assert.equal(route?.gridForHomeKWh, '10.396398891967')
        assert.equal(route?.solarForHomeKWh, '2.9')
        assert.equal(route?.deliveredToHomeKWh, '12')
      }
      assert.equal(a.direct?.directSolarKWh, '1')
      assert.equal(a.evening?.solarForSaleKWh, '1')
      assert.equal(a.evening?.storedSolarExportKWh, '0.9025')
      assert.equal(spareSale.status, 'indicative')
      if (allowance === 24) {
        assert.equal(row.facts.endpoint, 'agl')
        assert.equal(row.facts.inverterOrExportLimitKVAPerPhase, 10)
        for (const check of [
          'qualifying-generator',
          'inverter-or-export-limit-per-phase',
          'confirm-sa-hours',
        ])
          assert.ok(row.checks.includes(check))
        assert.equal(a.cases.length, 1)
        assert.equal(a.cases[0]?.directCreditAUD, '0')
        assert.equal(a.cases[0]?.shiftGainAUD, '0.135375')
      } else {
        assert.equal(row.facts.endpoint, 'origin')
        assert.equal(row.facts.freeWindow.listedBlockKWh, null)
        assert.equal(row.facts.freeWindow.period, 'P1Y')
        assert.equal(row.facts.freeWindow.namedExcess.audPerKWh, '0.4627273')
        assert.equal(row.facts.retailer.outsideAUDPerKWh, null)
        for (const check of [
          'net-metering',
          'no-government-feed-in',
          'billing-period-balance',
          'battery-export-setup',
          'conflicting-outside-rate',
          'excess-export-rate',
        ])
          assert.ok(row.checks.includes(check))
      }
    })
  }
  it('keeps the AGL sale separate from the disputed free hours on the general circuit', () => {
    const result = compareHome(createCatalogue(linkedOffer(conflict)), createRequest())
    const { row, charging, alternatives, spareSale } = linkedRow(result)
    assert.equal(row.facts.planId, 'AGL1175228MRE2@EME')
    assert.equal(row.facts.controlledLoad, false)
    assert.equal(row.facts.freeWindow.hoursHold?.productFrom, '11:00')
    assert.equal(charging.status, 'held')
    assert.equal(charging.reason, 'conflicting-hours')
    assert.equal(charging.from, '12:00')
    assert.equal(charging.physicalInputKWh, '15.6')
    assert.equal(charging.conditional, null)
    assert.equal(alternatives.reason, 'conflicting-hours')
    assert.equal(alternatives.evening, null)
    assert.deepEqual(alternatives.cases, [])
    assert.equal(spareSale.status, 'indicative')
    assert.equal(spareSale.cases[0]?.storedCreditAUD, '0.135375')
  })
  it('reverses the Origin choice after earlier exports exhaust the bill allowance', () => {
    const result = compareHome(createCatalogue(linkedOffer(general)), createRequest())
    const day = linkedRow(result)
    assert.equal(day.balance, 'billing-period-average-10kWh-per-day')
    assert.equal(day.assumedTailAUDPerKWh, '0.03')
    const { alternatives } = day
    // With 500 Wh left, 0.5 × 11c + 0.4025 × 3c = 6.7075c.
    assert.deepEqual(
      alternatives.cases.map((c) => [
        c.remainingWh,
        c.directCreditAUD,
        c.storedCreditAUD,
        c.shiftGainAUD,
      ]),
      [
        [1000, '0.02', '0.099275', '0.079275'],
        [500, '0.02', '0.067075', '0.047075'],
        [0, '0.02', '0.027075', '0.007075'],
        [1000, '0.03', '0.099275', '0.069275'],
        [500, '0.03', '0.067075', '0.037075'],
        [0, '0.03', '0.027075', '-0.002925'],
      ],
    )
  })
  it('needs the fourth hour to replace the solar sale with a 5 kW array', () => {
    const request = createRequest({ home: { solarKW: 5 } })
    const agl = linkedRow(compareHome(createCatalogue(linkedOffer(single)), request))
    assert.equal(agl.alternatives.keep?.shortfallKWh, '1.44075')
    assert.equal(agl.alternatives.reason, 'insufficient-refill')
    assert.equal(agl.alternatives.direct, null)
    assert.deepEqual(agl.alternatives.cases, [])
    const origin = linkedRow(compareHome(createCatalogue(linkedOffer(general)), request))
    assert.equal(origin.alternatives.evening?.gridForHomeKWh, '12.346398891967')
  })
  for (const [request, reason] of [
    [createRequest({ home: { usableKWh: 15 } }), 'storage-room'],
    [createRequest({ storedSales: 'decline', strategy: 'maximise-earnings' }), 'stored-sale-off'],
    [createRequest({ strategy: 'set-and-forget' }), 'stored-sale-off'],
  ] as const) {
    it(
      reason +
        ' keeps direct export without attributing any stored credit for ' +
        (request.strategy ?? '15 kWh'),
      () => {
        const { alternatives: a } = linkedRow(
          compareHome(createCatalogue(linkedOffer(timed)), request),
        )
        assert.equal(a.reason, reason)
        assert.equal(a.direct?.directSolarKWh, '1')
        assert.equal(a.evening, null)
        assert.equal(a.cases[0]?.directCreditAUD, '0')
        assert.equal(a.cases[0]?.storedCreditAUD, null)
        assert.equal(a.cases[0]?.shiftGainAUD, null)
      },
    )
  }
  for (const [name, request, refill, spare] of [
    ['grid veto', createRequest({ gridCharging: 'decline' }), '0', 'indicative'],
    ['battery only', createRequest({ home: { solar: false } }), '5.2', 'inapplicable'],
    ['solar only', createRequest({ home: { battery: false } }), '0', 'indicative'],
    ['neither', createRequest({ home: { solar: false, battery: false } }), '0', 'inapplicable'],
  ] as const) {
    it(name + ' preserves the independent Origin questions', () => {
      const {
        charging,
        alternatives: a,
        spareSale,
      } = linkedRow(compareHome(createCatalogue(linkedOffer(controlled)), request))
      assert.equal(charging.conditional?.firstChargeKWh, refill)
      assert.equal(a.status, 'held')
      assert.equal(a.reason, name === 'grid veto' ? 'grid-declined' : 'equipment')
      assert.deepEqual(a.cases, [])
      assert.equal(spareSale.status, spare)
      if (spareSale.status === 'indicative') {
        assert.equal(spareSale.cases[0]?.storedCreditAUD, name === 'grid veto' ? '0.099275' : null)
      }
    })
  }
})

describe('Linked sale evidence', () => {
  it('requires fresh review of eligibility and changed billing language', () => {
    const offer = linkedOffer(general)
    offer.electricityContract.eligibility!.pop()
    assert.throws(() => createCatalogue(offer), /Unreviewed linked market terms/)
    const other = linkedOffer(controlled)
    other.electricityContract.solarFeedInTariff[0]!.description = 'Reset every day'
    assert.throws(() => createCatalogue(other), /Unreviewed linked market terms/)
  })
  it('rejects an expired overnight credit even after a new review', () => {
    const offer = linkedOffer(timed)
    offer.electricityContract.solarFeedInTariff[1]!.endDate = '2027-06-11'
    offer.selection.marketTermsSha256 = input(offer).capture.sha256
    assert.throws(() => createCatalogue(offer), { name: 'ZodError' })
  })
  it('preserves the refill and direct zero without an AGL evening price', () => {
    const offer = linkedOffer(single)
    Reflect.deleteProperty(
      offer.electricityContract.solarFeedInTariff[0]!.timeVaryingTariffs[0]!.rates[0]!,
      'unitPrice',
    )
    offer.selection.marketTermsSha256 = input(offer).capture.sha256
    const { charging, alternatives: a } = linkedRow(
      compareHome(createCatalogue(offer), createRequest()),
    )
    assert.equal(charging.status, 'indicative')
    assert.equal(a.cases[0]?.directCreditAUD, '0')
    assert.equal(a.cases[0]?.storedHold, 'rate')
    assert.equal(a.cases[0]?.shiftGainAUD, null)
  })
})
