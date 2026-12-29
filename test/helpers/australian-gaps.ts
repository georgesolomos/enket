import assert from 'node:assert/strict'
import { decimalNumber } from './assertions.ts'
import {
  ask,
  loaded,
  offer,
  season,
  timed,
  type Journey,
  type Visit,
} from './australian-journeys.ts'

// A known discrepancy is never an accepted answer. Require an exact known
// observation in CI, fail on a new outcome (including a fix), and expose the
// unsatisfied household expectations directly in the strict replay.
export const gaps: Journey[] = []
function gap(
  name: string,
  expected: string,
  known: string,
  observe: (visit: Visit) => Promise<string>,
) {
  assert.notEqual(expected, known)
  gaps.push({
    name,
    async run(visit) {
      const actual = await observe(visit)
      if (process.env['ENKET_STRICT_ACCEPTANCE'] === '1') assert.equal(actual, expected, name)
      else assert.equal(actual, known, 'Reconcile changed result against ' + expected)
    },
  })
}

const store = { solar: false, battery: true }
const solar = { solar: true, battery: false }
const rejected = 'unsupported input'
gap('Zero export reverses the annual choice', '-40.15', rejected, async (visit) => {
  const q = ask('5000', solar)
  const original = await loaded(visit, q)
  const current = offer(original, 'BASE').facts.key
  const alternative = offer(original, 'EXPORT').facts.key
  const allowed = await loaded(visit, { ...q, current, storedSales: 'decline' })
  assert.equal(allowed.reference?.status, 'indicative')
  assert.equal(allowed.reference.savingsAUD[alternative], '637.82')
  const home = { ...q.home, exportLimitKW: 0 }
  const limited = await visit({ ...q, home, current })
  if ('failed' in limited) return rejected
  const ref = limited.result?.comparison.reference
  assert.equal(ref?.status, 'indicative')
  const savings = ref.savingsAUD[alternative]
  assert.ok(savings)
  return savings
})

// Fixed 6 kWh, three-hour refill. At 1.99 kW even an otherwise
// empty connection cannot take it. Reserve must leave 5.70 kWh.
for (const [field, value, expected] of [
  ['importLimitKW', 1.99, 'no full refill'],
  ['importLimitKW', 2, 'full refill'],
  ['importLimitKW', 2.01, 'full refill'],
  ['reserveKWh', 26.3, 'full refill'],
  ['reserveKWh', 26.31, 'no full refill'],
  ['reserveKWh', 32, 'no full refill'],
] as const)
  gap(field + ' ' + value, expected, rejected, async (visit) => {
    const q = ask('0800', store)
    const home = { ...q.home, [field]: value }
    const reply = await visit({ ...q, home })
    if ('failed' in reply) return rejected
    assert.ok(reply.result)
    const day = timed(reply.result.comparison).day
    assert.ok(day)
    return day.gridRefill?.inputKWh === 6 ? 'full refill' : 'no full refill'
  })

for (const [field, value, expected] of [
  ['heatingKW', 3, '9 kWh in the window'],
  ['eveningKWh', 2, 'at most 2 kWh displaced'],
  ['solarYieldKWhPerKW', 0, 'no solar charge'],
] as const)
  gap(field + ' ' + value, expected, rejected, async (visit) => {
    const q =
      field === 'eveningKWh'
        ? ask('0800', store)
        : ask('4005', field === 'heatingKW' ? store : undefined)
    const home = { ...q.home, [field]: value }
    const reply = await visit({ ...q, home })
    if ('failed' in reply) return rejected
    assert.ok(reply.result)
    const c = reply.result.comparison
    if (field === 'eveningKWh') {
      const day = timed(c).day
      assert.ok(day)
      assert.equal(day.generalUseKWh.evening, 2)
      if (day.gridRefill) assert.ok(decimalNumber(day.gridRefill.deliveredKWh) <= 2)
    } else {
      assert.equal(c.coverage, 'dated')
      const june = Object.values(c.versions)[0]!.datedExamples.june
      assert.equal(june.status, 'indicative')
      if (field === 'heatingKW') assert.equal(june.charging.houseKWh, '9')
      else assert.equal(june.charging.solarChargeKWh, '0')
    }
    return expected
  })

gap('Free-only refusal keeps a paid top-up', 'paid only', rejected, async (visit) => {
  const q = ask('5000', store)
  const home = { ...q.home, freeCharging: 'decline' }
  const reply = await visit({ ...q, home })
  if ('failed' in reply) return rejected
  assert.ok(reply.result)
  const day = season(reply.result.comparison, 'FREE')
  assert.equal(day.freeChargeKWh, '0')
  return decimalNumber(day.paidChargeKWh) > 0 ? 'paid only' : 'no paid refill'
})

gap('Inspect a saved unranked timed example', 'active', 'unavailable', async (visit) => {
  const q = ask('6000')
  const key = timed(await loaded(visit, q)).facts.key
  const c = await loaded(visit, { ...q, current: key, starredKeys: [key], shortlistOnly: true })
  assert.ok(c.versions[key])
  assert.deepEqual(c.reference, { key, status: 'held', reasons: ['strategy-example'] })
  const retained = c.filters.retained.find((r) => r.key === key)
  assert.ok(retained?.starred)
  return retained.status
})
gap('A useful ACT example needs an inspection list', 'visible', 'hidden', async (visit) => {
  const c = await loaded(visit, ask('2601'))
  assert.equal(Object.keys(c.versions).length, 1)
  assert.deepEqual(c.comparison.comparableKeys, [])
  return c.comparison.displayKeys.length ? 'visible' : 'hidden'
})
gap('Disputed enrolment permits inspection only', 'inspect only', 'suggested', async (visit) => {
  const q = ask('5000')
  const c = await loaded(visit, q)
  const row = offer(c, 'DISPUTED')
  const key = row.facts.key
  const pin = await loaded(visit, { ...q, current: key })
  assert.deepEqual(pin.reference, { key, status: 'held', reasons: ['adjusted-imports'] })
  assert.equal(season(pin, 'DISPUTED').creditAUD, '1.225')
  return c.recommendations.suggestedKeys.includes(key) ? 'suggested' : 'inspect only'
})
for (const noVppOnly of [true, false])
  gap(
    'Required participation refused, filter ' + noVppOnly,
    'inspect only',
    'suggested',
    async (visit) => {
      const q = ask('5000', store)
      const key = offer(await loaded(visit, q), 'FREE').facts.key
      const c = await loaded(visit, {
        ...q,
        starredKeys: [key],
        shortlistOnly: true,
        vpp: 'decline',
        noVppOnly,
      })
      assert.equal(c.filters.byKey[key]?.vppParticipation, 'assumed-required')
      assert.ok(c.versions[key])
      return c.recommendations.suggestedKeys.includes(key) ? 'suggested' : 'inspect only'
    },
  )
gap(
  'Known excess should preserve winter gross purchases',
  '5.016',
  'daily-tier-unconfirmed',
  async (visit) => {
    const row = offer(
      await loaded(visit, ask('5000', { solar: false, battery: false })),
      'DISCOUNT',
    )
    assert.ok('winter' in row && 'purchasesAUD' in row.winter)
    if (row.winter.netAUD.status === 'held') return row.winter.netAUD.reasons.join(',')
    // (8 × .40 + 4 × .20 + 2.8 × .20) × 1.1
    assert.ok(row.winter.purchasesAUD)
    return row.winter.purchasesAUD
  },
)
gap(
  'Set and forget must distinguish paid hypotheticals',
  'labelled',
  'unlabelled',
  async (visit) => {
    const c = await loaded(visit, { ...ask('6000'), strategy: 'set-and-forget' })
    const refill = timed(c).day?.gridRefill
    assert.equal(refill?.purchasesAUD, '3.7808')
    return 'selected' in refill && refill.selected === false ? 'labelled' : 'unlabelled'
  },
)
gap(
  'A second SA postcode needs its own coverage status',
  'no-reviewed-plans',
  'unsupported',
  async (visit) => {
    const reply = await visit(ask('5006'))
    assert.ok('route' in reply && reply.result)
    assert.equal(Object.keys(reply.result.comparison.versions).length, 0)
    return reply.result.comparison.coverage
  },
)

gap(
  'Closed to new customers still allows a current-plan lookup',
  'inspect only',
  'suggested',
  async (visit) => {
    const q = ask('5000')
    const c = await loaded(visit, q)
    const row = offer(c, 'CLOSED')
    assert.ok('checks' in row && row.checks.some((check) => check === 'closed-to-new-customers'))
    const key = row.facts.key
    const saved = await loaded(visit, { ...q, current: key, lookup: { planId: 'CLOSED1@EME' } })
    assert.deepEqual(saved.lookup, [key])
    assert.equal(saved.reference?.status, 'held')
    return c.recommendations.suggestedKeys.includes(key) ? 'suggested' : 'inspect only'
  },
)
