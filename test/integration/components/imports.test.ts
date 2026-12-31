import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { compareWindows } from '../../../src/comparison/windows.ts'
import { createWindowInput } from '../../fixtures/window.ts'
import { at } from '../../../audit/sapn/pilot.ts'
import { testRegister, reference } from '../../../audit/sapn/components.ts'
import { canonical, hash } from '../../../src/ingest/store.ts'
import { solarFixture } from '../../fixtures/solarmax-review.ts'
import { rehearseTimed } from '../../../src/components/timed.ts'
import { exercise, timedRequest } from '../../../audit/sapn/timed.ts'

function setup(clock: 'LOCAL' | 'AEST' = 'LOCAL') {
  const { pin, study, candidate, source, data, c, bands } = solarFixture()
  const req = timedRequest(clock)
  const { register, note } = exercise(pin, clock)
  const run = () => rehearseTimed(source, at, req, register, () => note)
  const record = register.imports[0]!
  const bind = () => {
    source.raw = Buffer.from(JSON.stringify({ data }))
    record.decision.sha256 = hash(source.raw)
    record.approval.decisionSha256 = hash(canonical(record.decision))
  }
  return { pin, study, candidate, source, req, register, note, run, record, bind, c, bands }
}

describe('Timed import settlement', () => {
  it('11:00 Adelaide can be free or paid. Neither clock nor a flat approval can settle it by default', () => {
    const { study, candidate, pin, source, req } = setup()
    const windows = compareWindows(
      createWindowInput(),
      [candidate],
      [study],
    ).rows[0]!.windows.filter((w) => w.kind === 'charge')
    assert.deepEqual(
      windows.map((w) => [w.clock, w.timing?.localStart, w.status]),
      [
        ['AEST', '2026-12-26T11:30', 'conditional'],
        ['LOCAL', '2026-12-26T11:00', 'conditional'],
      ],
    )
    assert.equal(req.trace.importWh[22], 1000)
    const unresolved = rehearseTimed(source, at, req, undefined, () => reference)
    assert.equal(unresolved.imports.amountAUD, null)
    assert.equal(unresolved.imports.reason, 'clock-unresolved')
    assert.equal(
      rehearseTimed(source, at, req, testRegister(pin), () => reference).imports.amountAUD,
      null,
    )
  })

  it('the same five import readings cost one extra off-peak kWh under fixed AEST', () => {
    for (const [clock, cost, gst] of [
      ['LOCAL', '1.0041', '1.10'],
      ['AEST', '1.3238', '1.46'],
    ] as const) {
      const result = setup(clock).run()
      assert.equal(result.imports.status, 'checked', result.imports.reason ?? '')
      assert.equal(result.imports.amountAUD, cost)
      assert.equal(result.imports.withAssumedGST, gst)
      assert.equal(result.totalAUD, null)
    }
  })

  it('identical UTC demand is preserved across complete days with different midnights', () => {
    const instants = (req: ReturnType<typeof timedRequest>) =>
      req.trace.importWh.flatMap((wh, i) =>
        wh ? [{ wh, at: Date.parse(req.start) + i * 1800000 }] : [],
      )
    const local = timedRequest('LOCAL')
    const fixed = timedRequest('AEST')
    assert.deepEqual(instants(local), instants(fixed))
    const { req, run } = setup('AEST')
    Object.assign(req, local)
    assert.equal(run().imports.reason, 'incomplete-revision-day')
  })

  it('all 48 half-hour slots agree with an independent wall-clock price table', () => {
    const { run, req } = setup()
    const rates = [
      ...Array(12).fill('0.15'),
      ...Array(10).fill('0.3197'),
      ...Array(6).fill('0'),
      ...Array(2).fill('0.3197'),
      ...Array(12).fill('0.5344'),
      ...Array(6).fill('0.3197'),
    ]
    for (const [i, expected] of rates.entries()) {
      req.trace.importWh.fill(0)
      req.trace.importWh[i] = 1000
      assert.equal(run().imports.amountAUD, expected, 'index ' + i)
    }
  })

  it('the full 50 kWh limit resets at midnight and a single excess Wh uses the second path', () => {
    // Deliberately large meter inputs stress settlement independently of the example inverter.
    const { req, run } = setup('AEST')
    req.end = '2026-12-27T14:00:00Z'
    req.trace.importWh = Array<number>(96).fill(0)
    req.trace.exportWh = Array<number>(96).fill(0)
    for (const i of [22, 70]) {
      req.trace.importWh[i] = 25000
      req.trace.importWh[i + 5] = 25000
    }
    req.trace.importWh[27]!++
    const r = run()
    assert.equal(r.imports.status, 'checked')
    assert.equal(r.imports.dailyWh, 50000)
    assert.equal(r.imports.amountAUD, '0.0003197')
    assert.deepEqual(
      r.imports.days.map((d) => d.unusedWh),
      [0, 0],
    )
    assert.deepEqual(
      r.imports.days.flatMap((d) =>
        d.charges.filter((c) => c.path.includes('/3/rates/')).map((c) => c.wh),
      ),
      [50000, 1, 50000, 0],
    )
    req.trace.importWh[75] = 27000
    assert.equal(run().imports.amountAUD, '0.6397197')
  })

  it('only the reviewed tier hold is removed and no private eligibility statement or permission escapes', () => {
    const { run, candidate } = setup()
    const result = run()
    assert.equal(result.mode, 'test')
    assert.equal(result.imports.status, 'checked')
    assert.deepEqual(result.outstanding, [
      {
        path: '/electricityContract/eligibility/0',
        code: 'qualifications',
        status: 'needs-confirmation',
      },
    ])
    assert.deepEqual(
      result.remainingHolds,
      candidate.offer.blockers.filter((b) => b.affects !== 'imports'),
    )
    assert.ok(result.remainingHolds.some((b) => b.affects === 'exports'))
    assert.ok(result.remainingHolds.some((b) => b.affects === 'total'))
    assert.ok(!('supply' in result || 'exports' in result || 'permission' in result))
    assert.equal(result.totalAUD, null)
    assert.doesNotMatch(JSON.stringify(result), /Test smart meter qualification/)
    assert.deepEqual(result, JSON.parse(JSON.stringify(result)))
  })
})

describe('Import approvals and scope', () => {
  it('test approvals never substitute for live decisions, or vice versa', () => {
    for (const change of ['purpose', 'kind'] as const) {
      const { record, run, bind } = setup()
      if (change === 'purpose') record.decision.purpose = 'human'
      else record.approval.kind = 'human'
      bind()
      assert.equal(run().imports.reason, 'invalid-timed-register')
    }
    const { req, run } = setup()
    Object.assign(req, { clock: 'LOCAL' })
    assert.throws(run, /clock/)
  })

  it('reject changed capture, decision, supporting bytes or missing document', () => {
    const { source, req, register, record, run } = setup()
    assert.equal(
      rehearseTimed(source, at, req, register, () => reference).imports.reason,
      'evidence-mismatch',
    )
    assert.equal(
      rehearseTimed(source, at, req, register, () => {
        throw Error('missing')
      }).imports.reason,
      'missing-evidence',
    )
    source.raw = Buffer.concat([source.raw, Buffer.from(' ')])
    assert.equal(run().imports.reason, 'source-mismatch')
    record.decision.rationale = 'new interpretation'
    assert.equal(run().imports.reason, 'decision-mismatch')
  })

  it('two active interpretations conflict even with distinct decision digests', () => {
    const { register, run, pin } = setup()
    register.imports.push(exercise(pin, 'AEST').register.imports[0]!)
    assert.equal(run().imports.reason, 'conflict')
    assert.equal(run().imports.amountAUD, null)
  })

  it('archive, approval, sign-up, and component validity are independent', () => {
    const { source, record, run, bind } = setup()
    source.archiveDate = '2026-12-18'
    assert.equal(run().imports.status, 'checked')
    source.archiveDate = '2027-01-01'
    assert.equal(run().imports.reason, 'stale-archive')
    source.archiveDate = '2026-12-24'
    record.approval.state = 'revoked'
    assert.equal(run().imports.reason, 'no-current-approval')
    record.approval.state = 'approved'
    record.approval.expiresAt = at
    assert.equal(run().imports.reason, 'no-current-approval')
    record.approval.expiresAt = '2026-12-27T00:00:00Z'
    record.decision.signupTo = at
    bind()
    assert.equal(run().imports.reason, 'outside-validity')
    record.decision.signupTo = '2026-12-27T00:00:00Z'
    record.decision.effectiveTo = '2026-12-26T13:29:59Z'
    bind()
    assert.equal(run().imports.reason, 'outside-validity')
    record.decision.effectiveTo = '2026-12-26T13:30:00Z'
    bind()
    assert.equal(run().imports.status, 'checked')
  })

  it('an explicit network, known service conditions and exact eligibility are mandatory', () => {
    for (const key of ['networkTariff', 'smartMeter', 'distributor', 'meterType']) {
      const { req, run } = setup()
      Object.assign(req.profile.site, { [key]: null })
      assert.equal(run().imports.reason, 'site-mismatch')
    }
    for (const key of Object.keys(timedRequest('LOCAL').conditions)) {
      const { req, run } = setup()
      Reflect.deleteProperty(req.conditions, key)
      assert.equal(run().imports.reason, 'unconfirmed-services')
    }
    const { c, bind, run } = setup()
    c['terms'] = 'Only available on a specific network tariff'
    bind()
    assert.equal(run().imports.reason, 'eligibility')
  })

  it('a new digest cannot make incomplete or inconsistent interpretations executable', () => {
    for (const patch of [
      { clock: 'AEST' },
      { reset: '28 days' },
      { stacking: 'allowed' },
      { tailPath: '/elsewhere' },
      { path: '/elsewhere' },
      { windowEnd: 'exclusive' },
      { tax: 'inclusive' },
      { qualification: '/other' },
      { price: '0.02' },
      { conflicts: [] },
    ]) {
      const { record, run, bind } = setup()
      Object.assign(record.decision, patch)
      bind()
      assert.equal(run().imports.reason, 'invalid-timed-register')
    }
    const { record, run, bind } = setup()
    record.decision.evidence[0]!.sections.pop()
    bind()
    assert.equal(run().imports.reason, 'invalid-timed-register')
  })
})

describe('Import schedules and trace integrity', () => {
  it('additional tiers, wrong units, changed windows, circuits and conflicting tails stay held', () => {
    for (const change of [
      'extra tier',
      'unit',
      'window',
      'controlled',
      'tail',
      'period',
      'limit',
      'clock',
      'incentive',
    ]) {
      const { bands, c, bind, run } = setup()
      const rates = bands[3]!['rates'] as Record<string, unknown>[]
      switch (change) {
        case 'extra tier':
          rates.push({ unitPrice: '0.01', measureUnit: 'KWH' })
          break
        case 'unit':
          rates[0]!['measureUnit'] = 'KVA'
          break
        case 'window':
          bands[0]!['timeOfUse'] = bands[1]!['timeOfUse']
          break
        case 'controlled':
          c['controlledLoad'] = [{}]
          break
        case 'tail':
          rates[1]!['unitPrice'] = '0.5344'
          break
        case 'period':
          bands[3]!['period'] = 'P28D'
          break
        case 'limit':
          rates[0]!['volume'] = 5
          break
        case 'clock':
          c.tariffPeriod[0]!['timeZone'] = 'LOCAL'
          break
        case 'incentive':
          c['incentives'] = [{}]
          break
      }
      bind()
      assert.equal(run().imports.reason, 'unsupported-contract', change)
    }
  })

  it('exports, gaps and readings spanning a window never produce an import amount', () => {
    const { req, run } = setup()
    req.trace.exportWh[3] = 1
    assert.equal(run().imports.reason, 'exports')
    req.trace.exportWh[3] = 0
    req.trace.importWh.pop()
    assert.equal(run().imports.reason, 'incomplete-trace')
    req.trace = {
      intervalMinutes: 120,
      importWh: Array<number>(12).fill(1000),
      exportWh: Array<number>(12).fill(0),
    }
    assert.equal(run().imports.reason, 'unaligned-trace')
  })

  it('local autumn fallback bills both 2 am hours without resetting the daily block', () => {
    const { req, run } = setup()
    req.start = '2027-04-03T13:30:00Z'
    req.end = '2027-04-04T14:30:00Z'
    req.trace.importWh = Array<number>(50).fill(0)
    req.trace.exportWh = Array<number>(50).fill(0)
    for (const i of [4, 6, 24]) req.trace.importWh[i] = 1000
    const { imports } = run()
    assert.equal(imports.status, 'checked')
    assert.equal(imports.amountAUD, '0.3')
    assert.equal(imports.days.length, 1)
    assert.equal(imports.days[0]!.unusedWh, 49000)
  })

  it('illustrative tax is applied once to exact imports before rounding', () => {
    const { req, run } = setup()
    req.trace.importWh.fill(0)
    req.trace.importWh[0] = 16
    req.trace.importWh[12] = 8
    // 0.0024 + 0.0025576 rounds to zero first, but 1.1 times the sum rounds up.
    const { imports } = run()
    assert.equal(imports.amountAUD, '0.0049576')
    assert.equal(imports.withAssumedGST, '0.01')
  })
})
