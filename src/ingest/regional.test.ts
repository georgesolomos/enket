import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ausgrid, ausnet } from './regional-reviews.ts'
import { regionalFinding, regionalOutcome, regionalPin } from './regional.ts'
import { observe, type Observation } from './credits.ts'
import { hash } from './store.ts'

const window = { clock: 'LOCAL', from: '11:00', until: '14:00' } as const
const clock = {
  field: 'clock',
  slot: 'solar-sharer',
  offerType: 'STANDING',
  value: window,
} as const
const allowance = {
  field: 'allowance',
  slot: 'midday-power-saver',
  offerType: 'STANDING',
  value: { ...window, dailyKWh: 24, per: 'connection' },
} as const
const claim = {
  field: 'claim',
  slot: 'disputed',
  offerType: 'MARKET',
  value: { displayOnly: true, price: null },
} as const

// Test the post-verification rule with reduced conditions. Full pin-to-bytes
// reconciliation is a private replay.
function reduced(pin: (typeof ausgrid)[0] | (typeof ausnet)[number]): Observation {
  const { endpoint, planId, distributor, lastUpdated } = pin
  const postcode = pin.distributor === 'Ausgrid' ? '2000' : '3075'
  const listing = {
    brand: endpoint,
    planId,
    lastUpdated,
    customerType: 'RESIDENTIAL',
    fuelType: 'ELECTRICITY',
    type: pin.offerType,
    effectiveFrom: pin.effectiveFrom,
    geography: { distributors: [distributor], includedPostcodes: [postcode] },
    displayName: pin.name,
  }
  const rates = [{ unitPrice: pin.window.unitPrice, volume: 24 }]
  const electricityContract = {
    timeZone: pin.listedClock,
    tariffPeriod: [{ rateBlockUType: 'timeOfUseRates', timeOfUseRates: [{ rates }] }],
  }
  const raw = Buffer.from(JSON.stringify({ data: { ...listing, electricityContract } }))
  return observe({ listing, endpoint, raw, sha256: hash(raw) }, { distributor, postcode })
}

describe('Dated findings for a battery-only home', () => {
  it('binds the reviewed finding to the original digest, class and location', () => {
    const scope = reduced(ausgrid[0]).scope
    assert.equal(regionalPin(scope, ausgrid[0].sha256, clock), ausgrid[0])
    assert.throws(() => regionalPin(scope, '0'.repeat(64), clock), /Unreviewed/)
    assert.throws(
      () => regionalPin({ ...scope, postcode: '4000' }, ausgrid[0].sha256, clock),
      /Unreviewed/,
    )
    assert.throws(() => regionalPin(scope, ausgrid[0].sha256, allowance), /Unreviewed/)
  })
  it('retains the local timer after an unrelated price change but holds changed eligibility', () => {
    const original = reduced(ausgrid[0])
    const current = structuredClone(original)
    current.detail.electricityContract.tariffPeriod[0]!['dailySupplyCharge'] = '99'
    const run = () => regionalOutcome(original, current, ausgrid[0], '2027-01-12')
    const r = run()
    assert.equal(r.status, 'retained')
    assert.equal(r.day.status, 'indicative')
    assert.equal(r.day.listedLocal?.from, '12:00')
    assert.equal(r.day.charging.from, '11:00')
    assert.equal(r.day.charging.permission, 'unknown')
    assert.equal(r.day.noonTimer?.conditional?.firstChargeKWh, '2.6')
    current.detail.electricityContract['eligibility'] = ['new condition']
    assert.equal(run().status, 'held')
    current.scope.lastUpdated = '2026-12-01T00:00:00Z'
    assert.equal(run().status, 'new-revision')
  })
  it('flags a changed market tier without converting the disputed claim to free kWh', () => {
    const original = reduced(ausnet[1])
    const current = structuredClone(original)
    const bands = current.detail.electricityContract.tariffPeriod[0]!['timeOfUseRates'] as {
      rates: { unitPrice: string; volume: number }[]
    }[]
    const rate = bands[0]!.rates[0]!
    const run = () => regionalOutcome(original, current, ausnet[1], '2027-01-12')
    rate.unitPrice = '0.0000010'
    assert.equal(run().status, 'retained')
    rate.unitPrice = '0'
    const r = run()
    assert.equal(r.status, 'conflict')
    assert.equal(r.day.status, 'physical-only')
    assert.equal(r.day.charging.conditional, null)
    rate.volume = 30
    assert.equal(run().status, 'held')
  })
  it('does not extend the allowance to a fourth hour or another determination', () => {
    const original = reduced(ausnet[0])
    const result = regionalOutcome(original, original, ausnet[0], '2027-01-12')
    assert.equal(result.day?.status, 'indicative')
    assert.equal(result.day.charging.assumedDailyKWh, 24)
    assert.equal(result.day.charging.until, '14:00')
    assert.equal(result.day.listedLocal?.until, '15:00')
    assert.equal(result.price, null)
    assert.equal(regionalOutcome(original, original, ausnet[0], '2027-07-01').day?.status, 'held')
  })
  it('keeps physical room only and refuses an executable market price or standing protection', () => {
    const original = reduced(ausnet[1])
    const result = regionalOutcome(original, original, ausnet[1], '2027-01-12')
    assert.equal(result.day?.status, 'physical-only')
    assert.equal(result.day.charging.physicalInputKWh, '3.9')
    assert.equal(result.day.charging.conditional, null)
    assert.equal(result.eligibility, 'needs-confirmation')
    assert.equal(result.storedExportPermission, 'unknown')
    assert.throws(() => regionalPin(original.scope, ausnet[1].sha256, allowance), /Unreviewed/)
    assert.equal(
      regionalFinding.safeParse({ ...claim, value: { displayOnly: true, price: 0 } }).success,
      false,
    )
  })
})

it('binds the reviewed price to season and band, retaining tier order', () => {
  const original = reduced(ausnet[1])
  const period = (startDate: string, unitPrice: string) => ({
    startDate,
    rateBlockUType: 'timeOfUseRates',
    timeOfUseRates: [{ rates: [{ unitPrice, volume: 24 }, { unitPrice: '0.33' }] }],
  })
  original.detail.electricityContract.tariffPeriod = [period('01-01', '0'), period('07-01', '0.1')]
  const compare = (periods: ReturnType<typeof period>[]) => {
    const next = structuredClone(original)
    next.detail.electricityContract.tariffPeriod = periods
    return regionalOutcome(original, next, ausnet[1], '2027-01-12').status
  }
  assert.equal(compare([period('07-01', '0.10'), period('01-01', '0')]), 'retained')
  assert.equal(compare([period('07-01', '0'), period('01-01', '0.1')]), 'conflict')
  const changed = period('01-01', '0')
  changed.timeOfUseRates[0]!.rates.reverse()
  assert.equal(compare([changed, period('07-01', '0.1')]), 'held')
})
