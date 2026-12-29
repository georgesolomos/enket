import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createRequest } from '../../test/fixtures/home.ts'
import { example, request } from './day.ts'
import { ausgrid, ausnet, energex } from '../ingest/regional-reviews.ts'
import { regionalDay } from './regional-day.ts'

const settings = example(request.parse(createRequest({ home: { postcode: '2000', solar: false } })))
const [covau, globird] = ausgrid
describe('Ausgrid standing timers', () => {
  it('keeps a single local allowance through the November change and the DST rollback', () => {
    for (const date of ['2026-10-31', '2026-11-01', '2027-04-03', '2027-04-04']) {
      const day = regionalDay(covau, date, settings)
      assert.equal(day.status, 'indicative')
      assert.equal(day.charging.from, '11:00')
      assert.equal(day.charging.until, '14:00')
      assert.equal(day.charging.assumedDailyKWh, 24)
      assert.equal(day.charging.conditional?.unusedKWh, '6')
      assert.equal(day.charging.permission, 'unknown')
      assert.equal(day.listedLocal?.from, date === '2027-04-04' ? '11:00' : '12:00')
    }
  })
  it('leaves only two hours of a noon timer inside the free period', () => {
    const day = regionalDay(globird, '2027-06-12', settings)
    assert.equal(day.status, 'indicative')
    assert.equal(day.charging.conditional?.firstChargeKWh, '3.9')
    assert.equal(day.noonTimer?.conditional?.firstChargeKWh, '2.6')
    assert.equal(day.noonTimer?.houseKWh, '14.1')
  })
  it('uses Sydney June production for the 10 kW and 32 kWh example', () => {
    const day = regionalDay(
      covau,
      '2027-06-12',
      example(request.parse(createRequest({ home: { postcode: '2000' } }))),
    )
    assert.equal(day.status, 'indicative')
    assert.equal(day.charging.solarChargeKWh, '4.16')
    assert.equal(day.charging.houseKWh, '1.62')
    assert.equal(day.charging.conditional?.firstChargeKWh, '9.136398891967')
  })
  it('holds partial days and dates beyond the reviewed determination', () => {
    assert.equal(regionalDay(covau, '2026-09-09', settings).status, 'held')
    assert.equal(regionalDay(globird, '2027-06-30', settings).status, 'held')
    assert.equal(regionalDay(covau, '2027-07-01', settings).status, 'held')
  })
  for (const seasons of [[], [...covau.seasons, ...covau.seasons]]) {
    it('holds an ambiguous or absent active season among ' + seasons.length + ' records', () => {
      assert.equal(regionalDay({ ...covau, seasons }, '2027-01-15', settings).status, 'held')
    })
  }
})

describe('Victorian local entitlement and listed boundaries', () => {
  const [standing, market] = ausnet
  for (const [date, from, until] of [
    ['2027-01-12', '11:00', '15:00'],
    ['2027-04-30', '10:00', '14:00'],
    ['2027-05-01', '11:00', '14:00'],
  ] as const) {
    it('preserves the fixed listing without extending the reviewed three hours on ' + date, () => {
      const day = regionalDay(standing, date, settings)
      assert.equal(day.status, 'indicative')
      assert.deepEqual(day.listedLocal, { from, until })
      assert.equal(day.regulated.basis, 'midday-power-saver-2026-27')
      assert.equal(day.charging.from, '11:00')
      assert.equal(day.charging.until, '14:00')
      assert.equal(day.charging.assumedDailyKWh, 24)
      assert.equal(day.charging.conditional?.firstChargeKWh, '3.9')
    })
  }
  it('keeps the positive market tier and no unit, with no regulated split', () => {
    assert.equal(market.window.unitPrice, '0.000001')
    assert.equal(market.window.unit, null)
    const day = regionalDay(market, '2027-06-12', settings)
    assert.equal(day.status, 'physical-only')
    assert.equal(day.reason, 'conflicting-price')
    assert.equal(day.charging.physicalInputKWh, '3.9')
    assert.equal(day.charging.conditional, null)
  })
  it('holds a standing date outside the initial period', () => {
    assert.equal(regionalDay(standing, '2026-09-30', settings).status, 'held')
    assert.equal(regionalDay(standing, '2027-07-01', settings).status, 'held')
  })
})
it('keeps Brisbane fixed hours in summer and shows when June solar precludes grid refill', () => {
  const both = example(request.parse(createRequest({ home: { postcode: '4000' } })))
  const summer = regionalDay(energex, '2027-01-12', both)
  assert.equal(summer.status, 'indicative')
  assert.deepEqual(summer.listedLocal, { from: '11:00', until: '14:00' })
  const winter = regionalDay(energex, '2027-06-12', both)
  assert.equal(winter.status, 'indicative')
  assert.equal(winter.charging.solarChargeKWh, '7.1')
  assert.equal(winter.charging.physicalInputKWh, '0')
  assert.equal(winter.charging.conditional?.firstChargeKWh, '0')
})
