import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { four4free } from '../../test/fixtures/offers/four4free.ts'
import { input } from '../../test/fixtures/catalogue.ts'
import { parseDetail } from './source.ts'
import { interpret } from '../interpret/rules.ts'
import { globirdImports, daily, matchTiers, requiresSystems } from './windows.ts'

type Entry = Parameters<typeof matchTiers>[0][number]
const peak = '18:00-20:59'
const outside = '21:00-17:59'

function entry(hours: string, unitPrice: string | null, volume?: number): Entry {
  const [startTime, endTime] = hours.split('-')
  return {
    description: hours,
    timeVaryingTariffs: [
      {
        period: 'P1D',
        timeVariations: [
          {
            days: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
            startTime: startTime!,
            endTime: endTime!,
          },
        ],
        rates: [{ measureUnit: 'KWH', unitPrice, volume }],
      },
    ],
  }
}

describe('EME windows and shared tier matching', () => {
  it('requires seven distinct days and the inclusive final minute even overnight', () => {
    const spans = entry(outside, '0').timeVaryingTariffs[0].timeVariations
    assert.equal(daily(spans, outside), true)
    assert.equal(daily(spans, '21:00-18:00'), false)
    spans[0]!.days[6] = 'MON'
    assert.equal(daily(spans, outside), false)
  })

  it('matches by volume in shuffled order and a missing tail price', () => {
    const r = matchTiers(
      [entry(peak, null), entry(outside, '0'), entry(peak, '0.35', 15)],
      15,
      peak,
      outside,
    )
    assert.equal(r?.outside?.audPerKWh, '0')
    assert.equal(r?.evening?.first.unitPrice, '0.35')
    assert.equal(r?.evening?.tail.unitPrice, null)
  })

  it('holds duplicate outside prices independently of a complete evening pair', () => {
    const entries = [
      entry(peak, '0.35', 15),
      entry(peak, '0.10'),
      entry(outside, '0'),
      entry(outside, '0.01'),
    ]
    const r = matchTiers(entries, 15, peak, outside)
    assert.equal(r?.outside, null)
    assert.equal(r?.evening?.tail.unitPrice, '0.10')
  })

  it('keeps the outside band when the tier volume does not match and rejects a competing window', () => {
    const entries = [entry(peak, '0.35', 30), entry(peak, '0.10'), entry(outside, '0.01')]
    assert.deepEqual(matchTiers(entries, 15, peak, outside), {
      outside: { audPerKWh: '0.01', description: outside },
      evening: null,
    })
    assert.equal(matchTiers([...entries, entry('18:00-21:00', '0')], 30, peak, outside), null)
  })
})

describe('Reviewed equipment conditions', () => {
  const eligibility = ['EXISTING_BATTERY', 'EXISTING_SOLAR', 'EXISTING_SMART_METER'].map(
    (type) => ({ type }),
  )
  const tariffPeriod = [{ rateBlockUType: 'singleRate' }]
  it('rejects duplicate equipment in place of a required meter', () => {
    assert.equal(requiresSystems({ tariffPeriod, eligibility }), true)
    assert.equal(
      requiresSystems({
        tariffPeriod,
        eligibility: [eligibility[0], eligibility[1], eligibility[0]],
      }),
      false,
    )
  })

  it('requires explicit review of an additional condition even when all equipment is listed', () => {
    const terms = { tariffPeriod, eligibility: [...eligibility, { type: 'OTHER' }] }
    assert.equal(requiresSystems(terms), false)
    assert.equal(requiresSystems(terms, 'OTHER'), true)
  })
})

it('holds unsupported GloBird decimals before catalogue validation', () => {
  const v = four4free()
  const rates = v.electricityContract.tariffPeriod[0]!.timeOfUseRates.find(
    (b) => b.rates.length === 2,
  )!.rates
  for (const [first, tail] of [
    ['-0.00', '0.2'],
    ['0', '0.1234567890123456789'],
    ['0', '0'],
  ] as const) {
    rates[0]!.unitPrice = first
    rates[1]!.unitPrice = tail
    const { capture } = input(v)
    const d = parseDetail(capture.raw, capture.listing)
    assert.equal(globirdImports(d.electricityContract, interpret(d), '11:00'), null)
  }
})
