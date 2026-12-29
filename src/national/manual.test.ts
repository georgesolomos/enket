import { it } from 'node:test'
import assert from 'node:assert/strict'
import { at, settings } from '../../test/fixtures/national.ts'
import { manualCosts } from './manual.ts'
import { request } from './request.ts'

const manual = {
  name: 'My bill',
  postcode: '2113',
  distributor: 'Local',
  supplyAUD: '1',
  usageAUDPerKWh: '0.30',
}
const date = '2026-12-29'
it('uses flat rates unless an evening price is supplied, including GST once', () => {
  const s = settings({ solar: false, battery: false })
  const cost = (rates: typeof manual) =>
    manualCosts(rates, 'Local', s, date, Date.parse(at))!.summer.result.netAUD
  assert.deepEqual(cost(manual), { status: 'indicative', value: '5.8' })
  const evening = { ...manual, peakAUDPerKWh: '0.40' }
  assert.deepEqual(cost(evening), { status: 'indicative', value: '6.6' })
  assert.equal(manualCosts(manual, 'Other', s, date, Date.parse(at)), null)
})
it('withholds a missing export credit only where solar flows out', () => {
  const s = settings({ battery: false, solarYieldKWhPerKW: 6 })
  assert.equal(manualCosts(manual, 'Local', s, date, Date.parse(at))!.annual, null)
  const zero = manualCosts({ ...manual, directAUDPerKWh: '0' }, 'Local', s, date, Date.parse(at))!
  assert.deepEqual(zero.summer.result.netAUD, { status: 'indicative', value: '4.6' })
})
it('requires one reference and rejects unsupported prices', () => {
  const home = { postcode: '2113', solar: false, battery: false }
  for (const usageAUDPerKWh of ['0', '-2', '', 'NaN', '0.000000001'])
    assert.throws(() => request.parse({ at, home, manual: { ...manual, usageAUDPerKWh } }))
  assert.throws(() => request.parse({ at, home, manual, current: 'a'.repeat(64) }))
})
