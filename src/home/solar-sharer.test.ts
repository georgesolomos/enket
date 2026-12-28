import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { solarSharerWindow, type SolarSharerTerms } from './solar-sharer.ts'

const sa: SolarSharerTerms = { distributor: 'SA Power Networks', retailerDailyKWh: 24 }

describe('Solar Sharer daily guarantees', () => {
  it('DMO 2026–27 uses local civil hours on all five networks through both clock changes', () => {
    for (const distributor of [
      'SA Power Networks',
      'Ausgrid',
      'Endeavour Energy',
      'Essential Energy',
      'Energex',
    ] as const) {
      for (const date of [
        '2026-07-01',
        '2026-10-03',
        '2026-10-04',
        '2027-04-03',
        '2027-04-04',
        '2027-06-30',
      ]) {
        const terms = solarSharerWindow({ ...sa, distributor }, date)!
        assert.equal(terms.clock, 'LOCAL')
        assert.equal(terms.dailyKWh, 24)
        const hours = distributor === 'SA Power Networks' ? ['12:00', '15:00'] : ['11:00', '14:00']
        assert.deepEqual([terms.from, terms.until], hours)
      }
    }
  })

  it('the guarantee expires at the determination boundary and needs verified membership', () => {
    for (const date of ['2026-06-30', '2027-07-01', '2027-02-29', '2027-01-01T00:00:00Z'])
      assert.equal(solarSharerWindow(sa, date), null)
    for (const input of [
      null,
      { ...sa, distributor: 'Ergon' },
      { ...sa, distributor: 'NSW' },
      { ...sa, retailerDailyKWh: -1 },
      { ...sa, permission: true },
      { distributor: 'Energex' },
    ]) {
      assert.equal(solarSharerWindow(input as SolarSharerTerms | null, '2026-07-01'), null)
    }
  })

  it('a daily minimum preserves a larger verified benefit and supplies no excess rate', () => {
    for (const retailerDailyKWh of [null, 20, 24, 30]) {
      const terms = solarSharerWindow({ ...sa, retailerDailyKWh }, '2027-06-12')
      assert.deepEqual(terms, {
        basis: 'solar-sharer-2026-27',
        clock: 'LOCAL',
        from: '12:00',
        until: '15:00',
        minimumDailyKWh: 24,
        retailerDailyKWh,
        dailyKWh: retailerDailyKWh === 30 ? 30 : 24,
      })
    }
  })

  it('does not turn a billing-period average into a higher daily guarantee', () => {
    const averaged = { ...sa, retailerDailyKWh: null, billingPeriodAverageKWhPerDay: 30 }
    const window = solarSharerWindow(averaged, '2027-06-12')
    assert.equal(window?.dailyKWh, 24)
    assert.equal(window?.billingPeriodAverageKWhPerDay, 30)
    assert.equal(solarSharerWindow(averaged, '2027-07-01'), null)
  })
})
