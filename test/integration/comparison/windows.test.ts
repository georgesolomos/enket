import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { home } from '../../../audit/sapn/pilot.ts'
import { heating } from '../../../audit/sapn/windows.ts'
import matrix from '../../../audit/sapn/matrix.json' with { type: 'json' }
import { compareWindows, type WindowStudy } from '../../../src/comparison/windows.ts'
import { fixture, createWindowInput, windowDate } from '../../fixtures/window.ts'

function solar(date: string, study: WindowStudy = fixture().study) {
  return compareWindows({ ...createWindowInput(), date }, [fixture().candidate], [study]).rows[0]!
}

// A larger connection and battery make both published limits reachable.
const large = {
  ...createWindowInput(),
  profile: {
    ...home,
    site: { ...home.site, importLimitW: 24000, totalInverterW: 20000, exportLimitW: 20000 },
    battery: { ...home.battery!, usableWh: 80000, maxChargeW: 20000, maxDischargeW: 20000 },
  },
  day: {
    ...heating,
    charge: { ...heating.charge, houseImportW: 4000, inverterAvailableW: 20000 },
    export: { startWh: 80000, netLoadW: -3000, inverterAvailableW: 17000 },
  },
}

describe('Clock hypotheses and shared allowances', () => {
  it('the same SolarMax evidence supports two clock hypotheses without lifting any holds', () => {
    for (const { charge, peakExport } of matrix.solarMaxClocks) {
      const row = solar(charge.date)
      assert.equal(row.screen.status, 'needs-confirmation')
      assert.equal(row.evidence.clock, 'AEST')
      assert.ok(row.evidence.holds.some((h) => h.code === 'tier'))
      assert.ok(row.evidence.holds.some((h) => h.code === 'feed-in-entitlement'))
      assert.deepEqual(
        row.windows.map((w) => [
          w.clock,
          w.kind,
          w.timing?.minutes,
          w.timing?.localStart.slice(11),
          w.timing?.localEnd.slice(11),
        ]),
        [
          ['AEST', 'charge', 180, ...charge.ifFixedAEST],
          ['AEST', 'export', 180, ...peakExport.ifFixedAEST],
          ['LOCAL', 'charge', 180, ...charge.ifSiteLocal],
          ['LOCAL', 'export', 180, ...peakExport.ifSiteLocal],
        ],
      )
    }
  })

  it('independent battery states, evidence paths and unknown dispatch rights stay separate', () => {
    const row = solar(windowDate)
    const [buy, sell] = row.windows
    assert.equal(buy!.hardware?.wh, 6900)
    assert.equal(buy!.totalWh, 18000)
    assert.equal(buy!.block?.unusedWh, 32000)
    assert.equal(sell!.hardware?.wh, 9425)
    assert.equal(sell!.block?.unusedWh, 20575)
    assert.equal(sell!.source?.tail?.path, row.evidence.exports.bands[1]!.rates[0]!.path)
    assert.ok(row.windows.every((w) => w.status === 'conditional' && w.action.permission === null))
    assert.doesNotMatch(
      JSON.stringify(row),
      /"(?:terms|statement|totalAUD|creditAUD|comparisonAUD|grossCreditAUD|dispatch|bill)":/,
    )
  })

  it('one daily volume per direction consumes house or PV first and splits the paid tails', () => {
    const { candidate, study } = fixture()
    const [buy, sell] = compareWindows(large, [candidate], [study]).rows[0]!.windows
    assert.deepEqual(buy!.block, {
      dailyWh: 50000,
      first: { existingWh: 12000, batteryWh: 38000 },
      tail: { existingWh: 0, batteryWh: 22000 },
      unusedWh: 0,
    })
    assert.equal(buy!.source?.tail?.unitPrice, '0.3197')
    assert.deepEqual(sell!.block, {
      dailyWh: 30000,
      first: { existingWh: 9000, batteryWh: 21000 },
      tail: { existingWh: 0, batteryWh: 30000 },
      unusedWh: 0,
    })
    assert.deepEqual(sell!.source?.first, { unitPrice: '0.15', path: sell!.path + '/rates/0' })
    assert.equal(sell!.source?.tail?.unitPrice, '0.05')
    for (const w of [buy!, sell!]) {
      const { first, tail } = w.block!
      assert.equal(first.batteryWh + tail.batteryWh, w.hardware!.wh)
      assert.equal(first.existingWh + tail.existingWh + w.hardware!.wh, w.totalWh)
    }
  })

  it('equality leaves no tail, a further Wh goes to the tail and existing flow can exhaust the block', () => {
    const { candidate, study } = fixture()
    const [buy, sell] = compareWindows(
      {
        ...large,
        profile: {
          ...large.profile,
          battery: { ...large.profile.battery, chargeEfficiency: 1, usableWh: 80000 },
        },
        day: {
          ...large.day,
          charge: { ...large.day.charge, startWh: 42000 },
          export: { ...large.day.export, netLoadW: -10000 },
        },
      },
      [candidate],
      [study],
    ).rows[0]!.windows
    assert.equal(buy!.totalWh, 50000)
    assert.equal(buy!.block?.unusedWh, 0)
    assert.deepEqual(buy!.block?.tail, { existingWh: 0, batteryWh: 0 })
    assert.deepEqual(sell!.block?.first, { existingWh: 30000, batteryWh: 0 })
    assert.equal(sell!.block?.tail.batteryWh, sell!.hardware?.wh)
    const more = compareWindows(
      {
        ...large,
        profile: { ...large.profile, battery: { ...large.profile.battery, chargeEfficiency: 1 } },
        day: {
          ...large.day,
          charge: { ...large.day.charge, startWh: 41999 },
          export: { ...large.day.export, netLoadW: -11000 },
        },
      },
      [candidate],
      [study],
    ).rows[0]!.windows
    assert.equal(more[0]!.block?.tail.batteryWh, 1)
    assert.equal(more[1]!.block?.tail.existingWh, 3000)
  })

  it('each hypothetical contract midnight resets the allowance including 25 and 23 hour local days', () => {
    for (const [date, next, hours] of [
      ['2027-04-04', '2027-04-05', 25],
      ['2027-10-03', '2027-10-04', 23],
    ] as const) {
      const today = solar(date).windows
      const tomorrow = solar(next).windows
      for (const i of [0, 2]) {
        const t = today[i]!.timing!
        assert.equal(
          (Date.parse(t.nextDayStart) - Date.parse(t.dayStart)) / 3600000,
          i === 0 ? 24 : hours,
        )
        assert.equal(t.nextDayStart, tomorrow[i]!.timing!.dayStart)
        assert.equal(tomorrow[i]!.block!.unusedWh, 32000)
      }
    }
    const [aest, , local] = solar(windowDate).windows
    assert.equal(aest!.timing!.dayStart, '2026-12-25T14:00:00.000Z')
    assert.equal(local!.timing!.dayStart, '2026-12-25T13:30:00.000Z')
  })
})

describe('Window evidence and scope', () => {
  it('Free 4 fair use remains distinct from an unknown allowance below, at and over 24 kWh', () => {
    const { candidate, study } = fixture(1)
    for (const [limit, wh, level] of [
      [5900, 23600, 'below'],
      [6000, 24000, 'at'],
      [6100, 24400, 'above'],
    ] as const) {
      const profile = { ...home, site: { ...home.site, importLimitW: limit } }
      const [w] = compareWindows({ ...createWindowInput(), profile }, [candidate], [study]).rows[0]!
        .windows
      assert.equal(w!.hardware?.wh, wh - 14800)
      assert.equal(w!.totalWh, wh)
      assert.equal(w!.fairUse, level)
      assert.equal(w!.block, null)
      assert.equal(w!.status, 'hardware-only')
      assert.equal(w!.source?.tail, null)
    }
  })

  it('ZEROHERO holds conflicting periods separately from its inclusive unverified export claim', () => {
    const { candidate, study } = fixture(2)
    const row = compareWindows(large, [candidate], [study]).rows[0]!
    const [buy, sell] = row.windows
    assert.equal(row.evidence.freeImport[0]?.volume, 50)
    assert.equal(buy!.source?.basis, 'conflicting-periods')
    assert.equal(buy!.status, 'hardware-only')
    assert.equal(buy!.block, null)
    assert.equal(sell!.source?.basis, 'unverified-incentive')
    assert.deepEqual(sell!.source?.first, { path: sell!.path, inclusiveCentsPerKWh: '10' })
    assert.equal(row.evidence.exports.bands[0]?.rates[0]?.unitPrice, '0.02')
    assert.equal(sell!.timing?.localEnd, '2026-12-26T21:00')
    assert.deepEqual(sell!.block?.first, { existingWh: 9000, batteryWh: 6000 })
    assert.equal(sell!.source?.tail, null)
    assert.equal(sell!.block?.tail.batteryWh, 45000)
  })

  it('changed pins, distributor or duplicate interpretations never inherit a study', () => {
    const { candidate, study } = fixture()
    for (const change of [
      { sha256: 'b'.repeat(64) },
      { endpoint: 'other' },
      { planId: 'another' },
      { lastUpdated: '2026-12-01T00:00:00Z' },
      { distributor: 'other' },
    ]) {
      const row = compareWindows(createWindowInput(), [candidate], [{ ...study, ...change }])
        .rows[0]!
      assert.equal(row.study, null)
      assert.deepEqual(row.windows, [])
      assert.equal(row.evidence.freeImport.length, 1)
    }
    assert.deepEqual(
      compareWindows(createWindowInput(), [candidate], [study, study]).rows[0]!.windows,
      [],
    )
  })

  it('unmatched tails, expired absolute dates and partial revision days cannot supply a split', () => {
    const { study } = fixture()
    const sale = study.questions[1]!
    assert.equal(sale.kind, 'export')
    sale.tailPath = sale.path.replace('/0/time', '/2/time')
    const windows = solar(windowDate, study).windows
    assert.equal(windows[0]!.status, 'conditional')
    assert.equal(windows[1]!.status, 'hardware-only')
    assert.equal(windows[1]!.block, null)
    const expired = solar('2030-07-01').windows
    assert.equal(expired[1]!.status, 'held')
    assert.equal(expired[0]!.status, 'conditional')
    assert.ok(solar('2026-10-01').windows.every((w) => w.status === 'held'))
  })
})

describe('Permissions and physical limits', () => {
  it('a declined action, unknown mode or disabled capability leaves a physical limit only', () => {
    const { candidate, study } = fixture()
    for (const profile of [
      { ...home, operatingPreferences: { ...home.operatingPreferences, gridCharging: 'decline' } },
      { ...home, operatingPreferences: undefined },
      { ...home, operatingPreferences: { ...home.operatingPreferences, willingness: ['manual'] } },
      { ...home, battery: { ...home.battery, gridChargingEnabled: false } },
    ]) {
      const [w] = compareWindows({ ...createWindowInput(), profile }, [candidate], [study]).rows[0]!
        .windows
      assert.equal(w!.hardware?.wh, 6900)
      assert.equal(w!.status, 'hardware-only')
      assert.equal(w!.block, null)
    }
    const excluded = compareWindows(
      { ...createWindowInput(), profile: { ...home, site: { ...home.site, postcode: '4000' } } },
      [candidate],
      [study],
    ).rows[0]!
    assert.equal(excluded.screen.status, 'excluded')
    assert.ok(excluded.windows.every((w) => w.status === 'held'))
  })

  it('missing hardware inputs hold only their own side and site limits remain enforced', () => {
    const { candidate, study } = fixture()
    const run = (day: Parameters<typeof compareWindows>[0]['day']) =>
      compareWindows({ ...createWindowInput(), day }, [candidate], [study]).rows[0]!.windows
    const [buy, sell] = run({ ...heating, charge: { ...heating.charge, startWh: null } })
    assert.equal(buy!.hardware, null)
    assert.equal(sell!.hardware?.wh, 9425)
    assert.equal(
      run({ ...heating, export: { ...heating.export, netLoadW: -6000 } })[1]!.status,
      'held',
    )
    assert.throws(
      () => run({ ...heating, charge: { ...heating.charge, houseImportW: 6001 } }),
      /connection/,
    )
  })

  it('one contiguous elapsed window includes repeated time and skips missing time', () => {
    const { candidate, study } = fixture()
    study.clocks = ['LOCAL']
    const span = candidate.offer.interpretation.imports.bands[3]!.windows![0]!
    span.startTime = '01:00'
    span.endTime = '03:59'
    const run = (date: string) =>
      compareWindows({ ...createWindowInput(), date }, [candidate], [study]).rows[0]!.windows[0]!
    assert.equal(run('2027-04-04').timing?.minutes, 240)
    assert.equal(run('2027-10-03').timing?.minutes, 120)
    span.startTime = '02:10'
    span.endTime = '02:19'
    for (const date of ['2027-04-04', '2027-10-03']) assert.equal(run(date).status, 'held')
  })

  it('fractional existing Wh, unsupported periods and non-daily tiers fail closed independently', () => {
    const { candidate, study } = fixture()
    const band = candidate.offer.interpretation.imports.bands[3]!
    const run = () => compareWindows(createWindowInput(), [candidate], [study]).rows[0]!.windows[0]!
    study.windowEnd = 'exclusive'
    assert.equal(run().timing!.minutes, 179)
    assert.equal(run().totalWh, null)
    assert.equal(run().status, 'hardware-only')
    study.windowEnd = 'inclusive'
    band.period = 'P1Y'
    assert.equal(run().status, 'hardware-only')
    band.period = 'P1D'
    band.rates[0]!.volume = 0.0001
    assert.equal(run().status, 'hardware-only')
    band.windows![0]!.days = ['MON']
    assert.equal(run().status, 'held')
  })

  it('no assumed approval or injected permission can lift the conditional status', () => {
    const { candidate, study } = fixture()
    const approved = {
      ...candidate,
      capture: { ...candidate.capture, reviewState: 'approved' },
      terms: { permitted: true },
    }
    const result = compareWindows(createWindowInput(), [approved], [study])
    assert.deepEqual(result, compareWindows(createWindowInput(), [candidate], [study]))
    const injected = { ...study, permission: true }
    assert.throws(() => compareWindows(createWindowInput(), [candidate], [injected]), /permission/)
    candidate.offer.benefits[0]!.payerType = 'GOVERNMENT'
    const [buy, sell] = compareWindows(createWindowInput(), [candidate], [study]).rows[0]!.windows
    assert.equal(buy!.status, 'conditional')
    assert.equal(sell!.status, 'held')
  })
})

it('excludes a benefit at its exact path and below it', () => {
  for (const exact of [true, false]) {
    const { candidate, study } = fixture()
    const benefit = candidate.offer.benefits[0]!
    benefit.payerType = 'GOVERNMENT'
    if (exact) benefit.path = study.questions[1]!.path
    const sell = compareWindows(createWindowInput(), [candidate], [study]).rows[0]!.windows[1]!
    assert.equal(sell.reason, 'Benefit excluded')
  }
})
