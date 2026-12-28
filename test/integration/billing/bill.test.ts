import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { detail } from '../../../src/ingest/source.ts'
import { normalise } from '../../../src/offer.ts'
import { compileSchedule } from '../../../src/billing/schedule.ts'
import { bill } from '../../../src/billing/bill.ts'

import { source, day, terms, trace, rate } from '../../../examples/billing.ts'

const period = source.electricityContract.tariffPeriod[0]!
const feedIn = source.electricityContract.solarFeedInTariff[0]!

function offer(contract = {}, changes = {}) {
  return normalise(
    detail.parse({
      ...source,
      electricityContract: { ...source.electricityContract, ...contract },
      ...changes,
    }),
  )
}

const daily = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
function band(startTime: string, endTime: string, price: string, days = daily) {
  return { timeOfUse: [{ days, startTime, endTime }], rates: [rate(price)] }
}
function timed(...timeOfUseRates: ReturnType<typeof band>[]) {
  const { singleRate, ...base } = period
  return { ...base, rateBlockUType: 'timeOfUseRates', timeOfUseRates }
}
function exportBand(start: string, end: string, price: string) {
  const { timeOfUse, rates } = band(start, end, price)
  return { timeVariations: timeOfUse, rates }
}
const free = timed(
  band('00:00', '11:00', '0.40'),
  band('11:00', '14:00', '0.00'),
  band('14:00', '24:00', '0.40'),
)
const premium = {
  tariffUType: 'timeVaryingTariffs',
  timeVaryingTariffs: [
    exportBand('00:00', '17:00', '0.02'),
    exportBand('17:00', '21:00', '0.28'),
    exportBand('21:00', '24:00', '0.02'),
  ],
}
const empty = (length: number) => Array<number>(length).fill(0)
const hourly = (hours = 24, wh = 0) => ({
  intervalMinutes: 60,
  importWh: empty(hours).fill(wh),
  exportWh: empty(hours),
})

describe('Energy charges', () => {
  it('one Adelaide day reconciles supply, imports and one authorised export scheme', () => {
    const schedule = compileSchedule(offer(), day, terms)
    const result = bill(schedule, trace)
    // 1.10 + 2.5 × 0.32123456 − 1.25 × 0.08 = 1.8030864
    assert.deepEqual(result.blockers, [])
    assert.equal(result.supplyAUD, '1.1')
    assert.equal(result.importAUD, '0.8030864')
    assert.equal(result.exportCreditAUD, '0.1')
    assert.equal(result.totalAUD, '1.80')
    assert.equal(schedule.days.length, 1)
    assert.equal(schedule.days[0]!.date, '2026-01-12')
    assert.equal(schedule.segments[0]!.imports?.unitPrice, '0.32123456')
    assert.equal(schedule.segments[0]!.exports?.unitPrice, '0.0800')
    assert.deepEqual(JSON.parse(JSON.stringify(result)), result)
  })

  it('cannot authorise an absent export scheme with a previously valid path', () => {
    const missing = offer({ solarFeedInTariff: [] })
    const schedule = compileSchedule(missing, day, terms)
    const result = bill(schedule, trace)
    assert.equal(result.importAUD, '0.8030864')
    assert.equal(result.exportCreditAUD, null)
    assert.equal(result.totalAUD, null)
    assert.ok(
      result.blockers.some((b) => b.affects === 'exports' && b.reason.includes('confirmed scheme')),
    )
  })

  it('a missing unit or unknown entitlement blocks only dependent charges and the total', () => {
    const missing = { ...period, singleRate: { rates: [{ unitPrice: '0.32123456' }] } }
    const a = bill(compileSchedule(offer({ tariffPeriod: [missing] }), day, terms), trace)
    assert.equal(a.importAUD, null)
    assert.equal(a.supplyAUD, '1.1')
    assert.equal(a.exportCreditAUD, '0.1')
    assert.equal(a.totalAUD, null)
    assert.ok(a.blockers.some((b) => /unit/.test(b.reason)))
    const b = bill(compileSchedule(offer(), day, { ...terms, exportOption: null }), trace)
    assert.equal(b.importAUD, '0.8030864')
    assert.equal(b.exportCreditAUD, null)
    assert.equal(b.totalAUD, null)
    assert.ok(b.blockers.some((b) => b.affects === 'exports'))
  })

  it('independent free imports and premium exports split one day at all applicable boundaries', () => {
    const schedule = compileSchedule(
      offer({ tariffPeriod: [free], solarFeedInTariff: [premium] }),
      day,
      terms,
    )
    const flows = hourly()
    flows.importWh[10] = 1000
    flows.importWh[11] = 5000
    flows.importWh[13] = 5000
    flows.importWh[14] = 2000
    flows.exportWh[17] = 3000
    flows.exportWh[21] = 1000
    assert.deepEqual(
      schedule.segments.map((s) => s.startMinute),
      [0, 660, 840, 1020, 1260],
    )
    assert.equal(schedule.segments[1]!.imports!.unitPrice, '0.00')
    assert.equal(
      schedule.segments[3]!.exports!.path,
      '/electricityContract/solarFeedInTariff/0/timeVaryingTariffs/1/rates/0',
    )
    const result = bill(schedule, flows)
    assert.equal(result.importAUD, '1.2')
    assert.equal(result.exportCreditAUD, '0.86')
    assert.equal(result.totalAUD, '1.44')
  })

  it('non-zero readings across a rate boundary require an explicit allocation assumption', () => {
    const p = timed(band('00:00', '11:20', '0.40'), band('11:20', '24:00', '0'))
    const schedule = compileSchedule(offer({ tariffPeriod: [p] }), day, terms)
    const readings = hourly()
    assert.equal(bill(schedule, readings).totalAUD, '1.10')
    readings.importWh[11] = 1000
    assert.equal(bill(schedule, readings).importAUD, null)
    const result = bill(schedule, { ...readings, allocation: 'uniform' })
    assert.equal(result.importAUD, '0.133333333333')
    assert.equal(result.totalAUD, '1.23')
    // A whole kWh divided between three 20-minute windows. Never round to Wh.
    const thirds = timed(
      band('00:00', '11:20', '0.10'),
      band('11:20', '11:40', '0.30'),
      band('11:40', '24:00', '0.20'),
    )
    assert.equal(
      bill(compileSchedule(offer({ tariffPeriod: [thirds] }), day, terms), {
        ...readings,
        allocation: 'uniform',
      }).importAUD,
      '0.2',
    )
  })

  it('clock-specific end-minute conversion must be explicit, with no implicit default rate', () => {
    const legacy = timed(band('00:00', '10:59', '0.40'), band('11:00', '23:59', '0'))
    const p = offer({ tariffPeriod: [legacy] })
    const inclusive = compileSchedule(p, day, { ...terms, windowEnd: 'inclusive' })
    assert.equal(bill(inclusive, hourly(24, 1000)).importAUD, '4.4')
    const missing = compileSchedule(p, day, terms)
    assert.equal(missing.segments[1]!.imports, null)
    assert.match(missing.blockers[0]!.reason, /missing rate at 2026-01-12T00:29/)
    assert.equal(bill(missing, hourly()).totalAUD, null)
    for (const windowEnd of [null, 'inclusive'] as const) {
      const unresolved = compileSchedule(offer({ tariffPeriod: [free] }), day, {
        ...terms,
        windowEnd,
      })
      assert.equal(bill(unresolved, hourly()).importAUD, null)
    }
  })

  it('duplicate prices still overlap and a missing export window never becomes zero', () => {
    const p = timed(band('00:00', '11:01', '0.4'), band('11:00', '24:00', '0.4'))
    const schedule = compileSchedule(
      offer({
        tariffPeriod: [p],
        solarFeedInTariff: [
          { ...premium, timeVaryingTariffs: premium.timeVaryingTariffs.slice(1) },
        ],
      }),
      day,
      terms,
    )
    const result = bill(schedule, hourly())
    assert.ok(result.blockers.some((b) => b.affects === 'imports' && /ambiguous/.test(b.reason)))
    assert.ok(result.blockers.some((b) => b.affects === 'exports' && /missing/.test(b.reason)))
    assert.equal(result.supplyAUD, '1.1')
    assert.equal(result.importAUD, null)
    assert.equal(result.exportCreditAUD, null)
    assert.equal(result.totalAUD, null)
  })
})

describe('Contract calendars', () => {
  it('an overnight weekday window is anchored to its starting day across New Year', () => {
    // Thursday 1 January. Wednesday's free period runs to 02:00 on Thursday.
    const wed = {
      ...timed(band('22:00', '02:00', '0', ['WED'])),
      startDate: '12-01',
      endDate: '12-31',
    }
    const thu = {
      ...timed(band('02:00', '24:00', '0.25', ['THU'])),
      startDate: '01-01',
      endDate: '01-31',
    }
    const range = { ...day, start: '2025-12-31T13:30:00Z', end: '2026-01-01T13:30:00Z' }
    const schedule = compileSchedule(offer({ tariffPeriod: [wed, thu] }), range, terms)
    assert.deepEqual(
      schedule.segments.map((s) => s.imports?.unitPrice),
      ['0', '0.25'],
    )
    assert.equal(bill(schedule, hourly(24, 1000)).totalAUD, '6.60')
  })

  it('leap day, year wrap and changing supply are counted once per contract date', () => {
    const summer = { ...period, startDate: '12-01', endDate: '02-29' }
    const winter = {
      ...period,
      startDate: '03-01',
      endDate: '11-30',
      dailySupplyCharge: '2.0',
      singleRate: { rates: [rate('0.20')] },
    }
    const range = { ...day, start: '2028-02-27T13:30:00Z', end: '2028-03-01T13:30:00Z' }
    const schedule = compileSchedule(offer({ tariffPeriod: [summer, winter] }), range, terms)
    assert.deepEqual(
      schedule.days.map((d) => d.date),
      ['2028-02-28', '2028-02-29', '2028-03-01'],
    )
    const r = bill(schedule, {
      intervalMinutes: 1440,
      importWh: [1000, 1000, 1000],
      exportWh: empty(3),
    })
    assert.equal(r.supplyAUD, '4.2')
    assert.equal(r.importAUD, '0.84246912')
    assert.equal(r.totalAUD, '5.04')
  })

  const two = timed(
    band('00:00', '02:00', '0.25'),
    band('02:00', '03:00', '0.00'),
    band('03:00', '24:00', '0.25'),
  )
  for (const [name, start, end, hours, freeHours] of [
    ['spring forward', '2026-10-03T14:30:00Z', '2026-10-04T13:30:00Z', 23, 0],
    ['autumn back', '2026-04-04T13:30:00Z', '2026-04-05T14:30:00Z', 25, 2],
  ] as const) {
    it(name + ' counts elapsed minutes and charges supply once', () => {
      const schedule = compileSchedule(
        offer({ tariffPeriod: [two] }),
        { ...day, start, end },
        terms,
      )
      assert.deepEqual(schedule.blockers, [])
      assert.equal(
        schedule.segments.filter((s) => s.imports?.unitPrice === '0.00').length,
        freeHours,
      )
      assert.deepEqual(
        [...new Set(schedule.segments.map((s) => s.offsetMinutes))].sort(),
        [570, 630],
      )
      const result = bill(schedule, hourly(hours, 1000))
      assert.equal(result.importAUD, '5.75')
      assert.equal(result.supplyAUD, '1.1')
      assert.equal(result.totalAUD, '6.85')
    })
  }

  it('fixed AEST ignores summer offsets and partial days withhold supply only', () => {
    const range = { ...day, start: '2026-01-11T14:00:00Z', end: '2026-01-12T14:00:00Z' }
    const fixed = compileSchedule(offer({ timeZone: 'AEST', tariffPeriod: [two] }), range, terms)
    const local = compileSchedule(offer({ tariffPeriod: [two] }), range, terms)
    assert.equal(fixed.segments[1]!.start, '2026-01-11T16:00:00.000Z')
    assert.equal(local.segments[1]!.start, '2026-01-11T15:30:00.000Z')
    assert.equal(bill(fixed, hourly()).supplyAUD, '1.1')
    const partial = bill(local, { ...hourly(48, 500), intervalMinutes: 30 })
    assert.equal(partial.supplyAUD, null)
    assert.equal(partial.importAUD, '5.75')
    assert.equal(partial.totalAUD, null)
  })
})

describe('Billing holds and reconciliation', () => {
  it('unknown clock, stale terms and out-of-range dates cannot produce charges', () => {
    const exact = offer({}, { effectiveFrom: day.start, effectiveTo: day.end })
    assert.equal(bill(compileSchedule(exact, day, terms), trace).totalAUD, '1.80')
    for (const schedule of [
      compileSchedule(exact, day, { ...terms, lastUpdated: '2025-10-01T00:00:00Z' }),
      compileSchedule(offer({ timeZone: 'ACST' }), day, terms),
      compileSchedule(offer({}, { effectiveTo: '2026-01-12T13:29:59Z' }), day, terms),
      compileSchedule(offer({}, { effectiveTo: 'invalid' }), day, terms),
      compileSchedule(offer({}, { effectiveFrom: '2026-01-11T13:30:01Z' }), day, terms),
    ]) {
      const result = bill(schedule, trace)
      assert.ok(result.blockers.length)
      assert.equal(result.importAUD, null)
      assert.equal(result.totalAUD, null)
    }
  })

  it('multiple schemes, wrong paths and disabled exports cannot earn a credit', () => {
    const multiple = compileSchedule(offer({ solarFeedInTariff: [feedIn, feedIn] }), day, terms)
    const wrong = compileSchedule(offer(), day, {
      ...terms,
      exportOption: { ...terms.exportOption, path: '/other' },
    })
    for (const schedule of [multiple, wrong]) {
      const result = bill(schedule, trace)
      assert.equal(result.exportCreditAUD, null)
      assert.equal(result.totalAUD, null)
    }
    const disabled = compileSchedule(offer({ solarFeedInTariff: [] }), day, {
      ...terms,
      exportOption: 'disabled',
    })
    assert.equal(bill(disabled, hourly()).totalAUD, '1.10')
    assert.throws(() => bill(disabled, trace), /disabled exports/)
  })

  it('P2 holds for tiering, demand, fees and other benefits survive schedule compilation', () => {
    const tier = { ...period, singleRate: { rates: [{ ...rate('0'), volume: 24 }, rate('0.20')] } }
    for (const p of [tier, { ...period, demandCharges: [{}] }]) {
      const result = bill(compileSchedule(offer({ tariffPeriod: [p] }), day, terms), trace)
      assert.equal(result.importAUD, null)
      assert.equal(result.exportCreditAUD, '0.1')
      assert.equal(result.totalAUD, null)
    }
    for (const contract of [{ fees: [{}] }, { incentives: [{}] }, { controlledLoad: [{}] }]) {
      const result = bill(compileSchedule(offer(contract), day, terms), trace)
      assert.equal(result.totalAUD, null)
      assert.equal(result.importAUD, '0.8030864')
      assert.equal(result.exportCreditAUD, '0.1')
    }
  })

  it('round net once with symmetric half-cent ties and preserve negative export prices', () => {
    function settle(supply: string, buy: string, sell: string) {
      const p = { ...period, dailySupplyCharge: supply, singleRate: { rates: [rate(buy)] } }
      const f = { ...feedIn, singleTariff: { rates: [rate(sell)] } }
      return bill(
        compileSchedule(offer({ tariffPeriod: [p], solarFeedInTariff: [f] }), day, terms),
        {
          intervalMinutes: 720,
          importWh: [1000, 0],
          exportWh: [0, 1000],
        },
      )
    }
    assert.equal(settle('0.004', '0.004', '0.003').totalAUD, '0.01')
    assert.equal(settle('0.004', '0.004', '0.013').totalAUD, '-0.01')
    assert.equal(settle('0.004', '0.004', '0.012999999999999999').totalAUD, '0.00')
    assert.equal(settle('1', '0.004999999999999999', '0').totalAUD, '1.00')
    assert.equal(settle('1', '0.40', '-0.08').totalAUD, '1.48')
    assert.equal(settle('1', '0.00000001', '0').importAUD, null)
    assert.equal(settle('1', '0.4000000000000000001', '0').importAUD, null)
  })

  it('invalid dates, empty windows and overlapping supply leave explanations', () => {
    for (const periods of [
      [{ ...period, endDate: '02-30' }],
      [period, period],
      [{ ...period, startDate: '02-01', endDate: '03-31' }],
    ]) {
      const result = bill(compileSchedule(offer({ tariffPeriod: periods }), day, terms), trace)
      assert.ok(result.blockers.some((b) => b.affects === 'supply'))
      assert.equal(result.supplyAUD, null)
      assert.equal(result.totalAUD, null)
    }
    for (const t of ['00:00', '24:00']) {
      const p = timed(band(t, t, '0'))
      const result = bill(compileSchedule(offer({ tariffPeriod: [p] }), day, terms), trace)
      assert.equal(result.importAUD, null)
      assert.equal(result.totalAUD, null)
    }
  })

  it('reject unsafe or misaligned inputs instead of truncating energy or time', () => {
    for (const change of [
      { start: day.end },
      { end: '2026-01-12T13:30:00.0001Z' },
      { start: '2026-01-12T00:00:00+10:30' },
      { timeZone: 'not a zone' },
      { timeZone: '+09:30' },
      { end: '2029-01-12T13:30:00Z' },
    ])
      assert.throws(() => compileSchedule(offer(), { ...day, ...change }, terms))
    const schedule = compileSchedule(offer(), day, terms)
    for (const change of [
      { intervalMinutes: 0 },
      { intervalMinutes: 15 },
      { exportWh: [0] },
      { importWh: [-1, 0] },
      { exportWh: [0.5, 2] },
      { exportWh: [0, Number.MAX_SAFE_INTEGER + 1] },
    ])
      assert.throws(() => bill(schedule, { ...trace, ...change }))
  })

  it('a year of five-minute readings covers every instant once across both clock changes', () => {
    const year = { ...day, start: '2025-12-31T13:30:00Z', end: '2026-12-31T13:30:00Z' }
    const schedule = compileSchedule(offer({ tariffPeriod: [free] }), year, terms)
    assert.equal(schedule.days.length, 365)
    let cursor = Date.parse(year.start)
    for (const s of schedule.segments) {
      assert.equal(Date.parse(s.start), cursor)
      cursor = Date.parse(s.end)
      assert.ok(cursor > Date.parse(s.start))
      assert.equal((cursor - Date.parse(s.start)) / 60000, s.endMinute - s.startMinute)
    }
    assert.equal(cursor, Date.parse(year.end))
    // 1.2 kW constantly. 21 paid hours on average, with one 20 and one 22.
    const result = bill(schedule, { ...hourly(365 * 24 * 12, 100), intervalMinutes: 5 })
    assert.equal(result.supplyAUD, '401.5')
    assert.equal(result.importAUD, '3679.2')
    assert.equal(result.totalAUD, '4080.70')
  })
})

describe('Demand charges', () => {
  it('malformed nested demand charges hold imports while preserving supply and export', () => {
    const price = (demandCharges: unknown) => {
      const plan = offer({ tariffPeriod: [{ ...period, demandCharges }] })
      return bill(compileSchedule(plan, day, terms), trace)
    }
    assert.equal(price([]).totalAUD, '1.80')
    for (const charges of [{ rate: '1' }, null, 'unknown', false, [null], [{ rate: '1' }]]) {
      const result = price(charges)
      assert.equal(result.totalAUD, null)
      assert.equal(result.importAUD, null)
      assert.equal(result.supplyAUD, '1.1')
      assert.equal(result.exportCreditAUD, '0.1')
      assert.ok(
        result.blockers.some(
          (b) =>
            b.affects === 'imports' &&
            b.path === '/electricityContract/tariffPeriod/0/demandCharges',
        ),
      )
    }
  })

  it('demand holds identify every affected period, including an empty declared block', () => {
    const plan = offer({
      tariffPeriod: [
        { ...period, demandCharges: [{ rate: '1' }] },
        { ...period, rateBlockUType: 'demandCharges', demandCharges: [] },
        { ...period, demandCharges: 'see terms' },
      ],
    })
    const demand = plan.blockers.filter((b) => b.path.endsWith('/demandCharges'))
    assert.deepEqual(
      demand.map((b) => b.path),
      [0, 1, 2].map((i) => '/electricityContract/tariffPeriod/' + i + '/demandCharges'),
    )
    assert.match(demand[0]!.reason, /Peak demand/)
    assert.match(demand[1]!.reason, /malformed/)
    assert.match(demand[2]!.reason, /malformed/)
  })
})
