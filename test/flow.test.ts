import assert from 'node:assert/strict'
import test from 'node:test'
import { compareHome, type HomeRequest } from '../src/engine.ts'
import { cappedRefill } from '../src/home/adjusted.ts'
import { eveningSale } from '../src/home/sales.ts'
import { aud, kWh } from '../src/home/day.ts'
import { buildCatalogue } from '../src/ingest/catalogue.ts'
import { at, input, pilot, correction, versions, anytime } from './home-fixture.ts'
import { flowCatalogue, fourFree, flowVersions } from './flow-fixture.ts'

const home = { postcode: '5000', solar: true, battery: true }
const maximise = { at, home, strategy: 'maximise-earnings' } as const
function row(q: HomeRequest = maximise, v = fourFree()) {
  const c = flowCatalogue(v)
  return compareHome(c, q).versions[c.versions[0]!.key]!
}

test('4Free keeps the possible evening credit without pricing adjusted purchases', () => {
  const r = row()
  // Even the least sunny summer month has 46.6 kWh. After 4 kWh of direct
  // use, storage above reserve limits delivery to (32 - 2) × .95 minus 12.
  const sold = (32 - 2) * 0.95 - 12
  assert.equal(r.summer.storedSolarKWh, String(sold))
  assert.equal(r.summer.eveningCreditAUD?.status, 'indicative')
  assert.equal(r.summer.eveningCreditAUD.value, String(15 * 0.2 + (sold - 15) * 0.05))
  assert.equal(r.summer.creditAUD, '3.075')
  assert.equal(r.summer.purchasesAUD, null)
  assert.deepEqual(r.summer.netAUD, { status: 'held', reasons: ['adjusted-imports'] })
  assert.equal(r.annualAUD.status, 'held')
})

test('hourly cap binds despite unused volume in the other three hours', () => {
  const empty = { house: 0n, room: 0n }
  for (const room of [5999n, 6000n, 6001n]) {
    const hours = [empty, { house: 2000n, room }, empty, empty]
    assert.deepEqual(cappedRefill(hours, 32000n, 8000n, 32000n), {
      freeHouse: 2000n,
      freeCharge: room > 6000n ? 6000n : room,
    })
  }
  assert.deepEqual(cappedRefill([{ house: 8001n, room: 0n }], 0n, 8000n, 32000n), {
    hold: 'unknown-excess',
  })
  assert.deepEqual(cappedRefill([{ house: 8000n, room: 1n }], 1n, 8000n, 32000n), {
    freeHouse: 8000n,
    freeCharge: 0n,
  })
})

test('total cap binds independently with a looser synthetic hourly cap, house first', () => {
  // Four × eight cannot exceed 32. Relax just the hourly constraint.
  const hours = Array(4).fill({ house: 2000n, room: 7000n })
  for (const needed of [23999n, 24000n, 24001n]) {
    assert.deepEqual(cappedRefill(hours, needed, 10000n, 32000n), {
      freeHouse: 8000n,
      freeCharge: needed > 24000n ? 24000n : needed,
    })
  }
  const full = Array(4).fill({ house: 8000n, room: 1n })
  assert.deepEqual(cappedRefill(full, 1n, 10000n, 32000n), { freeHouse: 32000n, freeCharge: 0n })
  assert.deepEqual(cappedRefill(full, 1n, 10000n, 31999n), { hold: 'unknown-excess' })
  assert.deepEqual(cappedRefill(hours, 1n, 0n, 32000n), { hold: 'unknown-excess' })
  assert.deepEqual(cappedRefill([{ house: 0n, room: 1n }], 1n, 8000n, 0n), {
    freeHouse: 0n,
    freeCharge: 0n,
  })
})

test('daily export block one Wh either side, with no stacking or purchase uplift', () => {
  const tiers = {
    from: '17:30',
    until: '21:30',
    firstKWh: 15,
    firstAUDPerKWh: '0.20',
    tailAUDPerKWh: '0.05',
    dailyOrder: 'volume-first',
  } as const
  for (const [wh, expected] of [
    [14999n, '2.9998'],
    [15000n, '3'],
    [15001n, '3.00005'],
  ] as const) {
    const sold = (wh * kWh) / 1000n
    const sale = eveningSale(sold, tiers)
    assert.ok('credit' in sale)
    assert.equal(sale.sold, sold)
    assert.equal(aud(sale.credit), expected)
  }
})

function near(actual: string | null, expected: number) {
  assert.notEqual(actual, null)
  assert.ok(Math.abs(Number(actual) - expected) < 1e-10, actual + ' vs ' + expected)
}

test('solar after losses, reserve and the shared inverter bound the sale independently of grid charging', () => {
  const max = row()
  const balanced = row({ at, home })
  assert.equal(balanced.summer.storedSolarKWh, '8.25')
  assert.equal(balanced.summer.creditAUD, '1.65')
  assert.equal(balanced.summer.availableStoredSolarKWh, '16.5')
  assert.equal(balanced.summer.deliveredKWh, '12')
  const summer = (31 * 49.5 + 30 * 56.9 + 31 * 64.1 + 31 * 63.1 + 28 * 58 + 31 * 46.6) / 182
  near(max.summer.directSolarKWh, summer - 4 - (12 + 16.5) / 0.95 ** 2)
  near(balanced.summer.directSolarKWh, summer - 4 - (12 + 8.25) / 0.95 ** 2)
  const large = row({ ...maximise, home: { ...home, solarKW: 100, usableKWh: 100 } })
  assert.equal(large.summer.storedSolarKWh, '26') // 8 + 8 + 10
  const small = row({ ...maximise, home: { ...home, usableKWh: 2 } })
  assert.equal(small.summer.storedSolarKWh, '0')
  const cloudy = row({ ...maximise, home: { ...home, solarKW: 0.01 } })
  assert.equal(cloudy.summer.storedSolarKWh, '0')
  assert.equal(cloudy.winter.storedSolarKWh, '0')
  assert.ok(Number(cloudy.winter.freeChargeKWh) > 0)
  assert.deepEqual(row({ ...maximise, gridCharging: 'decline' }).summer, max.summer)
  assert.equal(row({ ...maximise, storedSales: 'allow' }).storedExportPermission, 'unknown')
  for (const q of [
    { ...maximise, storedSales: 'decline' },
    { ...maximise, strategy: 'set-and-forget' },
  ] as const) {
    const r = row(q)
    assert.equal(r.summer.availableStoredSolarKWh, '16.5')
    assert.equal(r.summer.storedSolarKWh, '0')
    assert.equal(r.summer.creditAUD, '0')
    near(r.summer.directSolarKWh, summer - 4 - 12 / 0.95 ** 2)
    assert.equal(r.winter.freeChargeKWh, max.winter.freeChargeKWh)
  }
})

test('winter heating, refill and sales use each monthly day before weighting', () => {
  const w = row().winter
  // May and August have surplus PV in the window, so no simultaneous refill.
  // In June and July only the two morning hours have spare PV.
  near(w.freeHouseKWh, (30 * 4 * 0.8 + 31 * 4 * 0.4) / 183)
  near(w.freeChargeKWh, (30 * (12 / 0.95 ** 2 - 3.9) + 31 * (12 / 0.95 ** 2 - 4.3)) / 183)
  const sold = (30 * (14.9 * 0.95 ** 2 - 12) + 30 * (20.5 * 0.95 ** 2 - 12)) / 183
  near(w.storedSolarKWh, sold)
  near(w.creditAUD, sold * 0.2)
  assert.equal(w.paidChargeKWh, null)
  const veto = row({ ...maximise, gridCharging: 'decline' }).winter
  assert.equal(veto.freeHouseKWh, w.freeHouseKWh)
  assert.equal(veto.freeChargeKWh, '0')
  assert.equal(veto.creditAUD, w.creditAUD)
  // At 6 kW only some summer months cross 15. Tiering the mean
  // would overstate the credit. No clipping at this array size.
  const mixed = row({ ...maximise, home: { ...home, solarKW: 6 } }).summer
  const daily = (sun: number) => {
    const sale = Math.min(16.5, (sun * 6 - 4) * 0.95 ** 2 - 12)
    return sale > 15 ? 3 + (sale - 15) * 0.05 : sale * 0.2
  }
  near(
    mixed.creditAUD,
    (31 * daily(4.95) +
      30 * daily(5.69) +
      31 * daily(6.41) +
      31 * daily(6.31) +
      28 * daily(5.8) +
      31 * daily(4.66)) /
      182,
  )
})

test('Flow facts remain visible to excluded homes, without an action or price', () => {
  for (const [solar, battery, reasons] of [
    [false, true, ['requires-solar']],
    [true, false, ['requires-battery']],
    [false, false, ['requires-solar', 'requires-battery']],
  ] as const) {
    const r = row({ at, home: { ...home, solar, battery } })
    assert.equal(r.eligibility, 'excluded')
    assert.deepEqual(r.exclusions, reasons)
    assert.equal(r.facts.retailer.basis, 'timed')
    assert.equal(r.summer.storedSolarKWh, null)
    assert.equal(r.summer.creditAUD, null)
    assert.equal(r.winter.freeChargeKWh, null)
    assert.equal(r.annualAUD.status, 'held')
  }
})

test('mixed catalogue preserves all five earlier rows and compares both Happy Hour tariffs', () => {
  const c = buildCatalogue(at, [...versions(), anytime(), ...flowVersions()].map(input), [
    correction,
  ])
  const baseline = compareHome(pilot([correction]), maximise)
  const r = compareHome(c, maximise)
  assert.equal(r.version, 10)
  assert.equal(Object.keys(r.versions).length, 8)
  assert.deepEqual(r.free4, baseline.free4)
  for (const [k, v] of Object.entries(baseline.versions)) assert.deepEqual(r.versions[k], v)
  for (const [index, v] of c.versions.slice(5).entries()) {
    assert.ok('importBasis' in v)
    const plan = r.versions[v.key]!
    assert.equal(v.usage, index === 2 ? 'SINGLE_RATE' : 'TIME_OF_USE')
    assert.equal(v.purchases, null)
    assert.equal(v.importBasis, 'adjusted')
    assert.equal(v.supplyAUD, index ? '2.275208' : '2.27520775')
    assert.equal(plan.eligibility, 'needs-confirmation')
    assert.ok(plan.checks.includes('smart-meter') && plan.checks.includes('direct-debit'))
    assert.equal(plan.gridPermission, 'unknown')
    assert.equal(plan.storedExportPermission, 'unknown')
    assert.equal(plan.summer.storedSolarKWh, '16.5')
    assert.deepEqual(plan.summer.eveningCreditAUD, {
      status: 'indicative',
      value: index ? String(15 * 0.35 + 1.5 * 0.1) : '3.075',
      assumptions: ['eligible-stored-solar', 'daily-tiers'],
    })
    assert.equal(plan.winter.freeChargeKWh, index ? '0' : '3.064373401147')
    assert.deepEqual(plan.annualAUD, { status: 'held', reasons: ['adjusted-imports', 'offer-end'] })
    assert.deepEqual(plan.winter.netAUD, { status: 'held', reasons: ['adjusted-imports'] })
    assert.equal(plan.summer.purchasesAUD, null)
    assert.equal(plan.summer.supplyAUD, index ? '2.5027288' : '2.502728525')
  }
  assert.equal(r.assumptions.storedSales, 'ask')
  assert.doesNotMatch(
    JSON.stringify(c),
    /35581818|monthly PEA|variation|electricityContract|timeVariations|exercise-only/,
  )
  assert.throws(() => compareHome(Object.assign({}, c, { schema: 'home-1' }), maximise))
  assert.throws(() => compareHome(c, Object.assign({ storedExportPermission: 'allow' }, maximise)))
})

test('missing or changed import evidence holds a used window independently of evening sales', () => {
  for (const edit of ['hourly', 'total', 'gap', 'tiny', 'basis']) {
    const v = fourFree()
    const c = v.electricityContract
    const b = c.tariffPeriod[0]!.timeOfUseRates[0]!
    if (edit === 'hourly') c.variation = 'Test monthly PEA.'
    if (edit === 'total') Reflect.deleteProperty(b.rates[0]!, 'volume')
    if (edit === 'gap') b.timeOfUse[0]!.startTime = '11:01'
    if (edit === 'tiny') b.rates[0]!.unitPrice = '0.00000001'
    if (edit === 'basis') c.variation = 'Free electricity capped at 8 kWh/hour.'
    const r = row(maximise, v)
    assert.equal(r.facts.family, 'flow-4free')
    assert.equal(r.summer.creditAUD, '3.075')
    assert.equal(r.summer.freeChargeKWh, '0')
    assert.equal(r.winter.netAUD.status, 'held')
    if (edit === 'basis') {
      assert.equal(r.facts.importBasis, 'unresolved')
      assert.deepEqual(r.winter.netAUD.reasons, ['import-terms'])
      continue
    }
    assert.equal(r.winter.freeChargeKWh, null)
    assert.equal(r.winter.freeHouseKWh, null)
    assert.equal(r.winter.creditAUD, row().winter.creditAUD)
    if (edit === 'hourly' || edit === 'total') {
      assert.deepEqual(r.facts.freeWindow, {
        from: '11:00',
        until: '15:00',
        hourlyKWh: edit === 'hourly' ? null : 8,
        totalKWh: edit === 'total' ? null : 32,
      })
      assert.deepEqual(r.winter.netAUD.reasons, ['adjusted-imports', 'missing-' + edit + '-limit'])
    } else assert.equal(r.facts.freeWindow, null)
  }
})

test('missing prices hold only dependent sales, explicit zero stops unprofitable sales', () => {
  for (const index of [0, 1, 2]) {
    const v = fourFree()
    const price = v.electricityContract.solarFeedInTariff[index]!.timeVaryingTariffs[0]!.rates[0]!
    Reflect.deleteProperty(price, 'unitPrice')
    const r = row(maximise, v)
    assert.equal(r.summer.creditAUD, null)
    assert.deepEqual(r.summer.eveningCreditAUD, {
      status: 'held',
      reasons: [['first-price', 'tail-price', 'daytime-price'][index]],
    })
    assert.equal(r.winter.freeChargeKWh, row().winter.freeChargeKWh)
    if (index === 1) {
      assert.equal(row({ at, home }, v).summer.creditAUD, '1.65')
      assert.equal(
        row({ ...maximise, home: { ...home, usableKWh: 30 } }, v).summer.creditAUD,
        '2.92',
      )
    }
    const veto = row({ ...maximise, storedSales: 'decline' }, v)
    assert.equal(veto.summer.creditAUD, index === 2 ? null : '0')
    assert.equal(veto.summer.storedSolarKWh, '0')
    price.unitPrice = '0.00'
    assert.equal(row(maximise, v).summer.creditAUD, ['0', '3', '3.075'][index])
    assert.equal(row(maximise, v).summer.storedSolarKWh, ['0', '15', '16.5'][index])
  }
})

test('overlap alone, drift, conflicting schedules and changed clocks cannot authorise a sale', () => {
  for (const edit of [
    'order',
    'duplicate',
    'dates',
    'unit',
    'weekend',
    'clock',
    'minute',
    'estimate',
  ]) {
    const v = fourFree()
    const c = v.electricityContract
    const first = c.solarFeedInTariff[0]!
    const b = first.timeVaryingTariffs[0]!
    if (edit === 'order') delete v.selection.eveningOrder
    if (edit === 'duplicate') c.solarFeedInTariff.push(first)
    if (edit === 'dates') Object.assign(first, { endDate: '2024-01-01' })
    if (edit === 'unit') b.rates[0]!.measureUnit = 'MJ'
    if (edit === 'weekend') b.timeVariations[0]!.days = ['SUN']
    if (edit === 'clock') c.timeZone = 'AEST'
    if (edit === 'minute') b.timeVariations[0]!.endTime = '21:30'
    if (edit === 'estimate') Object.assign(first, { description: 'Export estimate' })
    const r = row(maximise, v)
    assert.equal(r.summer.creditAUD, null, edit)
    assert.equal(r.summer.storedSolarKWh, null)
    assert.equal(r.summer.availableStoredSolarKWh, '16.5')
    assert.equal(r.winter.freeChargeKWh, edit === 'clock' ? null : row().winter.freeChargeKWh)
  }
  const v = fourFree()
  v.electricityContract.solarFeedInTariff.reverse()
  assert.equal(row(maximise, v).summer.creditAUD, '3.075')
  v.electricityContract.eligibility.shift()
  assert.throws(() => flowCatalogue(v), /equipment/)
})

test('incomplete Happy Hour import evidence cannot establish the absence of a free window', () => {
  for (const v of flowVersions().slice(1)) {
    Reflect.deleteProperty(v.electricityContract.tariffPeriod[0]!, 'singleRate')
    Reflect.deleteProperty(v.electricityContract.tariffPeriod[0]!, 'timeOfUseRates')
    const c = buildCatalogue(at, [input(v)], [])
    const r = compareHome(c, maximise).versions[c.versions[0]!.key]!
    assert.equal(r.winter.freeChargeKWh, null)
    assert.equal(r.summer.creditAUD, '5.4')
  }
})

test('a one-minute Happy Hour gap holds the refill conclusion even with three positive bands', () => {
  const [, tou] = flowVersions()
  const bands = tou.electricityContract.tariffPeriod[0]!.timeOfUseRates!
  bands[2]!.timeOfUse[0]!.endTime = '14:58'
  const c = buildCatalogue(at, [input(tou)], [])
  const r = compareHome(c, maximise).versions[c.versions[0]!.key]!
  assert.deepEqual(r.winter.netAUD, {
    status: 'held',
    reasons: ['adjusted-imports', 'free-window'],
  })
  assert.equal(r.winter.freeChargeKWh, null)
  assert.equal(r.summer.creditAUD, '5.4')
})
