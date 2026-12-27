import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { compareHome } from '../../../src/engine.ts'
import { createCatalogue } from '../../fixtures/catalogue.ts'
import { createRequest } from '../../fixtures/home.ts'
import { evMax } from '../../fixtures/offers/evmax.ts'
import { onlyDatedVersion } from '../../helpers/comparison.ts'

function surplusVersion(result: ReturnType<typeof compareHome>) {
  const row = onlyDatedVersion(result)
  assert.equal(row.exampleKind, 'surplus')
  return row
}

describe('EVMax spare solar at 4 pm Adelaide time', () => {
  for (const [month, date, from, until, direct, gain] of [
    ['january', '2027-01-12', '16:30', '23:30', '0', '0.01805'],
    ['june', '2027-06-12', '15:30', '22:30', '0.02', '-0.00195'],
  ] as const) {
    it(month + ' changes the credit by ' + gain + ' AUD if the home waits until 8:30 pm', () => {
      const catalogue = createCatalogue(evMax())
      const result = compareHome(catalogue, createRequest({ solarMaxClock: 'LOCAL' }))
      const row = surplusVersion(result)
      const sale = row.datedExamples[month]

      assert.equal(result.assumptions.localHours, false)
      assert.equal(sale.status, 'indicative')
      assert.equal(sale.date, date)
      assert.deepEqual([sale.from, sale.until], [from, until])
      assert.equal(sale.directAt, '16:00')
      assert.equal(sale.storedAt, '20:30')
      assert.equal(sale.directKWh, '1')
      assert.equal(sale.storedExportKWh, '0.9025')
      assert.equal(sale.directCreditAUD, direct)
      assert.equal(sale.storedCreditAUD, '0.01805')
      assert.equal(sale.shiftGainAUD, gain)
    })
  }
})

describe('EVMax access and assumptions', () => {
  it('keeps the listed schedule and unresolved rights even when willing to sell', () => {
    const offer = evMax()
    offer.electricityContract.solarFeedInTariff.reverse()
    const request = createRequest({
      storedSales: 'allow',
      strategy: 'maximise-earnings',
      gridCharging: 'decline',
    })
    const result = compareHome(createCatalogue(offer), request)
    const row = surplusVersion(result)
    assert.deepEqual(row.facts.meterTypes, ['Type 4', 'Type 4a'])
    assert.deepEqual(row.facts.retailer, {
      basis: 'timed',
      clock: 'AEST',
      period: 'P1D',
      days: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
      applies: { from: '2026-07-01', through: '2030-06-30' },
      from: '16:00',
      until: '23:00',
      audPerKWh: '0.02',
      outsideAUDPerKWh: '0.00',
    })
    assert.equal(row.eligibility, 'needs-confirmation')
    for (const check of [
      'smart-meter',
      'fixed-aest',
      'export-origin',
      'direct-solar-rights',
      'stored-solar-rights',
    ])
      assert.ok(row.checks.includes(check), check)
    assert.equal(row.directExportPermission, 'unknown')
    assert.equal(row.storedExportPermission, 'unknown')
    assert.equal(row.gridPermission, 'unknown')
    const { january } = row.datedExamples
    assert.equal(january.status, 'indicative')
    assert.equal(january.assumption, 'spare-solar-after-use-and-reserve')
    assert.equal(january.storedCreditAUD, '0.01805')
    const netAUD = { status: 'held', reasons: ['dated-window-only'] }
    assert.deepEqual(row.summer, { netAUD })
    assert.deepEqual(row.winter, { netAUD })
    assert.deepEqual(row.annualAUD, netAUD)
    assert.deepEqual(result.free4, { period: 'review', keys: [] })
    assert.doesNotMatch(
      JSON.stringify(result),
      /electricityContract|description|sha256|timeVariations/,
    )
  })

  for (const [reason, request] of [
    ['no-battery', createRequest({ home: { battery: false } })],
    ['declined', createRequest({ storedSales: 'decline', strategy: 'maximise-earnings' })],
    ['set-and-forget', createRequest({ storedSales: 'allow', strategy: 'set-and-forget' })],
    ['reserve', createRequest({ home: { usableKWh: 2.94 } })],
  ] as const) {
    it(reason + ' leaves only the direct solar credit', () => {
      const row = surplusVersion(compareHome(createCatalogue(evMax()), request))
      const { june } = row.datedExamples
      assert.equal(june.status, 'indicative')
      assert.equal(june.from, '15:30')
      assert.equal(june.directCreditAUD, '0.02')
      assert.equal(june.storedHold, reason)
      assert.equal(june.storedExportKWh, null)
      assert.equal(june.storedCreditAUD, null)
      assert.equal(june.shiftGainAUD, null)
    })
  }

  it('fits 1 kWh in a half hour at 2 kW with 0.95 kWh of storage above reserve', () => {
    const request = createRequest({ home: { solarKW: 2, inverterKW: 2, usableKWh: 2.95 } })
    const row = surplusVersion(compareHome(createCatalogue(evMax()), request))
    const { january } = row.datedExamples
    assert.equal(january.status, 'indicative')
    assert.equal(january.shiftGainAUD, '0.01805')
  })

  for (const [name, home] of [
    ['no panels', { solar: false }],
    ['small array', { solarKW: 1.99 }],
    ['small inverter', { inverterKW: 1.99 }],
  ] as const) {
    it(name + ' preserves local hours without assuming a spare kWh', () => {
      const row = surplusVersion(compareHome(createCatalogue(evMax()), createRequest({ home })))
      const { january } = row.datedExamples
      assert.equal(january.status, 'inapplicable')
      assert.equal(january.reason, name === 'no panels' ? 'no-solar' : 'power-limit')
      assert.deepEqual([january.from, january.until], ['16:30', '23:30'])
      assert.ok(!('directCreditAUD' in january || 'storedCreditAUD' in january))
    })
  }
})

describe('EVMax evidence boundaries', () => {
  it('does not substitute zero for a missing outside rate or lose the evening sale', () => {
    const offer = evMax()
    const outside = offer.electricityContract.solarFeedInTariff[1]!
    Reflect.deleteProperty(outside.timeVaryingTariffs[0]!.rates[0]!, 'unitPrice')
    const row = surplusVersion(compareHome(createCatalogue(offer), createRequest()))
    const { january, june } = row.datedExamples
    assert.equal(january.status, 'indicative')
    assert.equal(january.directCreditAUD, null)
    assert.equal(january.directHold, 'rate')
    assert.equal(january.storedCreditAUD, '0.01805')
    assert.equal(january.shiftGainAUD, null)
    assert.equal(june.status, 'indicative')
    assert.equal(june.shiftGainAUD, '-0.00195')
  })

  it('keeps the January outside zero independent of a missing evening rate', () => {
    const offer = evMax()
    const peak = offer.electricityContract.solarFeedInTariff[0]!
    Reflect.deleteProperty(peak.timeVaryingTariffs[0]!.rates[0]!, 'unitPrice')
    const row = surplusVersion(compareHome(createCatalogue(offer), createRequest()))
    const { january } = row.datedExamples
    assert.equal(january.status, 'indicative')
    assert.equal(january.directCreditAUD, '0')
    assert.equal(january.storedHold, 'rate')
    assert.equal(january.storedCreditAUD, null)
    assert.equal(january.shiftGainAUD, null)
  })

  it('retains the hours but gives neither route a fixed price for an export estimate', () => {
    const offer = evMax()
    offer.displayName = 'EVMax export estimate'
    const row = surplusVersion(compareHome(createCatalogue(offer), createRequest()))
    const { june } = row.datedExamples
    assert.equal(june.status, 'held')
    assert.equal(june.reason, 'rate')
    assert.equal(june.from, '15:30')
    assert.equal(june.directCreditAUD, null)
    assert.equal(june.storedCreditAUD, null)
    assert.equal(june.shiftGainAUD, null)
  })

  it('requires the full AEST day inside the revision, including the last minute', () => {
    const offer = evMax()
    const june = (effectiveTo: string) => {
      const row = surplusVersion(
        compareHome(createCatalogue({ ...offer, effectiveTo }), createRequest()),
      )
      return row.datedExamples.june
    }
    assert.equal(june('2027-06-12T14:00:00Z').status, 'indicative')
    assert.deepEqual(june('2027-06-12T13:59:59Z'), {
      date: '2027-06-12',
      status: 'held',
      reason: 'revision',
    })
  })

  it('requires both absolute bands including the previous overnight start', () => {
    const offer = evMax()
    for (const band of offer.electricityContract.solarFeedInTariff) {
      band.startDate = '2027-01-12'
      band.endDate = '2027-06-12'
    }
    const row = surplusVersion(compareHome(createCatalogue(offer), createRequest()))
    assert.equal(row.datedExamples.january.status, 'held')
    assert.equal(row.datedExamples.january.reason, 'retailer-applicability')
    assert.equal(row.datedExamples.june.status, 'indicative')
  })

  it('holds the sale when dates conflict or expire, without repeating an old season', () => {
    const offer = evMax()
    for (const band of offer.electricityContract.solarFeedInTariff) {
      band.endDate = '2027-06-11'
      const row = surplusVersion(compareHome(createCatalogue(offer), createRequest()))
      assert.equal(row.datedExamples.june.status, 'held')
      assert.equal(row.datedExamples.june.reason, 'retailer-applicability')
    }
  })

  it('rejects changed revision, eligibility or clock even with identical feed hours', () => {
    const offer = evMax()
    offer.selection.scope.lastUpdated = '2026-09-30T14:08:00.191Z'
    assert.throws(() => createCatalogue(offer), /Invalid input/)
    for (const change of [{ timeZone: 'LOCAL' }, { eligibility: [] }]) {
      const other = evMax()
      Object.assign(other.electricityContract, change)
      assert.throws(() => createCatalogue(other), /Unreviewed EVMax/)
    }
  })

  for (const change of ['missing Sunday', 'overnight gap', 'volume']) {
    it('rejects a changed export schedule with ' + change, () => {
      const offer = evMax()
      const block = offer.electricityContract.solarFeedInTariff[1]!.timeVaryingTariffs[0]!
      const hours = block.timeVariations[0]!
      if (change === 'missing Sunday') hours.days.pop()
      if (change === 'overnight gap') hours.endTime = '15:58'
      if (change === 'volume') Object.assign(block.rates[0]!, { volume: 1 })
      assert.throws(() => createCatalogue(offer), /Unreviewed EVMax export schedule/)
    })
  }

  it('checks the clock, meter types, hours and prices again at the worker boundary', () => {
    const catalogue = createCatalogue(evMax())
    const v = catalogue.versions[0]!
    assert.equal(v.family, 'evmax')
    for (const edit of [
      { clock: 'LOCAL' },
      { until: '22:59' },
      { audPerKWh: '0.20' },
      { applies: { from: '2026-07-01', through: '2031-06-30' } },
    ]) {
      const version = { ...v, retailer: { ...v.retailer } }
      Object.assign(version.retailer, edit)
      assert.throws(
        () => compareHome({ ...catalogue, versions: [version] }, createRequest()),
        /Invalid input/,
      )
    }
    v.meterTypes.pop()
    assert.throws(() => compareHome(catalogue, createRequest()), /Invalid input/)
  })
})
