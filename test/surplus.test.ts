import assert from 'node:assert/strict'
import test from 'node:test'
import { population } from '../audit/discovery/population.ts'
import { surplusEvidence, type ExportReview } from '../audit/sapn/surplus.ts'
import { surplusKWh } from '../src/home/surplus.ts'
import { eveningSale } from '../src/home/sales.ts'
import { aud, kWh } from '../src/home/day.ts'
import { fourFree, happyHour } from './fixtures/offers/flow.ts'
import { area, band } from './fixtures/tariff.ts'
import { input } from './fixtures/catalogue.ts'

const two = { sampleAUDPerKWh: '0.02' }
const terms = { remainingWh: 15000, firstAUDPerKWh: '0.35', tailAUDPerKWh: '0.10' }

test('the same net surplus sold now or after losses gives two independent conditional credits', () => {
  assert.deepEqual(surplusKWh('0.02', two), {
    directPermission: 'unknown',
    storedPermission: 'unknown',
    directKWh: '1',
    storedExportKWh: '0.9025',
    directCreditAUD: '0.02',
    storedCreditAUD: '0.01805',
    shiftGainAUD: '-0.00195',
  })
  assert.equal(surplusKWh('0.01805', two).shiftGainAUD, '0')
  assert.equal(surplusKWh('0.018049999999', two).shiftGainAUD, '0.000000000001')
  assert.equal(surplusKWh('0.018050000001', two).shiftGainAUD, '-0.000000000001')
  assert.equal(surplusKWh('0', two).shiftGainAUD, '0.01805')
  assert.equal(surplusKWh('0.02', { sampleAUDPerKWh: '0' }).shiftGainAUD, '-0.02')
})

test('unknowns hold only the affected route or the part of a tier actually used', () => {
  const missing = surplusKWh(null, two)
  assert.equal(missing.directCreditAUD, null)
  assert.equal(missing.storedCreditAUD, '0.01805')
  assert.equal(missing.shiftGainAUD, null)
  const direct = surplusKWh('0.02', null)
  assert.equal(direct.directCreditAUD, '0.02')
  assert.equal(direct.storedCreditAUD, null)
  assert.equal(direct.shiftGainAUD, null)
  const noTail = { ...terms, tailAUDPerKWh: null }
  assert.equal(surplusKWh('0', { ...noTail, remainingWh: 903 }).shiftGainAUD, '0.315875')
  assert.equal(surplusKWh('0', { ...noTail, remainingWh: 902 }).shiftGainAUD, null)
  const noFirst = { ...terms, firstAUDPerKWh: null }
  assert.equal(surplusKWh('0', { ...noFirst, remainingWh: 1 }).shiftGainAUD, null)
  assert.equal(surplusKWh('0', { ...noFirst, remainingWh: 0 }).shiftGainAUD, '0.09025')
  assert.throws(() => surplusKWh('0', { ...terms, remainingWh: -1 }))
  assert.throws(() => surplusKWh('0', { ...terms, remainingWh: 0.5 }))
  assert.throws(() => surplusKWh('0', { sampleAUDPerKWh: '-0.1' }))
  assert.throws(() => surplusKWh('', two))
})

test('the marginal credit equals the change in a non-stacking sale down to the last half Wh', () => {
  const tiers = {
    firstKWh: 15,
    dailyOrder: 'volume-first',
    firstAUDPerKWh: '0.35',
    tailAUDPerKWh: '0.10',
  } as const
  for (const remainingWh of [15000, 903, 902, 500, 1, 0]) {
    const prior = (BigInt(15000 - remainingWh) * kWh) / 1000n
    const before = eveningSale(prior, tiers)
    const after = eveningSale(prior + (kWh * 9025n) / 10000n, tiers)
    assert.ok('credit' in before && 'credit' in after)
    assert.equal(
      surplusKWh('0', { ...terms, remainingWh }).storedCreditAUD,
      aud(after.credit - before.credit),
    )
  }
  assert.equal(surplusKWh('0', { ...terms, remainingWh: 902 }).shiftGainAUD, '0.31575')
  assert.equal(surplusKWh('0', { ...terms, remainingWh: 500 }).shiftGainAUD, '0.21525')
})

function singleSpan(unitPrice: string, hours: string) {
  return {
    payerType: 'RETAILER',
    scheme: 'OTHER',
    tariffUType: 'timeVaryingTariffs',
    timeVaryingTariffs: [
      {
        period: 'P1Y',
        timeVariations: band(unitPrice, hours).timeOfUse,
        rates: [{ unitPrice, measureUnit: 'KWH' }],
      },
    ],
  }
}

// Independent synthetic reviews. A matching clock or name never suffices.
function fixture(product: ExportReview['product'], changes: object = {}, fields: object = {}) {
  const base = happyHour({ singleRate: false })
  const covau = product === 'evmax'
  const easy = product === 'easyev'
  const c = base.electricityContract
  const dates = covau ? { startDate: '2026-07-01', endDate: '2030-06-30' } : {}
  const pair = [
    singleSpan('0.02', '16:00-22:59'),
    singleSpan('0.00', easy ? '23:00-23:59' : '23:00-15:59'),
  ].map((b) => ({ ...b, ...dates }))
  const endpoint = covau ? 'covau' : easy ? 'globird' : 'flow-power'
  const scope = { ...base.selection.scope, endpoint, planId: 'SAMPLE@EME' }
  const { capture } = input({
    ...base,
    selection: { ...base.selection, scope },
    electricityContract: {
      ...c,
      timeZone: covau ? 'AEST' : 'LOCAL',
      solarFeedInTariff: covau || easy ? pair : c.solarFeedInTariff,
      ...changes,
    },
    ...fields,
  })
  const item = population([capture])[0]!
  const review = { product, ...scope, sha256: capture.sha256 }
  return { item, review, result: surplusEvidence(item, [review])! }
}

test('a fixed AEST sale changes the answer at 16:00 local between January and June', () => {
  const { result: r } = fixture('evmax')
  const a = r.january!,
    b = r.june!
  assert.deepEqual([a.from, a.until, b.from, b.until], ['16:30', '23:30', '15:30', '22:30'])
  assert.equal(a.gapMinutes, 0)
  assert.equal(a.at16.shiftGainAUD, '0.01805')
  assert.equal(b.at16.shiftGainAUD, '-0.00195')
  assert.equal(b.noon.shiftGainAUD, '0.01805')
  assert.equal(b.noonBasis, 'listed')
  assert.equal(a.after15000Wh, null)
})

test('a reviewed outside price example preserves the source gap and fails closed on a changed digest', () => {
  const { item, review, result: r } = fixture('easyev')
  assert.equal(r.june?.gapMinutes, 960)
  assert.equal(r.january?.noonBasis, 'all-other-times-wording')
  assert.equal(r.january?.noon.directCreditAUD, '0')
  assert.equal(r.january?.at16.shiftGainAUD, '-0.00195')
  for (const reviews of [
    [],
    [review, review],
    [{ ...review, sha256: 'a'.repeat(64) }],
    [{ ...review, distributor: area.distributor + '2' }],
  ]) {
    const check = surplusEvidence(item, reviews)!
    assert.equal(check.product, null)
    assert.equal(check.review, null)
    assert.equal(check.january, null)
    assert.equal(check.june, null)
  }
})

test('the price after earlier exports is independent of import adjustment and source order', () => {
  const bands = happyHour({ singleRate: true }).electricityContract.solarFeedInTariff
  for (const b of bands.slice(1)) b.timeVaryingTariffs[0]!.period = 'P1Y'
  const { result: r } = fixture('happy-hour', { solarFeedInTariff: bands.toReversed() })
  assert.equal(r.importBasis, 'adjusted')
  assert.equal(r.june?.overlapMinutes, 240)
  assert.equal(r.june?.at16.shiftGainAUD, '0.315875')
  assert.equal(r.june?.after14500Wh?.shiftGainAUD, '0.21525')
  assert.equal(r.june?.after15000Wh?.shiftGainAUD, '0.09025')
  assert.equal(surplusEvidence(population([input(fourFree()).capture])[0]!), null)
})

test('missing evidence, altered shapes and expiry do not silently extend the example', () => {
  const { result: r } = fixture('evmax', {}, { effectiveTo: '2027-06-12T00:00:00Z' })
  assert.ok(r.january)
  assert.equal(r.june, null)
  const bands = happyHour({ singleRate: true }).electricityContract.solarFeedInTariff
  const [first, tail, off] = bands
  for (const solarFeedInTariff of [
    [first, off],
    [first, first, off],
    [first, tail, tail],
    [first, tail, off, off],
    bands.map((b) => ({ ...b, endDate: '2025-06-30', startDate: '2024-07-01' })),
    bands.map((b) => ({ ...b, payerType: 'GOVERNMENT' })),
    bands.map((b) => ({
      ...b,
      timeVaryingTariffs: b.timeVaryingTariffs.map((t) => ({ ...t, period: 'P1Y' })),
    })),
    [first, tail, { ...off, startDate: '2027-01-12', endDate: '2028-01-12' }],
  ])
    assert.equal(fixture('happy-hour', { solarFeedInTariff }).result.january, null)
  assert.equal(fixture('evmax', { timeZone: 'LOCAL' }).result.january, null)
})

test('Plus retains the meter discrepancy and trial deadline without making a household eligible', () => {
  const bands = happyHour({ singleRate: false }).electricityContract.solarFeedInTariff
  bands[0]!.timeVaryingTariffs[0]!.rates[0]!.unitPrice = '0.40'
  const { result: r } = fixture('happy-hour-plus', {
    meterTypes: ['Type 0'],
    variation: 'Variable.',
    solarFeedInTariff: bands,
  })
  assert.deepEqual(r.meterTypes, ['Type 0'])
  assert.equal(r.importBasis, 'unresolved')
  assert.ok(r.review?.checks.some((c) => c === 'smart-meter-listed-despite-type-0'))
  assert.ok(r.review?.checks.some((c) => c === 'join-by-2026-12-31'))
  assert.equal(r.january?.at16.storedPermission, 'unknown')
  assert.equal(r.january?.at16.shiftGainAUD, '0.361')
  assert.equal(r.january?.after14500Wh?.shiftGainAUD, '0.24025')
  assert.equal(r.january?.after15000Wh?.shiftGainAUD, '0.09025')
})
