import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createCatalogue } from '../../test/fixtures/catalogue.ts'
import { zerohero } from '../../test/fixtures/offers/zerohero.ts'
import { four4free } from '../../test/fixtures/offers/four4free.ts'
import { createRequest } from '../../test/fixtures/home.ts'
import { freeWindow } from '../../test/fixtures/recurring.ts'
import { aud, kWh, lowImportReward, sharedWindow, day, example, household, request } from './day.ts'

describe('sharedWindow', () => {
  const Wh = kWh / 1000n
  for (const [charge, freeCharge] of [
    [5199n, 5199n],
    [5200n, 5200n],
    [5201n, 5200n],
  ] as const) {
    it(`allocates household demand before a charge of ${charge} Wh`, () => {
      const result = sharedWindow(true, 24n * kWh, 18800n * Wh, charge * Wh)

      assert.deepEqual(result, { freeHouse: 18800n * Wh, freeCharge: freeCharge * Wh })
    })
  }

  it('leaves no room for charging when the house exactly consumes the allowance', () => {
    assert.deepEqual(sharedWindow(true, 24n * kWh, 24n * kWh, Wh), {
      freeHouse: 24n * kWh,
      freeCharge: 0n,
    })
  })

  it('distinguishes an unknown excess price from a missing allowance', () => {
    assert.deepEqual(sharedWindow(true, 24n * kWh, 24001n * Wh, 0n), { hold: 'unknown-excess' })
    assert.deepEqual(sharedWindow(true, null, 0n, Wh), { hold: 'missing-fair-use' })
  })
})

describe('lowImportReward', () => {
  const terms = { from: '18:00', until: '21:00', maxKWhPerHour: '0.03', audPerDay: '1' } as const
  for (const [wh, expected] of [
    [7999n, '0'],
    [8000n, '0.85'],
    [8001n, '0.85'],
  ] as const) {
    it(`allows ${expected} AUD of the daily reward with ${wh} Wh for the evening load`, () => {
      const reward = lowImportReward((wh * kWh) / 1000n, terms, 85)

      assert.equal(aud(reward!), expected)
    })
  }
})

describe('Household requests', () => {
  for (const [label, change] of [
    ['unknown import type', { usage: 'fixed' }],
    ['unknown circuit', { circuit: 'any' }],
    ['a kept plan ID without an exact key', { keptKeys: ['OVO704475MRE26@EME'] }],
    ['a star on a family name', { starredKeys: ['free4'] }],
    ['a non-boolean shortlist filter', { shortlistOnly: 'no' }],
    ['a non-boolean No VPP filter', { noVppOnly: 'false' }],
    ['a non-boolean free hours filter', { freeHoursOnly: 'false' }],
    ['a non-boolean evening boost filter', { eveningBoostOnly: 'false' }],
    ['local time without offset', { at: '2027-01-01T12:00:00' }],
    ['unsupported consent', { gridCharging: true }],
    ['negative reward', { zerohero: { rewardPercent: -1 } }],
    ['fractional reward', { zerohero: { rewardPercent: 99.5 } }],
    ['excess reward', { zerohero: { rewardPercent: 101 } }],
  ] as const) {
    it('rejects ' + label, () => {
      assert.throws(() => request.parse({ ...createRequest(), ...change }), { name: 'ZodError' })
    })
  }

  for (const [field, value] of [
    ['usableKWh', 0],
    ['inverterKW', 100.01],
    ['solarKW', 1.001],
    ['solarKW', NaN],
  ] as const) {
    it('rejects ' + field + ' = ' + value, () => {
      assert.throws(() => request.parse(createRequest({ home: { [field]: value } })), {
        name: 'ZodError',
      })
    })
  }

  it('ignores retained sizes and strategy when both systems are removed', () => {
    const q = request.parse(
      createRequest({
        home: { solar: false, battery: false, solarKW: 10, usableKWh: 32 },
        strategy: 'maximise-earnings',
      }),
    )
    const settings = example(q)
    assert.equal(settings.solarKW, 0)
    assert.equal(settings.usableKWh, 0)
    assert.equal(settings.strategy, null)
  })
})

describe('Refill after serving the home', () => {
  // With 4.7 kW heating the 6 kW connection has 5.2 kWh left over four hours.
  // 5.2 × 0.9025 supplies 4.693 kWh. The other 7.307 kWh can be bought directly
  // at 40c or replaced with stored energy only below 36.1c per input kWh.
  for (const [shoulder, deliveredWh] of [
    ['0.361000000000000001', 4693n],
    ['0.361', 4693n],
    ['0.360999999999999999', 12000n],
  ] as const) {
    it(`delivers ${deliveredWh} Wh at $${shoulder} per shoulder kWh`, () => {
      const q = request.parse(
        createRequest({ home: { solar: false, usableKWh: 32 }, strategy: 'balanced' }),
      )
      const sample = household(example(q), 5)
      const terms = freeWindow()
      const result = day(
        { ...terms, purchases: { ...terms.purchases!, shoulder } },
        sample,
        true,
        '2027-06-12',
      )

      assert.ok(!result.hold)
      assert.equal(result.freeCharge, 5200n * (kWh / 1000n))
      assert.equal(result.delivered, deliveredWh * (kWh / 1000n))
      if (deliveredWh === 4693n) assert.equal(result.paidCharge, 0n)
    })
  }

  it('keeps solar for home use when grid charging and stored sales are declined', () => {
    const q = request.parse(
      createRequest({
        home: { solarKW: 10, usableKWh: 32 },
        strategy: 'maximise-earnings',
        gridCharging: 'decline',
        storedSales: 'decline',
      }),
    )
    const settings = example(q)
    // June: 19.5 kWh generated. Two 1.95 kWh shoulder hours can be stored.
    const winter = household(settings, 5)
    assert.equal(winter.midday, 3200n * (kWh / 1000n))
    assert.equal(winter.solarCharge, 3900n * (kWh / 1000n))
    assert.equal(winter.needed, 0n)
    const summer = household(settings, 0)
    assert.ok(summer.available > 0n)
    assert.equal(summer.offered, 0n)
    assert.ok(summer.direct > 0n)
  })
})

it('keeps the city yield separate from the same June load', () => {
  const home = example(request.parse(createRequest()))
  assert.equal(household(home, 5).solarCharge, (39n * kWh) / 10n)
  assert.equal(household({ ...home, solarCity: 'Sydney' }, 5).solarCharge, (416n * kWh) / 100n)
})

it('rejects months outside the twelve solar samples even with zero panels', () => {
  const s = example(request.parse(createRequest({ home: { solar: false } })))
  for (const month of [-1, 0.5, 12]) assert.throws(() => household(s, month), /month/)
})
it('prices FOUR4FREE excess at its own rate after the house has used the full allowance', () => {
  const v = createCatalogue(four4free()).versions[0]!
  assert.equal(v.family, 'four4free')
  const sample = household(
    example(request.parse(createRequest({ home: { solar: false, battery: false } }))),
    5,
    4,
    1,
  )
  const run = () => day(v, sample, true, '2027-01-01')
  const base = run()
  assert.ok(!base.hold)
  Object.assign(v.freeWindow!, { listedDailyKWh: 3, excessAUDPerKWh: '0.17' })
  const result = run()
  assert.ok(!result.hold)
  assert.equal(result.freeHouse, 3n * kWh)
  assert.equal(result.freeCharge, 0n)
  assert.equal(aud(result.purchases - base.purchases), '0.187')
  v.freeWindow!.listedDailyKWh = null
  assert.equal(run().hold, 'daily-tier-unconfirmed')
})
it('requires the ZEROHERO daily hypothesis and a separate price for excess', () => {
  const v = createCatalogue(zerohero()).versions[0]!
  assert.equal(v.family, 'zerohero')
  const sample = household(
    example(request.parse(createRequest({ home: { solar: false, battery: false } }))),
    5,
    4,
    1,
  )
  const run = () => day(v, sample, true, '2027-01-01')
  const base = run()
  assert.ok(!base.hold)
  Object.assign(v.noonWindow!, { listedDailyKWh: 2, excessAUDPerKWh: null })
  assert.equal(run().hold, 'unknown-excess')
  v.noonWindow!.excessAUDPerKWh = '0.13'
  const result = run()
  assert.ok(!result.hold)
  assert.equal(result.freeHouse, 2n * kWh)
  assert.equal(aud(result.purchases - base.purchases), '0.143')
  assert.equal(day(v, sample, false, '2027-01-01').hold, 'daily-tier-unconfirmed')
})
