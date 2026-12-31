import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { compareHome } from '../../../src/engine.ts'
import { buildCatalogue } from '../../../src/ingest/catalogue.ts'
import {
  observe,
  resolveCredits,
  inspectCredit,
  creditTarget,
} from '../../../src/ingest/credits.ts'
import { hash } from '../../../src/ingest/store.ts'
import { catalogue } from '../../../src/home/catalogue.ts'
import { anytime, createCorrection, pilot, versions } from '../../fixtures/pilot.ts'
import { area } from '../../fixtures/tariff.ts'
import { at, createRequest } from '../../fixtures/home.ts'
import { input } from '../../fixtures/catalogue.ts'
import { radian } from '../../fixtures/offers/radian.ts'
import { onlyVersion } from '../../helpers/comparison.ts'

const dates = { from: '2023-07-01', through: '2024-06-30' }
const stale = { basis: 'listed', audPerKWh: '0.01', applies: dates }
const effective = { basis: 'corrected', audPerKWh: '0.01', applies: 'revision', gst: 'excluded' }
const government = [{ scheme: 'PREMIUM', audPerKWh: '0.44', applies: dates }]

describe('Listing and detail evidence at private selection', () => {
  const expiry = '2026-11-30T00:00:00Z'
  const batteryOnly = { solar: false, battery: true }

  it('a credit correction cannot carry a Free 4 annual estimate past a listing-only expiry', () => {
    const source = input(versions()[0])
    const build = () => buildCatalogue(at, [source], [createCorrection()])
    const original = onlyVersion(compareHome(build(), createRequest({ home: batteryOnly })))
    assert.equal(original.facts.effectiveTo, null)
    // 1.10 × (365 days of $1.8823 supply + 183 winter days of 7.307 kWh at $0.381).
    assert.deepEqual(original.annualAUD, { status: 'indicative', value: '1316.1560071' })

    source.capture.listing['effectiveTo'] = expiry
    assert.throws(build, /Missing detail effectiveTo/)
  })

  it('an agreed expiry holds the annual amount before the cutoff and removes the choice at it', () => {
    const source = input({ ...versions()[0], effectiveTo: expiry })
    const c = buildCatalogue(
      at,
      [source],
      [{ ...createCorrection(), targets: [creditTarget(observe(source.capture, area))] }],
    )
    const compare = (when: string) => compareHome(c, createRequest({ home: batteryOnly, at: when }))

    assert.deepEqual(compare('2026-09-30T23:59:59.999Z').versions, {})
    const first = onlyVersion(compare('2026-10-01T00:00:00Z'))
    assert.deepEqual(first.facts.retailer, effective)
    assert.deepEqual(first.annualAUD, { status: 'held', reasons: ['offer-end'] })
    assert.equal(compare('2026-11-30T10:29:59.999+10:30').free4.period, 'winter')
    assert.deepEqual(compare(expiry).versions, {})
    assert.deepEqual(compare(at).free4, { period: 'review', keys: [] })
  })

  it('rejects conflicting ends even when both would allow a December comparison', () => {
    const source = input(anytime())
    source.capture.listing['effectiveTo'] = '2027-07-01T00:00:00Z'
    assert.throws(() => buildCatalogue(at, [source], []), /Listing mismatch effectiveTo/)
  })

  it('rejects the whole selection if Radian geography differs even within the same pilot area', () => {
    const source = input(radian())
    source.capture.listing['geography'] = {
      distributors: ['SA Power Networks'],
      includedPostcodes: ['5000', '5001'],
    }
    assert.throws(
      () => buildCatalogue(at, [input(anytime()), source], []),
      /Listing mismatch geography/,
    )
  })

  for (const field of ['type', 'effectiveFrom', 'geography']) {
    it('requires ' + field + ' even when both sources omit it', () => {
      const source = input(versions()[0])
      const { capture } = source
      delete capture.listing[field]
      const response = JSON.parse(capture.raw.toString())
      delete response.data[field]
      capture.raw = Buffer.from(JSON.stringify(response))
      capture.sha256 = hash(capture.raw)
      assert.throws(
        () => buildCatalogue(at, [source], []),
        new RegExp('Missing listing and detail ' + field),
      )
    })
  }

  it('matching malformed end dates cannot become an unbounded estimate', () => {
    const source = input({ ...versions()[0], effectiveTo: '2026-11-30' })
    assert.throws(() => buildCatalogue(at, [source], []), /effectiveTo/)
  })

  it('distinguishes an empty interval from a valid expired revision across offsets', () => {
    const source = input({ ...versions()[0], effectiveTo: '2026-10-01T09:30:00+09:30' })
    assert.throws(() => buildCatalogue(at, [source], []), /Invalid effective interval/)
  })
})

describe('Retailer credit corrections and catalogue release', () => {
  it('four exact targets change applicability and price as one fact, leaving Future X untouched', () => {
    const original = pilot()
    const corrected = pilot([createCorrection()])
    assert.notEqual(corrected.catalogueId, original.catalogueId)
    assert.deepEqual(
      original.versions.map((v) => [v.planId, v.lastUpdated, v.supplyAUD, v.controlledLoad]),
      [
        ['OVO704473MRE26@EME', '2026-09-30T14:07:51.065Z', '1.8823', false],
        ['OVO704474MRE26@EME', '2026-09-30T14:07:45.942Z', '1.882', true],
        ['OVO704475MRE26@EME', '2026-09-30T14:07:42.209Z', '1.8823', false],
        ['OVO704476MRE26@EME', '2026-09-30T14:07:42.394Z', '1.8817', true],
        ['FXP1125552SRE1@EME', '2026-07-01T00:32:10.439Z', '1.63682909', false],
      ],
    )
    for (const [i, v] of original.versions.slice(0, 4).entries()) {
      assert.deepEqual(v.retailer, stale)
      assert.deepEqual(v.government, government)
      assert.deepEqual(corrected.versions[i], { ...v, retailer: effective })
    }
    assert.deepEqual(corrected.versions[4], original.versions[4])
    assert.equal(original.versions[4]?.purchases?.peak, '0.38100273')
    assert.equal(original.versions[4]?.purchases?.unit, 'assumed-KWH')
    assert.deepEqual(pilot(), original)
  })

  it('keeps the correction after reordering, decimal formatting and a new supply price', () => {
    const v = versions()[0]
    v.electricityContract.tariffPeriod[0]!.dailySupplyCharge = '2'
    v.electricityContract.solarFeedInTariff.reverse()[1]!.singleTariff.rates[0]!.unitPrice =
      '0.0100'
    const source = input(v)
    const active = [createCorrection()]
    const review = inspectCredit(observe(source.capture, area), active)
    assert.equal(review.status, 'retained')
    assert.equal(review.sha256, source.capture.sha256)
    assert.deepEqual(buildCatalogue(at, [source], active).versions[0]?.retailer, effective)
  })

  it('holds exporting days after a meter change but preserves battery-only purchases', () => {
    const v = versions()[0]
    v.electricityContract.meterTypes = ['Type 5']
    const source = input(v)
    const active = [createCorrection()]
    assert.equal(inspectCredit(observe(source.capture, area), active).status, 'held')
    const c = buildCatalogue(at, [source], active)
    const solar = onlyVersion(compareHome(c, createRequest({ home: { battery: false } })))
    assert.deepEqual(solar.annualAUD, { status: 'held', reasons: ['unsupported-retailer'] })
    assert.deepEqual(solar.facts.government, government)
    const battery = onlyVersion(compareHome(c, createRequest({ home: { solar: false } })))
    assert.equal(battery.annualAUD.status, 'indicative')
  })

  it('cannot apply a retailer correction to a government slot', () => {
    const v = versions()[0]
    v.electricityContract.solarFeedInTariff[0]!.payerType = 'GOVERNMENT'
    const o = observe(input(v).capture, area)
    assert.equal(inspectCredit(o, [createCorrection()]).status, 'held')
    assert.deepEqual(resolveCredits(o, [createCorrection()]).retailer, {
      basis: 'unresolved',
      reason: 'missing-retailer',
    })
  })

  it('refresh rebinds by payer and scheme, withdrawal replays current evidence', () => {
    const v = versions()[0]
    const slots = v.electricityContract.solarFeedInTariff
    slots.reverse()
    const retailer = slots[1]!
    retailer.singleTariff.rates[0]!.unitPrice = '0.09000001'
    retailer.startDate = '2026-10-01'
    retailer.endDate = '2027-12-31'
    const source = input(v)
    const o = observe(source.capture, area)
    assert.equal(o.credits[1]?.path, '/electricityContract/solarFeedInTariff/1')
    assert.equal(o.credits[1]?.unitPrice, '0.09000001')
    const before = structuredClone(o)
    assert.equal(inspectCredit(o, [createCorrection()]).status, 'conflict')
    assert.deepEqual(resolveCredits(o, [createCorrection()]), { retailer: effective, government })
    assert.deepEqual(o, before)
    const refreshed = buildCatalogue(at, [source], [createCorrection()])
    assert.notEqual(refreshed.versions[0]?.key, pilot().versions[0]?.key)
    const withdrawn = buildCatalogue(at, [source], [])
    assert.deepEqual(withdrawn.versions[0]?.retailer, {
      basis: 'listed',
      audPerKWh: '0.09000001',
      applies: { from: '2026-10-01', through: '2027-12-31' },
    })
    assert.deepEqual(buildCatalogue(at, [source], [createCorrection()]), refreshed)
  })

  it('absent owned fields can be supplied, absent or ambiguous slots cannot', () => {
    const v = versions()[0]
    const slots = v.electricityContract.solarFeedInTariff
    const result = () => buildCatalogue(at, [input(v)], [createCorrection()]).versions[0]!
    const r = slots[0]!
    Reflect.deleteProperty(r.singleTariff.rates[0]!, 'unitPrice')
    assert.deepEqual(buildCatalogue(at, [input(v)], []).versions[0]?.retailer, {
      ...stale,
      audPerKWh: null,
    })
    Reflect.deleteProperty(r, 'endDate')
    assert.deepEqual(result().retailer, effective)
    assert.equal(buildCatalogue(at, [input(v)], []).versions[0]?.retailer.basis, 'unresolved')
    slots.push(r)
    assert.deepEqual(result().retailer, { basis: 'unresolved', reason: 'ambiguous-retailer' })
    slots.pop()
    slots.shift()
    assert.deepEqual(result().retailer, { basis: 'unresolved', reason: 'missing-retailer' })
    assert.deepEqual(result().government, government)
    slots.push(r)
    Reflect.deleteProperty(r, 'scheme')
    assert.deepEqual(result().retailer, { basis: 'unresolved', reason: 'ambiguous-retailer' })
  })

  it('a changed export shape holds only the dependent fact', () => {
    for (const edit of ['unit', 'period', 'volume', 'timed', 'tier']) {
      const v = versions()[0]
      const r = v.electricityContract.solarFeedInTariff[0]!
      const rate = r.singleTariff.rates[0]!
      if (edit === 'unit') rate.measureUnit = 'MJ'
      if (edit === 'period') r.singleTariff.period = 'P1D'
      if (edit === 'volume') Object.assign(rate, { volume: 1 })
      if (edit === 'timed') r.tariffUType = 'timeVaryingTariffs'
      if (edit === 'tier') r.singleTariff.rates.push(rate)
      const row = buildCatalogue(at, [input(v)], [createCorrection()]).versions[0]!
      assert.deepEqual(row.retailer, { basis: 'unresolved', reason: 'unsupported-retailer' })
      assert.deepEqual(row.government, government)
      assert.equal(row.purchases?.midday, '0.00')
    }
  })

  it('a changed target never inherits a decision and overlapping writes fail in either order', () => {
    const source = input(versions()[0])
    const o = observe(source.capture, area)
    for (const drift of [
      { endpoint: 'other' },
      { postcode: '5001' },
      { distributor: 'Elsewhere' },
      { planId: 'OVO704473MRE26@VEC' },
      { lastUpdated: '2026-09-30T14:07:51.066Z' },
    ]) {
      const d = {
        ...createCorrection(),
        targets: [{ ...createCorrection().targets[0]!, ...drift }],
      }
      assert.deepEqual(resolveCredits(o, [d]).retailer, stale)
    }
    const duplicate = {
      ...createCorrection(),
      id: 'other',
      targets: [createCorrection().targets[0]!],
    }
    for (const decisions of [
      [createCorrection(), duplicate],
      [duplicate, createCorrection()],
    ]) {
      assert.throws(() => resolveCredits(o, decisions), /Overlapping/)
      assert.throws(() => buildCatalogue(at, [input(anytime())], decisions), /Overlapping/)
    }
    const changed = versions()[0]
    changed.selection.scope.lastUpdated = '2026-10-02T00:00:00Z'
    assert.deepEqual(
      buildCatalogue(at, [input(changed)], [createCorrection()]).versions[0]?.retailer,
      stale,
    )
    const commercial = { ...o, detail: { ...o.detail, customerType: 'BUSINESS' } }
    assert.equal(resolveCredits(commercial, [createCorrection()]).retailer.basis, 'unresolved')
  })

  it('match bytes, listing, geography and product before projecting an allowlist', () => {
    const { capture, selection } = input(versions()[0])
    assert.throws(() => observe({ ...capture, sha256: '0'.repeat(64) }, area), /digest/)
    assert.throws(
      () => observe({ ...capture, listing: { ...capture.listing, planId: 'other' } }, area),
      /Detail mismatch/,
    )
    assert.throws(() => observe(capture, { ...area, postcode: '5001' }), /geography/)
    const d = JSON.parse(capture.raw.toString())
    d.data.geography.excludedPostcodes = ['5000']
    const raw = Buffer.from(JSON.stringify(d))
    const listing = { ...capture.listing, geography: d.data.geography }
    assert.throws(
      () => observe({ ...capture, listing, raw, sha256: hash(raw) }, area),
      /Outside capture geography/,
    )
    assert.throws(
      () =>
        buildCatalogue(
          at,
          [
            {
              capture,
              selection: { ...selection, scope: { ...selection.scope, endpoint: 'other' } },
            },
          ],
          [],
        ),
      /Unreviewed/,
    )
    const circuit = versions()[1]
    circuit.electricityContract.controlledLoad = undefined
    assert.throws(() => buildCatalogue(at, [input(circuit)], []), /circuit/)
    const v = versions()[0]
    Object.assign(v.electricityContract, { terms: 'private-data', fees: ['private-data'] })
    const c = buildCatalogue(at, [input(v)], [createCorrection()])
    assert.doesNotMatch(
      JSON.stringify(c),
      /private-data|exercise-only|electricityContract|sha256|singleTariff|RETAILER/,
    )
    assert.throws(
      () => catalogue.parse({ ...c, versions: [...c.versions, ...c.versions] }),
      /Duplicate/,
    )
  })

  it('reject missing, overlapping or non-daily hours, tiny prices and unreviewed tiers', () => {
    for (const edit of [
      'gap',
      'interior gap',
      'overlap',
      'weekend',
      'tiny',
      'missing',
      'volume',
      'clock',
      'season',
      'boundary',
    ]) {
      const v = versions()[2]
      const period = v.electricityContract.tariffPeriod[0]!
      const free = period.timeOfUseRates.at(-1)!
      const window = free.timeOfUse[0]!
      if (edit === 'gap') window.startTime = '12:00'
      if (edit === 'interior gap') window.endTime = '13:59'
      if (edit === 'overlap') window.startTime = '10:00'
      if (edit === 'weekend') window.days = window.days.slice(0, 5)
      if (edit === 'tiny') free.rates[0]!.unitPrice = '0.00000001'
      if (edit === 'missing') free.rates = []
      if (edit === 'volume') Object.assign(free.rates[0]!, { volume: 24 })
      if (edit === 'clock') v.electricityContract.timeZone = 'AEST'
      if (edit === 'season') period.startDate = '07-02'
      if (edit === 'boundary') window.endTime = '15:00'
      const row = buildCatalogue(at, [input(v)], [createCorrection()]).versions[0]!
      assert.equal(row.purchases, null, edit)
      assert.deepEqual(row.retailer, effective)
    }
    const v = anytime()
    v.electricityContract.tariffPeriod[0]!.singleRate.rates = []
    assert.equal(buildCatalogue(at, [input(v)], []).versions[0]?.purchases, null)
  })

  it('distinguish a missing list from a malformed list, retaining an independent supply hold', () => {
    for (const malformed of [true, false]) {
      const v = versions()[0]
      const c = v.electricityContract
      const period = c.tariffPeriod[0]!
      if (malformed) {
        Object.assign(c, { solarFeedInTariff: c.solarFeedInTariff[0] })
        period.dailySupplyCharge = 'bad'
      } else {
        Reflect.deleteProperty(c, 'solarFeedInTariff')
        Reflect.deleteProperty(period, 'dailySupplyChargeType')
      }
      const row = buildCatalogue(at, [input(v)], [createCorrection()]).versions[0]!
      assert.deepEqual(row.retailer, {
        basis: 'unresolved',
        reason: malformed ? 'ambiguous-retailer' : 'missing-retailer',
      })
      assert.equal(row.supplyAUD, null)
      assert.equal(row.purchases?.peak, '0.381')
    }
  })
})

for (const create of [() => versions()[0], anytime]) {
  const family = create().selection.family
  for (const field of ['terms', 'variation']) {
    for (const wording of [
      'Electricity rates follow wholesale spot prices',
      'Electricity rates are estimates',
    ]) {
      it('holds only ' + family + ' purchases for ' + field + ' · ' + wording, () => {
        const v = create()
        Object.assign(v.electricityContract, { [field]: wording })
        const row = buildCatalogue(at, [input(v)], []).versions[0]!
        assert.equal(row.purchases, null)
        assert.equal(row.retailer.basis, 'listed')
      })
    }
  }
  for (const terms of [
    'Imports follow wholesale prices',
    'Usage price is an estimate',
    'Monthly PEA applies',
  ]) {
    it('holds only ' + family + ' imports for ' + terms, () => {
      const v = create()
      Object.assign(v.electricityContract, { terms })
      const row = buildCatalogue(at, [input(v)], []).versions[0]!
      assert.equal(row.purchases, null)
      assert.equal(row.retailer.basis, 'listed')
    })
  }
  for (const description of [
    'Wholesale export',
    'Export estimate',
    'Price efficiency adjustment',
  ]) {
    it('holds only ' + family + ' retailer exports for ' + description, () => {
      const v = create()
      Object.assign(v.electricityContract.solarFeedInTariff[0]!, { description })
      const row = buildCatalogue(at, [input(v)], []).versions[0]!
      assert.ok(row.purchases)
      assert.deepEqual(row.retailer, { basis: 'unresolved', reason: 'unsupported-retailer' })
    })
  }
}
it('checks extraction issues independently of reviewed unit and credit exceptions', () => {
  const v = anytime()
  v.electricityContract.tariffPeriod[0]!.singleRate.rates[0]!.unitPrice = '0.0000001'
  assert.equal(buildCatalogue(at, [input(v)], []).versions[0]?.purchases, null)
  const f = versions()[0]
  f.electricityContract.tariffPeriod[0]!.timeOfUseRates[0]!.timeOfUse[0]!.days.push('MON')
  Object.assign(f.electricityContract.solarFeedInTariff[0]!, { description: 'Export estimate' })
  const row = buildCatalogue(at, [input(f)], [createCorrection([f])]).versions[0]!
  assert.equal(row.purchases, null)
  assert.deepEqual(row.retailer, effective)
})

for (const [terms, purchases, credit] of [
  ['Estimated annual consumption is 5,000 kWh.', true, 'listed'],
  ['Electricity export rates are estimates.', true, 'unresolved'],
  ['Electricity rates and export rates follow spot prices.', false, 'unresolved'],
] as const) {
  it('keeps the supported parts of the catalogue for ' + terms, () => {
    const v = versions()[0]
    Object.assign(v.electricityContract, { terms })
    const row = buildCatalogue(at, [input(v)], []).versions[0]!
    assert.equal(row.purchases !== null, purchases)
    assert.equal(row.retailer.basis, credit)
  })
}
