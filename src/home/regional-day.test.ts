import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createRequest } from '../../test/fixtures/home.ts'
import { example, request } from './day.ts'
import { ausgrid } from './regional-reviews.ts'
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
