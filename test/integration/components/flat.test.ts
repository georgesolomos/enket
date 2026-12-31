import { describe, it, type TestContext } from 'node:test'
import type { RequestSpec } from '../../../src/ingest/source.ts'
import assert from 'node:assert/strict'
import { createTempDirectory } from '../../helpers/temp-directory.ts'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { at } from '../../../audit/sapn/pilot.ts'
import { example } from '../../../examples/opportunities.ts'
import { canonical, hash, put, atomic } from '../../../src/ingest/store.ts'
import { refresh } from '../../../src/ingest/snapshot.ts'
import { checkCachedFlat, rehearseFlat } from '../../../src/components/flat.ts'
import { testRegister, request, reference } from '../../../audit/sapn/components.ts'

const listing = { ...example, brand: 'example', planId: 'fixture@EME', endpoint: 'example' }
const data = {
  ...listing,
  electricityContract: {
    ...example.electricityContract,
    pricingModel: 'SINGLE_RATE',
    paymentOption: ['DIRECT_DEBIT'],
    fees: [{ type: 'PAPER_BILL' }],
    tariffPeriod: [
      {
        rateBlockUType: 'singleRate',
        dailySupplyChargeType: 'SINGLE',
        dailySupplyCharge: '1.63682909',
        startDate: '07-01',
        endDate: '06-30',
        singleRate: { period: 'P1D', rates: [{ unitPrice: '0.38100273' }] },
      },
    ],
  },
}
const raw = Buffer.from(JSON.stringify({ data }))
function fixture() {
  const source = { raw, listing, archiveDate: '2026-12-24' }
  const pin = {
    endpoint: listing.endpoint,
    planId: listing.planId,
    lastUpdated: listing.lastUpdated,
    sha256: hash(raw),
  }
  const register = testRegister(pin)
  const input = structuredClone(request)
  const run = () => rehearseFlat(source, at, input, register, () => reference)
  return { source, register, input, run }
}
type Result = ReturnType<typeof rehearseFlat>
function withheld(result: Result) {
  assert.equal(result.supply.amountAUD, null)
  assert.equal(result.imports.amountAUD, null)
  assert.equal(result.subtotalExGST, null)
  assert.equal(result.subtotalWithAssumedGST, null)
  assert.equal(result.totalAUD, null)
}

describe('historical flat component checks', () => {
  it('retains an exact approved amount from an older capture', () => {
    const { source, run } = fixture()
    source.archiveDate = '2026-12-18'
    assert.equal(run().supply.amountAUD, '1.63682909')
  })

  it('changed bytes, a different identity, and a future capture invalidate the check', () => {
    for (const change of [
      { raw: Buffer.concat([raw, Buffer.from(' ')]) },
      { listing: { ...listing, endpoint: 'other' } },
      { archiveDate: '2026-12-26' },
    ]) {
      const { source, run } = fixture()
      Object.assign(source, change)
      withheld(run())
    }
  })

  it('a different distributor, location, tariff or unknown meter cannot inherit the decision', () => {
    for (const change of [
      { distributor: 'Other' },
      { networkTariff: 'Other' },
      { networkTariff: null },
      { smartMeter: null },
      { meterType: 'Type 4a' },
      { postcode: '5001' },
      { timeZone: 'Australia/Sydney' },
    ]) {
      const { input, run } = fixture()
      Object.assign(input.profile.site, change)
      withheld(run())
    }
  })

  it('no favourable defaults for unknown or incompatible private service answers', () => {
    for (const key of Object.keys(request.conditions)) {
      const { input, run } = fixture()
      Object.assign(input.conditions, { [key]: null })
      withheld(run())
      assert.deepEqual(run().serviceChecks, [key])
      Reflect.deleteProperty(input.conditions, key)
      withheld(run())
    }
    for (const change of [
      { customer: 'new' },
      { controlledLoad: true },
      { delivery: 'paper' },
      { payment: 'card' },
      { optionalServices: true },
      { benefitEnrolment: true },
    ]) {
      const { input, run } = fixture()
      Object.assign(input.conditions, change)
      withheld(run())
    }
  })

  it('one invalid decision cannot suppress the independent component', () => {
    for (const change of [
      { state: 'provisional' },
      { state: 'revoked' },
      { expiresAt: at },
      { approvedAt: '2026-12-26T00:00:00Z' },
      { reviewer: '' },
      { kind: 'human' },
      { decisionSha256: '0'.repeat(64) },
    ]) {
      const { register, run } = fixture()
      Object.assign(register.imports[0]!.approval, change)
      const result = run()
      assert.equal(result.imports.amountAUD, null)
      assert.equal(result.supply.amountAUD, '1.63682909')
      assert.equal(result.subtotalExGST, null)
    }
    const { register, run } = fixture()
    register.supply.length = 0
    assert.equal(run().imports.amountAUD, '1.52401092')
    assert.equal(run().supply.amountAUD, null)
    Reflect.deleteProperty(register, 'supply')
    assert.equal(run().imports.amountAUD, '1.52401092')
  })

  it('reject changed approval content, unsupported effects, tax and dates even with a new digest', () => {
    for (const change of [
      { tax: 'inclusive' },
      { adapter: 2 },
      { amount: '0.01' },
      { path: '/electricityContract/fees' },
      { effect: 'clear-fees' },
      { signupTo: at },
      { signupFrom: '2026-12-26T00:00:00Z' },
      { effectiveTo: '2026-12-26T13:29:59Z' },
      { effectiveFrom: '2026-12-25T13:31:00Z' },
      { lastUpdated: '2026-07-01T00:00:00Z' },
      { planId: 'variant' },
      { clock: 'AEST' },
    ]) {
      const { register, run } = fixture()
      const record = register.imports[0]!
      Object.assign(record.decision, change)
      record.approval.decisionSha256 = hash(canonical(record.decision))
      assert.equal(run().imports.amountAUD, null, JSON.stringify(change))
    }
    const { register, run } = fixture()
    register.supply[0]!.decision.rationale = 'Altered after review'
    assert.equal(run().supply.amountAUD, null)
  })

  it('conflicting approvals and missing or substituted supporting documents fail closed', () => {
    const { source, register, run } = fixture()
    const other = structuredClone(register.supply[0]!)
    other.decision.id = 'second'
    other.approval.decisionSha256 = hash(canonical(other.decision))
    register.supply.push(other)
    assert.equal(run().supply.reason, 'conflict')
    assert.equal(run().imports.amountAUD, '1.52401092')
    for (const read of [
      () => Buffer.from('replacement'),
      () => {
        throw Error('absent')
      },
    ]) {
      withheld(rehearseFlat(source, at, request, register, read))
    }
  })

  it('a partial day or nonzero exports cannot enter the flat experiment', () => {
    const { input, run } = fixture()
    input.start = '2026-12-25T14:30:00Z'
    input.trace.intervalMinutes = 1380
    withheld(run())
    const second = fixture()
    second.input.trace.exportWh[0] = 1
    withheld(second.run())
  })

  it('the historical rehearsal reproduces the subtotal, contains no permissions and retains fee and export holds', () => {
    const { run } = fixture()
    const result = run()
    assert.equal(result.mode, 'test')
    assert.equal(result.supply.amountAUD, '1.63682909')
    assert.equal(result.imports.amountAUD, '1.52401092')
    assert.equal(result.subtotalExGST, '3.16084001')
    assert.equal(result.subtotalWithAssumedGST, '3.48')
    assert.equal(result.totalAUD, null)
    assert.deepEqual(
      result.originalHolds.map((b) => b.affects),
      ['imports', 'exports', 'total'],
    )
    assert.deepEqual(
      result.remainingHolds.map((b) => b.affects),
      ['exports', 'total'],
    )
    assert.equal(result.imports.resolved[0]?.path, '/electricityContract/tariffPeriod/0/singleRate')
    assert.doesNotMatch(
      JSON.stringify(result),
      /"(?:terms|conditions|profile|reviewer|rationale|statement|permission)":/,
    )
    assert.equal(
      data.electricityContract.tariffPeriod[0]!.singleRate.rates[0]!.unitPrice,
      '0.38100273',
    )
  })

  it('a revoked duplicate cannot leave an older copy of the same approval active', () => {
    const { register, run } = fixture()
    const revoked = structuredClone(register.supply[0]!)
    revoked.approval.state = 'revoked'
    register.supply.push(revoked)
    assert.equal(run().supply.reason, 'conflict')
    assert.equal(run().imports.amountAUD, '1.52401092')
  })

  it('an unrelated demand charge, explicit unit or volume never gets an import default', () => {
    for (const change of [
      { demandCharges: [{}] },
      { singleRate: { period: 'P1D', rates: [{ unitPrice: '0.38100273', measureUnit: 'KWH' }] } },
      { singleRate: { period: 'P1D', rates: [{ unitPrice: '0.38100273', volume: 10 }] } },
    ]) {
      const { source, register, run } = fixture()
      const variant = structuredClone(data)
      Object.assign(variant.electricityContract.tariffPeriod[0]!, change)
      source.raw = Buffer.from(JSON.stringify({ data: variant }))
      for (const record of [...register.supply, ...register.imports]) {
        record.decision.sha256 = hash(source.raw)
        record.approval.decisionSha256 = hash(canonical(record.decision))
      }
      const result = run()
      assert.equal(result.supply.amountAUD, '1.63682909')
      assert.equal(result.imports.amountAUD, null)
      assert.equal(result.imports.resolved.length, 0)
    }
  })

  it('tax rounds once from exact arithmetic even when displayed components would give a different cent', () => {
    const { source, register, run, input } = fixture()
    const variant = structuredClone(data)
    const period = variant.electricityContract.tariffPeriod[0]!
    period.dailySupplyCharge = '0.049'
    period.singleRate.rates[0]!.unitPrice = '0.000999999999999999'
    input.trace.importWh = [1000]
    source.raw = Buffer.from(JSON.stringify({ data: variant }))
    for (const record of [...register.supply, ...register.imports]) {
      record.decision.sha256 = hash(source.raw)
      record.approval.decisionSha256 = hash(canonical(record.decision))
    }
    const result = run()
    assert.equal(result.subtotalExGST, '0.05')
    assert.equal(result.subtotalWithAssumedGST, '0.05')
    assert.equal(result.totalAUD, null)
  })
})

describe('live flat component checks', () => {
  // The system clock and the fictional register both belong to this test.
  async function createArchive(t: TestContext) {
    t.mock.timers.enable({ apis: ['Date'], now: Date.parse(at) })
    const root = createTempDirectory(t)
    const { endpoint, planId } = listing
    const list = Buffer.from(
      JSON.stringify({ data: { plans: [listing] }, meta: { totalRecords: 1, totalPages: 1 } }),
    )
    const options = {
      root,
      endpoints: [endpoint],
      delayMs: 0,
      reader: async ({ version }: RequestSpec) => (version === 1 ? list : raw),
    }
    await refresh(options)
    put(root, reference)
    const { register, input } = fixture()
    const check = () => checkCachedFlat(root, endpoint, planId, input)
    const save = () => atomic(join(root, 'components', hash(raw) + '.json'), register)
    return { options, input, register, check, save }
  }

  // Simulate the trusted local reviewer on a fictional offer in a temp directory only.
  function recordApproval(register: ReturnType<typeof testRegister>, expiresAt: string) {
    for (const record of [...register.supply, ...register.imports]) {
      record.approval.kind = 'human'
      record.approval.expiresAt = expiresAt
      record.decision.purpose = 'human'
      record.approval.decisionSha256 = hash(canonical(record.decision))
    }
  }

  it('holds a corrupt register without changing the archive', async (t) => {
    const { options, check, save } = await createArchive(t)
    save()
    writeFileSync(join(options.root, 'components', hash(raw) + '.json'), '{')
    const result = await check()
    withheld(result)
    assert.equal(result.supply.reason, 'missing-or-invalid-register')
  })
  it('rejects a missing register, test decisions and a register supplied by the household', async (t) => {
    const { options, input, register, check, save } = await createArchive(t)
    withheld(await check())
    save()
    withheld(await check())

    for (const record of [...register.supply, ...register.imports]) record.approval.kind = 'human'
    save()

    assert.equal((await check()).supply.reason, 'decision-mismatch')
    await assert.rejects(
      checkCachedFlat(options.root, listing.endpoint, listing.planId, { ...input, register }),
      /register/,
    )
  })

  it('rechecks revocation on each read and keeps the independently approved supply', async (t) => {
    const { register, check, save } = await createArchive(t)
    recordApproval(register, '2026-12-27T00:00:00Z')
    save()
    const observed = await check()
    assert.equal(observed.mode, 'human')
    assert.equal(observed.subtotalWithAssumedGST, '3.48')

    register.imports[0]!.approval.state = 'revoked'
    save()
    const revoked = await check()

    assert.equal(revoked.imports.reason, 'no-current-approval')
    assert.equal(revoked.supply.amountAUD, '1.63682909')
    assert.equal(revoked.subtotalWithAssumedGST, null)
  })

  it('withholds an expired approval even while the capture is fresh', async (t) => {
    const { register, check, save } = await createArchive(t)
    recordApproval(register, '2026-12-27T00:00:00Z')
    save()
    t.mock.timers.setTime(Date.parse('2026-12-26T23:59:59.999Z'))
    assert.equal((await check()).supply.amountAUD, '1.63682909')

    t.mock.timers.setTime(Date.parse('2026-12-27T00:00:00Z'))
    assert.equal((await check()).supply.reason, 'no-current-approval')
  })

  it('keeps an older capture usable within its explicit approval', async (t) => {
    const { register, check, save, options } = await createArchive(t)
    recordApproval(register, '2027-01-03T00:00:00Z')
    save()
    t.mock.timers.setTime(Date.parse('2026-12-31T23:59:59.999Z'))
    assert.equal((await check()).supply.amountAUD, '1.63682909')

    t.mock.timers.setTime(Date.parse('2027-01-01T00:00:00Z'))
    assert.equal((await check()).supply.amountAUD, '1.63682909')

    await refresh(options)
    assert.equal((await check()).supply.amountAUD, '1.63682909')
  })

  it('withholds a recent capture immediately after a failed refresh', async (t) => {
    const { register, check, save, options } = await createArchive(t)
    recordApproval(register, '2026-12-27T00:00:00Z')
    save()
    assert.equal((await check()).supply.amountAUD, '1.63682909')

    await refresh({
      ...options,
      reader: async () => {
        throw Error('offline')
      },
    })

    assert.equal((await check()).supply.reason, 'stale-capture')
  })
})

it('holds sub-minute traces and invalid decision instants', () => {
  const { input, source, register, run } = fixture()
  for (const key of ['start', 'end'] as const)
    input[key] = new Date(Date.parse(input[key]) + 1000).toISOString()
  const r = run()
  withheld(r)
  assert.equal(r.imports.reason, 'incomplete-trace')
  const invalid = rehearseFlat(source, 'invalid', request, register, () => reference)
  withheld(invalid)
  assert.equal(invalid.supply.reason, 'invalid-instant')
})
