import assert from 'node:assert/strict'
import { it } from 'node:test'
import { at, recurring, settings } from '../../test/fixtures/national.ts'
import { access, visible } from './access.ts'
import { request, assumptions, type Query } from './request.ts'
function inspect(r: ReturnType<typeof recurring>, q: Query) {
  return access(r, assumptions(q, undefined), q.circuit)
}

const home = { postcode: '2113', solar: false, battery: true }
it('keeps control refusal independent of membership and search', () => {
  const r = recurring()
  r.vpp = 'optional'
  r.retailerControl = 'required'
  const q = request.parse({ at, home, retailerControl: 'decline', search: 'buy' })
  assert.equal(visible(r, q), true)
  assert.deepEqual(inspect(r, q).blocks, ['retailerControl'])
  assert.equal(visible(r, { ...q, shortlistOnly: true }), false)
  assert.deepEqual(inspect(r, { ...q, retailerControl: 'allow' }).blocks, [])
  assert.equal(inspect(r, { ...q, retailerControl: 'allow' }).retailerControlPermission, 'unknown')
})
it('filters compulsory VPP or control terms without recording a refusal', () => {
  const q = request.parse({ at, home, noVppOnly: true })
  const optional = { ...recurring(), vpp: 'optional' as const }
  assert.equal(visible(optional, q), true)
  for (const term of ['vpp', 'retailerControl'] as const) {
    for (const status of ['required', 'assumed-required'] as const) {
      const offer = { ...optional, [term]: status }
      assert.equal(visible(offer, q), false)
      assert.equal(visible(offer, { ...q, noVppOnly: false }), true)
      assert.deepEqual(inspect(offer, q).ownerQuestions, [term])
      assert.deepEqual(inspect(offer, q).blocks, [])
      assert.equal(inspect(offer, q).retailerControlPermission, 'unknown')
    }
  }
})
it('does not infer consent to compulsory grid charging from a preset', () => {
  const r = recurring()
  r.requires = ['grid-charging']
  const q = request.parse({ at, home, strategy: 'maximise-earnings' })
  assert.deepEqual(inspect(r, q).ownerQuestions, ['gridCharging'])
  assert.deepEqual(inspect(r, { ...q, gridCharging: 'decline' }).ownerConflicts, ['gridCharging'])
})
for (const [site, exclusions] of [
  [{ battery: false }, ['grid-charging', 'stored-sales']],
  [{ inverterKW: 0 }, ['grid-charging', 'stored-sales']],
  [{ reserveKWh: 32 }, ['grid-charging', 'stored-sales']],
  [{ importLimitKW: 0 }, ['grid-charging']],
  [{ exportLimitKW: 0 }, ['stored-sales']],
  [{ solar: false }, []],
  [{ solarYieldKWhPerKW: 0 }, []],
] as const) {
  it('separates required equipment from permission at ' + JSON.stringify(site), () => {
    const r = recurring()
    r.requires = ['grid-charging', 'stored-sales']
    const s = settings(site, { gridCharging: 'allow', storedSales: 'allow' })
    const result = access(r, s, 'unsure')
    assert.deepEqual(result.exclusions, exclusions)
    assert.equal(result.gridPermission, 'unknown')
    assert.equal(result.storedExportPermission, 'unknown')
    assert.equal(result.directExportPermission, 'unknown')
    assert.equal(result.rewardEligibility, 'unknown')
  })
}

for (const veto of ['vpp', 'retailerControl', 'gridCharging', 'storedSales'] as const) {
  it('respects a single refusal of compulsory ' + veto, () => {
    const r = recurring()
    r.requires = ['grid-charging', 'stored-sales']
    r.vpp = 'assumed-required'
    r.retailerControl = 'required'
    const s = settings({}, { [veto]: 'decline', strategy: 'maximise-earnings' })
    const result = access(r, s, 'unsure')
    assert.deepEqual(result.blocks, [veto])
    assert.equal(result.ownerQuestions.length, 3)
    assert.equal(result.ownerQuestions.includes(veto), false)
  })
}

it('distinguishes an explicit solar requirement and a free-only refusal', () => {
  const r = recurring()
  r.requires = ['stored-sales', 'solar', 'grid-charging']
  const s = settings({ solar: false, freeCharging: 'decline' })
  assert.deepEqual(access(r, s, 'unsure').blocks, ['solar'])
  r.requires = ['no-solar', 'battery']
  assert.deepEqual(access(r, settings({ battery: false }), 'unsure').blocks, [
    'no-solar',
    'battery',
  ])
})
it('filters general purchases independently of timed sales and missing units', () => {
  const q = request.parse({ at, home, usage: 'single' })
  const r = recurring()
  r.sale = { from: '18:00', until: '21:00', firstKWh: 1, first: '0.1', tail: '0' }
  assert.equal(visible(r, q), false)
  Object.assign(r.imports!, { midday: '0.4', night: '0.400', window: null })
  assert.equal(visible(r, q), true)
  assert.equal(visible(r, { ...q, usage: 'timed' }), false)
  assert.equal(visible({ ...r, imports: null, importHold: 'subscription' }, q), false)
})

it('filters by listed tariff even with equal TOU prices or an all-day volume step', () => {
  const r = recurring()
  r.imports = null
  r.schedule = {
    clock: 'LOCAL',
    buy: { default: '0.375964', periods: [] },
    sell: { default: '0', periods: [] },
  }
  const single = request.parse({ at, home, usage: 'single' })
  const timed = request.parse({ at, home, usage: 'timed' })
  r.pricingModel = 'TIME_OF_USE'
  assert.equal(visible(r, timed), true)
  assert.equal(visible(r, single), false)
  r.schedule.buy = {
    default: null,
    periods: [
      {
        days: 'daily',
        from: '00:00',
        until: '24:00',
        price: '0.412',
        allowance: { firstKWh: 15, excess: '0.435' },
      },
    ],
  }
  r.pricingModel = 'SINGLE_RATE'
  assert.equal(visible(r, timed), false)
  assert.equal(visible(r, single), true)
  delete r.pricingModel
  assert.equal(visible(r, timed), false)
  assert.equal(visible(r, single), true)
  r.schedule.buy.periods[0]!.price = null
  assert.equal(visible(r, single), false)
  assert.equal(visible(r, timed), false)
})

it('filters scheduled prices independently without inventing an evening premium', () => {
  const r = recurring()
  r.imports = null
  r.directAUDPerKWh = null
  const s: NonNullable<typeof r.schedule> = {
    clock: 'LOCAL',
    buy: { default: '0.3', periods: [] },
    sell: { default: '0.05', periods: [] },
  }
  r.schedule = s
  const q = request.parse({ at, home })
  const filter = (options: Partial<Query>) => visible(r, { ...q, ...options })
  assert.equal(filter({ usage: 'single' }), true)
  assert.equal(filter({ eveningBoostOnly: true }), false)
  s.sell.periods.push({ from: '18:00', until: '21:00', price: '0.25', days: 'weekends' })
  assert.equal(filter({ eveningBoostOnly: true, usage: 'single' }), true)
  s.sell.default = null
  assert.equal(filter({ eveningBoostOnly: true }), false)
  assert.equal(filter({ freeHoursOnly: true }), false)
  s.buy.periods.push({
    from: '09:30',
    until: '10:30',
    price: '0',
    days: 'daily',
    allowance: 'uncapped',
  })
  assert.equal(filter({ usage: 'timed', freeHoursOnly: true }), true)
})

it('requires every opt-in without inferring eligibility, equipment, or consent', () => {
  const r = recurring()
  r.signUp = ['Seniors Card', 'electric vehicle']
  const q = request.parse({ at, home })
  assert.deepEqual(inspect(r, q).blocks, ['restricted sign-up'])
  for (const ev of [false, true]) {
    const result = inspect(r, { ...q, includeOffers: { seniors: true, ev } })
    assert.deepEqual(result.blocks, ev ? [] : ['restricted sign-up'])
    assert.equal(result.eligibility, 'needs-confirmation')
    assert.equal(result.retailerControlPermission, 'unknown')
  }
  const both = { ...q, includeOffers: { seniors: true, ev: true } }
  r.signUp.push('qualifying solar purchase')
  assert.deepEqual(inspect(r, both).blocks, ['restricted sign-up'])
  r.requires = ['solar']
  assert.deepEqual(inspect(r, both).blocks, ['solar', 'restricted sign-up'])
})

it('matches equipment while keeping sign-up consent separate from connection', () => {
  const r = recurring()
  r.signUp = ['solar and battery', 'VPP consent']
  r.requires = ['solar', 'battery']
  r.vpp = 'optional'
  r.retailerControl = 'optional'
  const q = request.parse({ at, home: { ...home, solar: true }, noVppOnly: true })
  assert.equal(visible(r, q), true)
  assert.deepEqual(inspect(r, q).blocks, [])
  assert.deepEqual(inspect(r, q).ownerQuestions, ['vpp'])
  assert.equal(inspect(r, q).rewardEligibility, 'unknown')
  assert.equal(inspect(r, q).retailerControlPermission, 'unknown')
  assert.deepEqual(inspect(r, { ...q, vpp: 'decline' }).blocks, ['vpp', 'restricted sign-up'])
  for (const missing of [{ battery: false }, { solar: false }]) {
    const check = inspect(r, { ...q, home: { ...q.home, ...missing } })
    assert.ok(check.blocks.includes('restricted sign-up'))
  }
})

it('hides a brand on both feeds without hiding sister brands or losing the pin', () => {
  const q = request.parse({ at, home, hiddenRetailers: ['indigo'], search: 'ind' })
  const row = { ...recurring(), name: 'Indigo search' }
  for (const [endpoint, id, other] of [
    ['energy-locals', 'IND808538MR@VEC', 'LCL1116723MRE4@EME'],
    ['next-business', 'IPR1205521MRE1@EME', 'NEX811706SR@VEC'],
  ] as const) {
    assert.equal(visible({ ...row, endpoint, planId: id }, q), false)
    assert.equal(visible({ ...row, endpoint, planId: other }, q), true)
  }
})
