import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { at } from '../../../audit/sapn/pilot.ts'
import { exercise, timedRequest } from '../../../audit/sapn/timed.ts'
import { exportRequest, exportExercise } from '../../../audit/sapn/exports.ts'
import { compareWindows } from '../../../src/comparison/windows.ts'
import { rehearseExports } from '../../../src/components/exports.ts'
import { rehearseTimed } from '../../../src/components/timed.ts'
import { canonical, hash } from '../../../src/ingest/store.ts'
import { solarFixture } from '../../fixtures/solarmax-review.ts'
import { createWindowInput } from '../../fixtures/window.ts'

function setup(clock: 'LOCAL' | 'AEST' = 'LOCAL') {
  const fixture = solarFixture()
  const { pin, source, data } = fixture
  const req = exportRequest(clock)
  const { register, note } = exportExercise(pin, clock)
  const record = register.exports[0]!
  const run = () => rehearseExports(source, at, req, register, () => note)
  const bind = () => {
    source.raw = Buffer.from(JSON.stringify({ data }))
    record.decision.sha256 = hash(source.raw)
    record.approval.decisionSha256 = hash(canonical(record.decision))
  }
  return { ...fixture, req, register, record, run, bind }
}

type Request = ReturnType<typeof exportRequest>
function flows(req: Request, sales: Record<number, number>, minutes = 30) {
  const start = Date.parse(req.start)
  const step = minutes * 60000
  req.trace.intervalMinutes = minutes
  req.trace.readings = Array.from({ length: (Date.parse(req.end) - start) / step }, (_, i) => ({
    start: new Date(start + i * step).toISOString(),
    exportWh: sales[i] ?? 0,
    solarToGrid: sales[i] ?? 0,
    batteryToGrid: 0,
    unknownWh: 0,
  }))
}

describe('Timed export settlement', () => {
  it('overlapping feed-in prices stay visible and unpriced even with a valid import decision', () => {
    const { study, candidate, source, pin } = solarFixture()
    const windows = compareWindows(
      createWindowInput(),
      [candidate],
      [study],
    ).rows[0]!.windows.filter((w) => w.kind === 'export')
    assert.deepEqual(
      windows.map((w) => [w.clock, w.status, w.action.permission]),
      [
        ['AEST', 'conditional', null],
        ['LOCAL', 'conditional', null],
      ],
    )
    const { note, register } = exercise(pin, 'LOCAL')
    assert.equal(
      rehearseTimed(source, at, timedRequest('LOCAL'), register, () => note).imports.status,
      'checked',
    )
    for (const decision of [undefined, register]) {
      const held = rehearseExports(source, at, exportRequest('LOCAL'), decision, () => note)
      assert.deepEqual(
        held.bands.map((b) => [
          b.windows?.[0]?.startTime,
          b.windows?.[0]?.endTime,
          b.rates[0]?.unitPrice,
          b.rates[0]?.volume,
        ]),
        [
          ['18:00', '20:59', '0.15', 30],
          ['18:00', '20:59', '0.05', null],
          ['21:00', '17:59', '0.05', null],
        ],
      )
      assert.equal(held.exports.amountAUD, null)
      assert.equal(held.exports.status, 'held')
      assert.deepEqual(held.remainingHolds, candidate.offer.blockers)
      assert.equal(held.totalAUD, null)
    }
  })

  it('identical early evening exports differ by one 10 cent premium across the two clocks', () => {
    const local = setup()
    const fixed = setup('AEST')
    const sales = (req: Request) => req.trace.readings.filter((r) => r.exportWh)
    assert.deepEqual(sales(local.req), sales(fixed.req))
    for (const [fixture, expected, peak] of [
      [local, '0.35', 2000],
      [fixed, '0.25', 1000],
    ] as const) {
      const { exports: sale } = fixture.run()
      assert.equal(sale.status, 'checked', sale.reason ?? '')
      assert.equal(sale.amountAUD, expected)
      assert.equal(sale.days[0]!.first.wh, peak)
      assert.equal(sale.days[0]!.outside.wh, 3000 - peak)
      assert.equal(sale.decision.tax, 'exclusive-no-uplift')
      assert.equal(sale.decision.origin, 'direct-solar-only')
    }
    Object.assign(fixed.req, local.req)
    assert.equal(fixed.run().exports.reason, 'incomplete-contract-day')
  })

  it('overnight hours wrap without stealing allowance, including both inclusive final minutes', () => {
    const { req, run } = setup()
    for (const [i, expected] of [
      [0, '0.05'],
      [1079, '0.05'],
      [1080, '0.15'],
      [1259, '0.15'],
      [1260, '0.05'],
      [1439, '0.05'],
    ] as const) {
      flows(req, { [i]: 1000 }, 1)
      assert.equal(run().exports.amountAUD, expected, 'minute ' + i)
    }
  })

  it('30 kWh, one extra Wh, and both sides of the overnight window reconcile independently', () => {
    const { req, run } = setup()
    for (const excess of [0, 1, 1000]) {
      flows(req, { 0: 1000, 36: 15000, 41: 15000 + excess, 42: 1000 })
      const sale = run().exports
      assert.equal(sale.status, 'checked')
      // 15 cents/kWh is 150 micro-AUD/Wh. The 5 cent rate never stacks.
      assert.equal(sale.amountAUD, String((30000 * 150 + (2000 + excess) * 50) / 1000000))
      const day = sale.days[0]!
      assert.equal(day.first.amountAUD, '4.5')
      assert.equal(day.outside.amountAUD, '0.1')
      assert.equal(day.tail.wh, excess)
      assert.equal(day.first.wh, 30000)
      assert.equal(day.unusedWh, 0)
      assert.equal(day.exhaustedIn, req.trace.readings[41]!.start)
    }
  })

  it('the same limit is available again on the 25-hour Adelaide day after a saturated day', () => {
    const { req, run } = setup()
    req.start = '2027-04-02T13:30:00Z'
    req.end = '2027-04-04T14:30:00Z'
    flows(req, { 18: 30001, 24: 1000, 43: 30000 }, 60)
    const sale = run().exports
    assert.equal(sale.status, 'checked')
    assert.deepEqual(
      sale.days.map((d) => [d.date, d.minutes, d.first.wh, d.tail.wh, d.outside.wh]),
      [
        ['2027-04-03', 1440, 30000, 1, 0],
        ['2027-04-04', 1500, 30000, 0, 1000],
      ],
    )
    assert.equal(sale.amountAUD, '9.05005')
  })

  it('application dates are inclusive contract dates, never recurring month/day seasons', () => {
    const { req, entries, run, bind } = setup()
    for (const entry of entries)
      Object.assign(entry, { startDate: '2026-12-26', endDate: '2026-12-26' })
    bind()
    assert.equal(run().exports.amountAUD, '0.35')
    req.end = '2026-12-27T13:30:00Z'
    flows(req, { 36: 1000 })
    assert.equal(run().exports.reason, 'outside-feed-in-dates')
    req.end = '2026-12-26T13:30:00Z'
    flows(req, { 36: 1000 })
    for (const date of ['2025-12-26', '2027-12-26']) {
      for (const entry of entries) Object.assign(entry, { startDate: date, endDate: date })
      bind()
      assert.equal(run().exports.reason, 'outside-feed-in-dates')
    }
  })

  it('the offer revision can expire before the feed-in entries', () => {
    const { data, run, bind } = setup()
    data['effectiveTo'] = '2026-12-26T13:29:59Z'
    bind()
    assert.equal(run().exports.reason, 'outside-revision')
    data['effectiveTo'] = '2026-12-26T13:30:00Z'
    bind()
    assert.equal(run().exports.status, 'checked')
  })
})

describe('Export origins and meter readings', () => {
  it('battery and unknown sales withhold the credit even for a single Wh in a mixed reading', () => {
    for (const [key, reason] of [
      ['batteryToGrid', 'unconfirmed-battery-rights'],
      ['unknownWh', 'unknown-origin'],
    ] as const) {
      for (const i of [35, 36]) {
        const { req, run } = setup()
        const r = req.trace.readings[i]!
        r[key] = 1
        assert.equal(run().exports.reason, 'origin-mismatch')
        r.solarToGrid--
        const result = run()
        assert.equal(result.exports.reason, reason)
        assert.equal(result.exports.amountAUD, null)
        assert.equal(result.bands.length, 3)
        assert.deepEqual(result.remainingHolds, result.originalHolds)
      }
    }
    const { req, run } = setup()
    Reflect.deleteProperty(req.trace.readings[36]!, 'solarToGrid')
    assert.throws(run, /solarToGrid/)
  })

  it('incomplete, misordered and window-straddling sales are never spread over a boundary', () => {
    const { req, run } = setup()
    req.trace.readings.pop()
    assert.equal(run().exports.reason, 'invalid-export-trace')
    flows(req, { 36: 1000 })
    req.trace.readings[36]!.start = req.trace.readings[35]!.start
    assert.equal(run().exports.reason, 'invalid-export-trace')
    flows(req, { 10: 1000 }, 120)
    assert.equal(run().exports.reason, 'unaligned-trace')
    flows(req, { 36: 1.1 })
    assert.throws(run, /exportWh/)
  })
})

describe('Export eligibility and evidence', () => {
  it('three benefit questions and the meter qualification stay visible without private prose or authority', () => {
    const { run, candidate } = setup()
    const result = run()
    assert.equal(result.mode, 'test')
    assert.equal(result.exports.status, 'checked')
    assert.deepEqual(
      result.benefits.map((b) => b.status),
      Array(3).fill('needs-confirmation'),
    )
    assert.deepEqual(
      result.outstanding.map((r) => r.code),
      ['qualifications'],
    )
    assert.deepEqual(
      result.remainingHolds,
      candidate.offer.blockers.filter((b) => b.affects !== 'exports'),
    )
    assert.deepEqual(
      result.remainingHolds.map((b) => b.affects),
      ['imports', 'total'],
    )
    assert.equal(result.totalAUD, null)
    assert.ok(!('imports' in result || 'permission' in result || 'supply' in result))
    assert.doesNotMatch(JSON.stringify(result), /Test smart meter qualification/)
    assert.deepEqual(result, JSON.parse(JSON.stringify(result)))
  })

  it('site, solar agreement, peak eligibility and government scheme status are independent', () => {
    for (const key of Object.keys(exportRequest('LOCAL').conditions)) {
      const { req, run } = setup()
      Reflect.deleteProperty(req.conditions, key)
      assert.equal(run().exports.reason, 'unconfirmed-services', key)
    }
    for (const changes of [{ governmentFit: true }, { governmentFit: null }, { solarPeakW: 0 }]) {
      const { req, run } = setup()
      Object.assign(req.profile.site, changes)
      assert.equal(run().exports.reason, 'benefit-eligibility')
    }
    const { req, run, c, bind } = setup()
    Object.assign(req.profile.site, { networkTariff: null })
    assert.equal(run().exports.reason, 'site-mismatch')
    req.profile.site.networkTariff = 'TEST-ONLY'
    c['terms'] = 'Only available for a specific network tariff'
    bind()
    assert.equal(run().exports.reason, 'eligibility')
  })

  it('a new digest cannot grant stacking, different rights, missing evidence or inconsistent clocks', () => {
    for (const change of [
      { purpose: 'human' },
      { component: 'imports' },
      { clock: 'AEST' },
      { conflicts: [] },
      { reset: '28-days' },
      { dates: 'seasonal' },
      { tax: 'exclusive-assume-10-percent' },
      { stacking: 'allowed' },
      { effect: 'additive' },
      { origin: 'battery' },
      { path: '/another' },
      { tailPath: '/another' },
      { outsidePath: '/another' },
      { unitPrice: '1' },
      { windowEnd: 'exclusive' },
    ]) {
      const { record, run, bind } = setup()
      Object.assign(record.decision, change)
      bind()
      assert.equal(run().exports.reason, 'invalid-export-register')
    }
    const { record, run, bind } = setup()
    record.approval.kind = 'human'
    assert.equal(run().exports.reason, 'invalid-export-register')
    record.approval.kind = 'test'
    record.decision.evidence[0]!.sections.splice(4, 1)
    bind()
    assert.equal(run().exports.reason, 'invalid-export-register')
  })

  it('only one current test interpretation can use the matching capture and supporting bytes', () => {
    const { source, pin, record, register, req, run, bind } = setup()
    assert.equal(
      rehearseExports(source, at, req, register, () => Buffer.from('other')).exports.reason,
      'evidence-mismatch',
    )
    register.exports.push(exportExercise(pin, 'AEST').register.exports[0]!)
    assert.equal(run().exports.reason, 'conflict')
    register.exports.pop()
    record.approval.state = 'revoked'
    assert.equal(run().exports.reason, 'no-current-approval')
    record.approval.state = 'approved'
    record.decision.effectiveTo = '2026-12-26T12:00:00Z'
    assert.equal(run().exports.reason, 'decision-mismatch')
    bind()
    assert.equal(run().exports.reason, 'outside-validity')
    source.raw = Buffer.concat([source.raw, Buffer.from(' ')])
    assert.equal(run().exports.reason, 'source-mismatch')
    source.archiveDate = '2026-12-18'
    assert.equal(run().exports.reason, 'source-mismatch')
    source.archiveDate = '2027-01-01'
    assert.equal(run().exports.reason, 'stale-archive')
  })

  it('review cannot mask a changed scheme, shape, rate relationship, circuit or other benefit', () => {
    for (const change of [
      'missing',
      'extra',
      'order',
      'dates',
      'scheme',
      'payer',
      'clock',
      'tier',
      'unit',
      'period',
      'limit',
      'price',
      'tail',
      'gap',
      'days',
      'incentives',
      'controlled',
      'indexed',
    ]) {
      const { entries, c, run, bind } = setup()
      const band = (i: number) =>
        (entries[i]!['timeVaryingTariffs'] as Record<string, unknown>[])[0]!
      const rates = (i: number) => band(i)['rates'] as Record<string, unknown>[]
      const window = (i: number) => (band(i)['timeVariations'] as Record<string, unknown>[])[0]!
      switch (change) {
        case 'missing':
          entries.pop()
          break
        case 'extra':
          entries.push(entries[1]!)
          break
        case 'order':
          entries.reverse()
          break
        case 'dates':
          entries[1]!['endDate'] = '2030-06-29'
          break
        case 'scheme':
          entries[2]!['scheme'] = 'ALTERNATIVE'
          break
        case 'payer':
          entries[1]!['payerType'] = 'GOVERNMENT'
          break
        case 'clock':
          c.tariffPeriod[0]!['timeZone'] = 'LOCAL'
          break
        case 'tier':
          rates(1).push(rates(1)[0]!)
          break
        case 'unit':
          rates(2)[0]!['measureUnit'] = 'KVA'
          break
        case 'period':
          band(1)['period'] = 'P28D'
          break
        case 'limit':
          rates(0)[0]!['volume'] = 5
          break
        case 'price':
          rates(0)[0]!['unitPrice'] = '0.03'
          break
        case 'tail':
          rates(1)[0]!['unitPrice'] = '0.06'
          break
        case 'gap':
          window(2)['endTime'] = '17:58'
          break
        case 'days':
          window(0)['days'] = ['SAT']
          break
        case 'incentives':
          c['incentives'] = [{}]
          break
        case 'controlled':
          c['controlledLoad'] = [{}]
          break
        case 'indexed':
          entries[2]!['description'] = 'Wholesale price'
          break
      }
      bind()
      assert.equal(run().exports.reason, 'unsupported-contract', change)
    }
  })

  it('prices come from the verified detail even when the interpretation stays the same', () => {
    const { entries, run, bind } = setup()
    const [band] = entries[0]!['timeVaryingTariffs'] as Record<string, unknown>[]
    const [rate] = band!['rates'] as Record<string, unknown>[]
    rate!['unitPrice'] = '0.15000001'
    bind()
    assert.equal(run().exports.amountAUD, '0.35000002')
  })
})
