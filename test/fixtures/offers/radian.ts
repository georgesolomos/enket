import type { Selection } from '../../../src/ingest/catalogue.ts'
import { area, band } from '../tariff.ts'

export function radian({ controlledLoad = false } = {}) {
  const selection: Selection = {
    scope: {
      ...area,
      endpoint: 'radian',
      planId: controlledLoad ? 'IOR1219570MRE1@EME' : 'IOR1219569MRE1@EME',
      lastUpdated: controlledLoad ? '2026-11-18T04:53:16.438Z' : '2026-11-18T04:53:15.978Z',
    },
    family: 'radian',
    controlledLoad,
    fairUseExampleKWh: null,
  }
  const weekday = band('0.072727', '10:00-15:59')
  weekday.timeOfUse[0]!.days = ['MON', 'TUE', 'WED', 'THU', 'FRI']
  const weekend = {
    period: 'P1D',
    timeOfUse: [{ days: ['SAT', 'SUN'], startTime: '10:00', endTime: '15:59' }],
    rates: [
      { unitPrice: '0.00', measureUnit: 'KWH', volume: 15 },
      { unitPrice: '0.072727', measureUnit: 'KWH' },
    ],
  }
  return {
    selection,
    brand: 'io-energy',
    type: 'MARKET',
    displayName: 'Weekend example',
    effectiveFrom: '2026-11-18T00:00:00.000Z',
    electricityContract: {
      timeZone: 'LOCAL',
      meterTypes: ['Type 4'],
      pricingModel: controlledLoad ? 'TIME_OF_USE_CONT_LOAD' : 'TIME_OF_USE',
      controlledLoad: controlledLoad ? [{ rateBlockUType: 'singleRate' }] : undefined,
      incentives: [
        {
          description:
            'Free general usage from 10am-4pm every Saturday and Sunday (up to 15kWh per day)',
        },
      ],
      tariffPeriod: [
        {
          startDate: '08-01',
          endDate: '07-31',
          rateBlockUType: 'timeOfUseRates',
          timeOfUseRates: [
            weekday,
            band('0.772727', '17:00-20:59'),
            band('0.336364', '00:00-09:59', '16:00-16:59', '21:00-23:59'),
            weekend,
          ],
        },
      ],
    },
  }
}
