import assert from 'node:assert/strict'
import { it } from 'node:test'
import { monthlyPeak } from './peak.ts'
it('requires the exact monthly maximum wording, days, clock, and hourly limits', () => {
  const charge = {
    startTime: '17:00',
    endTime: '20:00',
    measureUnit: 'KWH',
    days: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
    displayName: 'Demand charge - $/kW/day',
    chargePeriod: 'DAY',
    measurementPeriod: 'DAY',
    amount: '0.20',
    description:
      'A charge per day for the maximum half hourly demand between 5pm and 8pm in a calendar month (or part thereof) in a billing period.',
  }
  const read = (change: object) =>
    monthlyPeak({
      timeZone: 'AEST',
      tariffPeriod: [
        { rateBlockUType: 'timeOfUseRates', demandCharges: [{ ...charge, ...change }] },
      ],
    })
  assert.deepEqual(read({}), { from: '17:00', until: '20:00', price: '0.20' })
  for (const edit of [
    { days: charge.days.slice(1) },
    { description: 'Peak' },
    { startTime: '16:00' },
    { minDemand: '1' },
  ])
    assert.equal(read(edit), undefined)
})
