import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { compareHome } from '../../../src/engine.ts'
import { createCatalogue, input } from '../../fixtures/catalogue.ts'
import { createRequest } from '../../fixtures/home.ts'
import { easyEV } from '../../fixtures/offers/easyev.ts'
import { onlyDatedVersion } from '../../helpers/comparison.ts'

describe('EASYEV spare solar on both SA circuits', () => {
  for (const [controlledLoad, planId, lastUpdated] of [
    [false, 'GLO1221660MRE1@EME', '2026-11-29T14:05:28.705Z'],
    [true, 'GLO1221661MRE1@EME', '2026-11-29T14:05:28.708Z'],
  ] as const) {
    it(planId + ' pays more for direct sale at 4 pm in summer and winter', () => {
      const result = compareHome(createCatalogue(easyEV({ controlledLoad })), createRequest())
      const row = onlyDatedVersion(result)
      assert.equal(row.exampleKind, 'surplus')
      const { facts } = row
      assert.equal(facts.family, 'easyev')
      assert.equal(facts.planId, planId)
      assert.equal(facts.lastUpdated, lastUpdated)
      assert.equal(facts.effectiveFrom, '2026-11-30T00:00:00.000Z')
      assert.equal(facts.effectiveTo, null)
      assert.equal(facts.controlledLoad, controlledLoad)
      assert.equal(row.checks.includes('controlled-load'), controlledLoad)
      assert.deepEqual(facts.meterTypes, ['Type 4'])
      assert.equal(facts.purchases, null)
      assert.equal(row.eligibility, 'needs-confirmation')
      for (const check of [
        'smart-meter',
        'ev-at-home',
        'outside-hours-gap',
        'export-origin',
        'direct-solar-rights',
        'stored-solar-rights',
      ])
        assert.ok(row.checks.includes(check), check)
      assert.equal(row.directExportPermission, 'unknown')
      assert.equal(row.storedExportPermission, 'unknown')
      assert.equal(row.annualAUD.status, 'held')
      assert.equal(result.assumptions.localHours, true)
      assert.deepEqual(facts.retailer, {
        basis: 'timed',
        clock: 'LOCAL',
        period: 'P1Y',
        days: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
        applies: 'revision',
        from: '16:00',
        until: '23:00',
        audPerKWh: '0.02',
        listedOutside: { from: '23:00', until: '24:00', audPerKWh: '0.00' },
        gapMinutes: 960,
        outsideAUDPerKWh: null,
      })
      const { january, june } = row.datedExamples
      assert.equal(january.date, '2027-01-12')
      assert.equal(june.date, '2027-06-12')
      for (const sale of [january, june]) {
        assert.equal(sale.status, 'indicative')
        assert.deepEqual([sale.from, sale.until], ['16:00', '23:00'])
        assert.deepEqual([sale.directAt, sale.storedAt], ['16:00', '20:30'])
        assert.equal(sale.directCreditAUD, '0.02')
        // One spare AC kWh returns 0.95 × 0.95 kWh at the same price.
        assert.equal(sale.storedExportKWh, '0.9025')
        assert.equal(sale.storedCreditAUD, '0.01805')
        assert.equal(sale.shiftGainAUD, '-0.00195')
      }
      assert.doesNotMatch(
        JSON.stringify(result),
        /electricityContract|sha256|charging at the property/,
      )
    })
  }

  for (const [name, request, reason] of [
    ['solar only', createRequest({ home: { battery: false } }), 'no-battery'],
    ['battery only', createRequest({ home: { solar: false } }), 'no-solar'],
    ['neither', createRequest({ home: { solar: false, battery: false } }), 'no-solar'],
    [
      'stored sale veto',
      createRequest({ storedSales: 'decline', strategy: 'maximise-earnings' }),
      'declined',
    ],
  ] as const) {
    it(name + ' keeps both references visible without proposing stored sales', () => {
      const catalogue = createCatalogue(easyEV({ controlledLoad: true }), easyEV())
      const rows = Object.values(compareHome(catalogue, request).versions)
      assert.equal(rows.length, 2)
      for (const row of rows) {
        assert.ok('datedExamples' in row && row.exampleKind === 'surplus')
        assert.ok(row.checks.includes('ev-at-home'))
        const { january } = row.datedExamples
        if (reason === 'no-solar') {
          assert.equal(january.status, 'inapplicable')
          assert.equal(january.reason, reason)
          assert.ok(!('directCreditAUD' in january))
        } else {
          assert.equal(january.status, 'indicative')
          assert.equal(january.storedHold, reason)
          assert.equal(january.directCreditAUD, '0.02')
          assert.equal(january.storedCreditAUD, null)
          assert.equal(january.shiftGainAUD, null)
        }
      }
    })
  }
})

describe('EASYEV review boundaries', () => {
  it('requires a current review of the EV condition on the exact circuit', () => {
    const offer = easyEV()
    offer.electricityContract.terms += ' Existing customers only.'
    assert.throws(() => createCatalogue(offer), /Unreviewed EASYEV market terms/)
    const other = easyEV({ controlledLoad: true })
    other.selection.marketTermsSha256 = offer.selection.marketTermsSha256!
    assert.throws(() => createCatalogue(other), /Unreviewed EASYEV market terms/)
  })

  for (const change of [
    'filled gap',
    'dated tariff',
    'extra circuit',
    'export volume',
    'fixed clock',
  ]) {
    it('rejects a ' + change + ' even with a fresh review', () => {
      const offer = easyEV({ controlledLoad: true })
      const c = offer.electricityContract
      const late = c.solarFeedInTariff[1]!
      const band = late.timeVaryingTariffs[0]!
      if (change === 'filled gap') band.timeVariations[0]!.endTime = '15:59'
      if (change === 'dated tariff') Object.assign(late, { startDate: '2026-11-30' })
      if (change === 'extra circuit') c.controlledLoad!.push(c.controlledLoad![0]!)
      if (change === 'export volume') Object.assign(band.rates[0]!, { volume: 30 })
      if (change === 'fixed clock') c.timeZone = 'AEST'
      offer.selection.marketTermsSha256 = input(offer).capture.sha256
      assert.throws(
        () => createCatalogue(offer),
        /Unreviewed EASYEV (requirements|export)|Invalid input/,
      )
    })
  }

  it('cannot substitute the 11 pm zero for missing prices at either sale time', () => {
    const offer = easyEV()
    const feed = offer.electricityContract.solarFeedInTariff
    Reflect.deleteProperty(feed[0]!.timeVaryingTariffs[0]!.rates[0]!, 'unitPrice')
    offer.selection.marketTermsSha256 = input(offer).capture.sha256
    const row = onlyDatedVersion(compareHome(createCatalogue(offer), createRequest()))
    assert.equal(row.exampleKind, 'surplus')
    assert.equal(row.facts.family, 'easyev')
    assert.equal(row.facts.retailer.listedOutside.audPerKWh, '0.00')
    const { june } = row.datedExamples
    assert.equal(june.status, 'held')
    assert.equal(june.reason, 'rate')
    assert.equal(june.directCreditAUD, null)
    assert.equal(june.storedCreditAUD, null)
    assert.equal(june.shiftGainAUD, null)
  })

  it('checks the circuit, access, gap and prices again at the worker boundary', () => {
    const catalogue = createCatalogue(easyEV())
    const v = catalogue.versions[0]!
    assert.equal(v.family, 'easyev')
    for (const edit of [
      { controlledLoad: true },
      { lastUpdated: '2026-11-29T14:05:28.708Z' },
      { requires: ['smart-meter'] },
      { retailer: { ...v.retailer, gapMinutes: 0 } },
      { retailer: { ...v.retailer, audPerKWh: '0.08' } },
    ]) {
      const changed = Object.assign(structuredClone(v), edit)
      assert.throws(() => compareHome({ ...catalogue, versions: [changed] }, createRequest()), {
        name: 'ZodError',
      })
    }
  })
})
