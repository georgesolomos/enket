import type { Schedule, Period } from '../../../src/national/schedule.ts'
import type { Recurring } from '../../../src/national/terms.ts'
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { annualEdition, sites } from '../../fixtures/annual.ts'
import { australianEdition } from '../../fixtures/australia.ts'
import { detailedYear, dollar, type Tariff, type Household } from '../../helpers/year-ledger.ts'
import { createStaticCatalogue } from '../../../src/national/snapshot.ts'
import { recurringCosts } from '../../../src/national/recurring.ts'
import { kWh, aud } from '../../../src/national/day.ts'
import { scale } from '../../../src/billing/money.ts'

const profiles = [
  { solar: false, battery: false },
  { solar: false, battery: true },
  { solar: true, battery: false },
  { solar: true, battery: true },
]
const portable = await australianEdition()
const supplement = await annualEdition()

// Independently describe the same synthetic ledger instructions as dated
// exceptions. No retailer default is inferred from the sampled hours.
function matchedSchedule(r: Recurring): Schedule {
  const { night, midday, shoulder, peak, window: w } = r.imports!
  const rule = (from: string, until: string, price: string): Period => ({
    from,
    until,
    days: 'daily',
    price,
  })
  const noon = rule(w?.from ?? '11:00', '15:00', midday)
  if (w) noon.allowance = { firstKWh: w.dailyKWh!, excess: w.excessAUDPerKWh }
  const periods = [rule('00:00', '06:00', night), rule('16:00', '20:00', peak), noon]
  if (w?.from === '12:00') periods.push(rule('11:00', '12:00', shoulder))
  const schedule: Schedule = {
    clock: 'LOCAL',
    buy: { default: null, periods },
    sell: { default: null, periods: [rule('08:00', '16:00', r.directAUDPerKWh!)] },
  }
  if (r.sale) {
    const sale = r.sale
    schedule.stored = {
      default: null,
      periods: [
        {
          ...rule(sale.from, sale.until, sale.first),
          allowance: { firstKWh: sale.firstKWh, excess: sale.tail },
        },
      ],
    }
  }
  return schedule
}
function verifyFlows(
  year: ReturnType<typeof recurringCosts>,
  ledger: ReturnType<typeof detailedYear>,
  id: string,
) {
  const { totals, unit, start } = ledger
  const samples = [...year.summer.samples, ...year.winter.samples]
  const sum = (read: (x: (typeof samples)[number]) => bigint) =>
    samples.reduce((n, x) => n + x.weight * read(x), 0n)
  assert.equal(
    sum(() => 1n),
    365n,
  )
  const december = year.summer.samples.at(-1)!
  const delivered = december.buys.delivered!
  assert.equal((delivered > 8n * kWh ? delivered - 8n * kWh : 0n) * unit, start * kWh)
  const actual = {
    eveningImports: sum((x) => x.buys.peak!),
    overnightImports: sum((x) => x.buys.night!),
    clipped: sum((x) => x.day.sun.clipped),
    paid: sum((x) => x.buys.paidCharge!),
    free: sum((x) => x.buys.freeCharge!),
    pv: sum((x) => x.day.solarCharge + x.exports.storedInput),
    sale: sum((x) => x.exports.sold),
    direct: sum((x) => x.exports.direct),
    midday: sum((x) => x.day.midday),
  }
  for (const field of Object.keys(actual) as (keyof typeof actual)[])
    assert.equal(actual[field] * unit, totals[field] * kWh, id + ' ' + field)
}
async function verify(
  files: Map<string, string>,
  home: Household,
  postcode: string,
  offset: string,
  supply?: number,
) {
  const plans: Tariff[] =
    supply === undefined ? ['BASE', 'FREE', 'EXPORT', 'DISCOUNT'] : ['Flat', 'Timed']
  if (supply === undefined && home.solar && home.battery) plans.push('REWARD')
  const expected = plans
    .map((plan) => {
      const ledger = detailedYear(plan, home)
      const change = plan === 'Timed' ? (BigInt(supply! - 100) * 365n * dollar) / 100n : 0n
      const id = supply === undefined ? plan + '1@EME' : plan
      return { ...ledger, id, cost: ledger.cost + change }
    })
    .sort((a, b) => (a.cost === b.cost ? 0 : a.cost < b.cost ? -1 : 1))
  const session = createStaticCatalogue(async (path) => {
    const body = files.get(path)
    assert.ok(body)
    return body
  })
  const at = '2027-01-01T00:00:00' + offset
  await session.refresh(postcode)
  const query = { home: { postcode, ...home }, at }
  const result = session.compare(query).result!.comparison
  const { versions, comparison, assumptions } = result
  const ranked = comparison.comparableKeys.map((k) => versions[k]!.facts.planId)
  assert.deepEqual(
    ranked,
    expected.map((x) => x.id),
  )
  assert.equal(versions[comparison.annualPick!]!.facts.planId, expected[0]!.id)
  assert.equal(
    Object.values(versions).filter((r) => r.annualAUD.status === 'indicative').length,
    expected.length,
  )
  for (const ledger of expected) {
    const { id, cost } = ledger
    const row = Object.values(versions).find((r) => r.facts.planId === id)!
    assert.equal(row.facts.kind, 'recurring')
    assert.deepEqual(row.blocks, [])
    assert.equal(row.eligibility, 'needs-confirmation')
    const year = recurringCosts(row.facts, assumptions, '2027-01-01', Date.parse(at))
    assert.notEqual(year.annual, null)
    // Cross multiply before display rounding. Require exact agreement, a
    // stronger regression check than the independent inclusive $50 target.
    assert.equal(year.annual! * dollar, cost * kWh * scale * 10n, id)
    assert.deepEqual(row.annualAUD, { status: 'indicative', value: aud(year.annual!) })
    verifyFlows(year, ledger, id)
    const scheduled = recurringCosts(
      {
        ...row.facts,
        imports: null,
        directAUDPerKWh: null,
        sale: null,
        schedule: matchedSchedule(row.facts),
      },
      assumptions,
      '2027-01-01',
      Date.parse(at),
    )
    assert.equal(scheduled.annual, year.annual, id + ' timed ledger')
    const first = scheduled.summer.samples[0]!
    assert.ok('activity' in first)
    assert.equal(first.activity.opening * ledger.unit, ledger.start * kWh)
    verifyFlows(scheduled, ledger, id)
    const pinned = session.compare({ ...query, current: row.facts.key }).result!.comparison
      .reference
    assert.equal(pinned?.status, 'indicative')
    const alternatives = expected.filter((other) => other.id !== id)
    assert.equal(Object.keys(pinned.differences).length, alternatives.length)
    for (const other of alternatives) {
      const key = Object.values(versions).find((r) => r.facts.planId === other.id)!.facts.key
      const distance = cost > other.cost ? cost - other.cost : other.cost - cost
      assert.equal(pinned.differences[key]?.close, distance < 50n * dollar)
      assert.equal(pinned.differences[key]?.tie, cost === other.cost)
    }
  }
}
describe('2027 conditional estimates against the dated ledger', () => {
  for (const home of profiles) {
    const label = JSON.stringify(home)
    it('Portable Adelaide ' + label, () => verify(portable, home, '5000', '+10:30'))
    for (const [code, name, , offset, cents] of sites)
      it(name + ' supplement ' + label, () => verify(supplement, home, code, offset, cents))
  }
})
