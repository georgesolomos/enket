import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { compareHome } from '../../../src/engine.ts'
import { createCatalogue, input } from '../../fixtures/catalogue.ts'
import { createRequest } from '../../fixtures/home.ts'
import { moreTimers, seasonalStanding, timerOffer } from '../../fixtures/offers/timer.ts'
import { onlyDatedVersion } from '../../helpers/comparison.ts'

const batteryOnly = createRequest({ home: { solar: false, battery: true } })

function timerRow(result: ReturnType<typeof compareHome>) {
  const row = onlyDatedVersion(result)
  assert.equal(row.exampleKind, 'timer')
  return row
}

describe('ENGIE standing timer options', () => {
  it('keeps the three separate timed blocks out of the general-use comparison', () => {
    const catalogue = createCatalogue(
      seasonalStanding({ controlledLoad: true }),
      seasonalStanding(),
    )
    const result = compareHome(catalogue, batteryOnly)
    assert.equal(result.assumptions.localHours, false)
    const rows = Object.values(result.versions)
    assert.equal(rows.length, 2)
    for (const [id, updated, blocks] of [
      ['ENG1118352SRE2@EME', '2026-07-01T23:13:19.116Z', 0],
      ['ENG1118351SRE2@EME', '2026-07-01T23:13:19.027Z', 3],
    ] as const) {
      const row = rows.find((r) => r.facts.planId === id)
      assert.ok(row && 'datedExamples' in row && row.exampleKind === 'timer')
      assert.equal(row.facts.lastUpdated, updated)
      assert.equal(row.facts.timedControlledLoadBlocks, blocks)
      assert.equal(row.checks.includes('controlled-load'), blocks > 0)
      for (const check of [
        'smart-meter',
        'solar-sharer-opt-in',
        'grid-charging',
        'overnight-rollover',
      ])
        assert.ok(row.checks.includes(check))
      assert.equal(row.eligibility, 'needs-confirmation')
      assert.equal(row.gridPermission, 'unknown')
      assert.equal(row.winter.netAUD.status, 'held')
      assert.equal(row.annualAUD.status, 'held')
      assert.equal(row.facts.listedClock, 'AEST')
      for (const band of row.facts.listedWindows) {
        assert.equal(band.listedBlockKWh, 24)
        assert.equal(band.period, 'P1D')
        assert.equal(band.excessAUDPerKWh, '0.1787')
      }
      for (const day of row.datedExamples) {
        assert.equal(day.status, 'held')
        assert.equal(day.reason, 'conflicting-hours')
        assert.equal(day.hoursBasis, 'listed-only')
        assert.deepEqual(day.fixed.timer, { from: '11:30', until: '14:30' })
        assert.equal(day.following.usefulInputKWh, '7.55')
        assert.equal(day.fixed.usefulInputKWh, '3.9')
        for (const option of [day.following, day.fixed]) {
          assert.equal(option.houseKWh, '16.45')
          assert.equal(option.physicalInputKWh, '7.55')
          assert.equal(option.assumedDailyKWh, null)
          assert.equal(option.conditional, null)
        }
      }
    }
  })

  it('separates the two Adelaide clock changes, tariff changes and end of the regional determination', () => {
    const { datedExamples } = timerRow(
      compareHome(createCatalogue(seasonalStanding()), batteryOnly),
    )
    const early = '10:30–14:30'
    const late = '11:30–15:30'
    const reference = {
      basis: 'solar-sharer-2026-27',
      clock: 'LOCAL',
      from: '12:00',
      until: '15:00',
      minimumDailyKWh: 24,
    }
    assert.deepEqual(
      datedExamples.map((d) => [
        d.date,
        d.following?.from + '–' + d.following?.until,
        d.regionalReference,
      ]),
      [
        ['2027-01-12', late, reference],
        ['2027-04-03', late, reference],
        ['2027-04-04', early, reference],
        ['2027-04-30', early, reference],
        ['2027-05-01', late, reference],
        ['2027-06-12', late, reference],
        ['2027-07-12', late, null],
        ['2027-08-12', late, null],
        ['2027-09-30', late, null],
        ['2027-10-01', early, null],
        ['2027-10-02', early, null],
        ['2027-10-03', late, null],
      ],
    )
  })

  it('with solar, only May and August gain useful grid input from the longer timer', () => {
    const home = { solar: true, battery: true, solarKW: 10, usableKWh: 32 }
    const result = compareHome(
      createCatalogue(seasonalStanding()),
      createRequest({ home, gridCharging: 'allow' }),
    )
    const days = timerRow(result).datedExamples
    for (const day of days) {
      assert.equal(day.reason, 'conflicting-hours')
      assert.equal(day.following.permission, 'unknown')
      const extra = day.date === '2027-05-01' || day.date === '2027-08-12'
      assert.equal(day.following.usefulInputKWh, extra ? '3' : day.fixed.usefulInputKWh)
      if (extra) assert.equal(day.fixed.usefulInputKWh, '0')
    }
    assert.equal(days.find((d) => d.date === '2027-06-12')!.fixed!.usefulInputKWh, '9.396398891967')
  })

  for (const solar of [false, true]) {
    it('offers no battery refill on first visit without a battery, solar ' + solar, () => {
      const result = compareHome(
        createCatalogue(seasonalStanding()),
        createRequest({ home: { solar, battery: false } }),
      )
      const june = timerRow(result).datedExamples.find((d) => d.date === '2027-06-12')!
      assert.equal(june.reason, 'conflicting-hours')
      assert.equal(june.following.physicalInputKWh, '0')
      assert.equal(june.fixed.usefulInputKWh, '0')
      assert.equal(june.fixed.houseKWh, solar ? '2.8' : '16.45')
    })
  }

  it('declining charging removes both refills without erasing heating or the physical limit', () => {
    const result = compareHome(createCatalogue(seasonalStanding()), {
      ...batteryOnly,
      gridCharging: 'decline',
    })
    const june = timerRow(result).datedExamples.find((d) => d.date === '2027-06-12')!
    assert.equal(june.reason, 'conflicting-hours')
    for (const option of [june.following, june.fixed]) {
      assert.equal(option.gridCharging, 'decline')
      assert.equal(option.usefulInputKWh, '0')
      assert.equal(option.houseKWh, '16.45')
      assert.equal(option.physicalInputKWh, '7.55')
    }
  })
})

describe('Seasonal evidence boundaries', () => {
  it('requires a review of the exact wording even when the hours have not moved', () => {
    const offer = seasonalStanding()
    offer.electricityContract.terms += ' New eligibility condition.'
    assert.throws(() => createCatalogue(offer), /Unreviewed seasonal hours conflict/)
    const withdrawn = seasonalStanding()
    delete withdrawn.selection.conflictingHoursSha256
    assert.throws(() => createCatalogue(withdrawn), /Unreviewed seasonal hours conflict/)
  })

  for (const [label, change] of [
    [
      'same-name SRE1 pair',
      { planId: 'ENG1118353SRE1@EME', lastUpdated: '2026-06-30T14:07:36.481Z' },
    ],
    ['home business', { planId: 'ENG1118357SRE2@EME', lastUpdated: '2026-09-21T06:29:48.338Z' }],
    ['different update', { lastUpdated: '2026-07-01T23:13:19.027Z' }],
    ['changed availability', { effectiveTo: '2027-06-01T00:00:00Z' }],
    ['swapped circuit', { controlledLoad: true, timedControlledLoadBlocks: 3 }],
    ['claimed allowance', { reviewedSolarSharer: true }],
  ] as const) {
    it('rejects a substituted catalogue entry for ' + label, () => {
      const c = createCatalogue(seasonalStanding())
      Object.assign(c.versions[0]!, change)
      assert.throws(() => compareHome(c, batteryOnly), { name: 'ZodError' })
    })
  }

  for (const [label, change] of [
    [
      'a separate single rate',
      (c: Contract) => {
        c.controlledLoad![0]!.rateBlockUType = 'singleRate'
      },
    ],
    [
      'a dated circuit',
      (c: Contract) => {
        Object.assign(c.controlledLoad![1]!, { endDate: '2027-01-01' })
      },
    ],
    [
      'a home business restriction',
      (c: Contract) => {
        c.eligibility.push({ type: 'OTHER' })
      },
    ],
    [
      'a daylight gap',
      (c: Contract) => {
        c.tariffPeriod[0]!.timeOfUseRates[2]!.timeOfUse[0]!.endTime = '10:58'
      },
    ],
    [
      'a changed winter end',
      (c: Contract) => {
        c.tariffPeriod[1]!.endDate = '10-01'
      },
    ],
    [
      'a missing second rate',
      (c: Contract) => {
        c.tariffPeriod[1]!.timeOfUseRates[3]!.rates.pop()
      },
    ],
  ] as const) {
    it('a new digest alone cannot admit ' + label, () => {
      const offer = seasonalStanding({ controlledLoad: true })
      change(offer.electricityContract)
      offer.selection.conflictingHoursSha256 = input(offer).capture.sha256
      assert.throws(() => createCatalogue(offer), /Unreviewed seasonal|invalid_value|invalid_type/)
    })
  }
})

type Contract = ReturnType<typeof seasonalStanding>['electricityContract']

describe('ENGIE meter and home business variants', () => {
  const short = ['Type 4', 'Type 4a']
  const extended = [...short, 'Type 5', 'Type 6']
  for (const [id, start, meters, business, blocks] of [
    ['ENG1118353SRE1@EME', '2026-07-01', short, false, 0],
    ['ENG1118354SRE1@EME', '2026-07-01', short, false, 3],
    ['ENG1118355SRE3@EME', '2026-09-21', extended, true, 0],
    ['ENG1118356SRE3@EME', '2026-09-21', extended, true, 3],
    ['ENG1118357SRE2@EME', '2026-09-21', short, true, 0],
    ['ENG1118358SRE2@EME', '2026-09-21', short, true, 3],
  ] as const) {
    it(id + ' keeps the listed meters and access conditions with the timer', () => {
      const catalogue = createCatalogue(...moreTimers.map(timerOffer).reverse())
      const result = compareHome(catalogue, createRequest())
      const row = Object.values(result.versions).find((r) => r.facts.planId === id)
      assert.ok(row && 'datedExamples' in row && row.exampleKind === 'timer')
      assert.equal(row.facts.effectiveFrom, start + 'T00:00:00.000Z')
      assert.deepEqual(row.facts.meterTypes, meters)
      assert.equal(row.facts.timedControlledLoadBlocks, blocks)
      assert.equal(row.checks.includes('controlled-load'), !!blocks)
      assert.equal(row.checks.includes('smart-meter'), true)
      assert.equal(row.checks.includes('home-business-only'), business)
      assert.equal(row.checks.includes('residential-account'), business)
      assert.equal(row.eligibility, 'needs-confirmation')
      assert.equal(row.gridPermission, 'unknown')
      const may = row.datedExamples.find((d) => d.date === '2027-05-01')!
      assert.equal(may.reason, 'conflicting-hours')
      assert.equal(may.following.usefulInputKWh, '3')
      assert.equal(may.fixed.usefulInputKWh, '0')
      assert.equal(may.following.conditional, null)
      assert.equal(may.fixed.conditional, null)
      assert.deepEqual(result.free4.keys, [])
    })
  }
  it('cannot drop SOHO access or swap the meter list on the same date', () => {
    const offer = timerOffer(moreTimers[4])
    const catalogue = createCatalogue(offer)
    Object.assign(catalogue.versions[0]!, { meterTypes: extended })
    assert.throws(() => compareHome(catalogue, batteryOnly), { name: 'ZodError' })
    offer.electricityContract.eligibility.pop()
    offer.selection.conflictingHoursSha256 = input(offer).capture.sha256
    assert.throws(() => createCatalogue(offer), { name: 'ZodError' })
  })
})
