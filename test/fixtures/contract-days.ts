// One kWh per elapsed hour. The same instant can fall on a different
// weekday under a fixed clock. No supply or tax in this import component.
import { normalise } from '../../src/offer.ts'
import { compileSchedule } from '../../src/billing/schedule.ts'
import { bill } from '../../src/billing/bill.ts'

const weekday = ['MON', 'TUE', 'WED', 'THU', 'FRI']
function band(days: string[], unitPrice: string) {
  return {
    timeOfUse: [{ days, startTime: '00:00', endTime: '24:00' }],
    rates: [{ unitPrice, measureUnit: 'KWH' }],
  }
}
const identity = { brand: 'example', planId: 'WEEK', lastUpdated: '2026-01-01T00:00:00Z' }
function day(clock: 'LOCAL' | 'AEST', start: string, end: string, hours: number, expected: string) {
  const timeZone = 'Australia/Hobart'
  const offer = normalise({
    ...identity,
    customerType: 'RESIDENTIAL',
    fuelType: 'ELECTRICITY',
    displayName: 'Weekend',
    effectiveFrom: '2026-01-01T00:00:00Z',
    electricityContract: {
      timeZone: clock,
      tariffPeriod: [
        {
          startDate: '01-01',
          endDate: '12-31',
          dailySupplyCharge: '1.00',
          dailySupplyChargeType: 'SINGLE',
          rateBlockUType: 'timeOfUseRates',
          timeOfUseRates: [band(weekday, '0.40'), band(['SAT', 'SUN'], '0.12')],
        },
      ],
    },
  })
  const terms = { ...identity, windowEnd: 'exclusive', exportOption: 'disabled' } as const
  const trace = {
    intervalMinutes: 60,
    importWh: Array<number>(hours).fill(1000),
    exportWh: Array<number>(hours).fill(0),
  }
  return { clock, start, expected, offer, range: { start, end, timeZone }, terms, trace }
}

export const contractDays = [
  day('LOCAL', '2026-10-03T14:00:00Z', '2026-10-04T13:00:00Z', 23, '2.76'),
  day('LOCAL', '2027-04-03T13:00:00Z', '2027-04-04T14:00:00Z', 25, '3'),
  day('LOCAL', '2027-01-08T13:00:00Z', '2027-01-09T13:00:00Z', 24, '2.88'),
  day('AEST', '2027-01-08T13:00:00Z', '2027-01-09T13:00:00Z', 24, '3.16'),
  day('LOCAL', '2027-06-10T14:00:00Z', '2027-06-11T14:00:00Z', 24, '9.6'),
]
export function importComponent({ offer, range, terms, trace }: (typeof contractDays)[number]) {
  return bill(compileSchedule(offer, range, terms), trace).importAUD
}
