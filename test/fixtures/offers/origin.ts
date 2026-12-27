// Reduced fields and synthetic eligibility wording for the three Adelaide revisions.
import type { Selection } from '../../../src/ingest/catalogue.ts'
import { area, band } from '../tariff.ts'

function annual(price: string, ...hours: string[]) {
  return { ...band(price, ...hours), period: 'P1Y' }
}
function feed(price: string, hours: string) {
  const { period, rates, timeOfUse } = annual(price, hours)
  return {
    payerType: 'RETAILER',
    scheme: 'OTHER',
    tariffUType: 'timeVaryingTariffs',
    timeVaryingTariffs: [{ period, rates, timeVariations: timeOfUse }],
  }
}
function circuit(price: string, ...hours: string[]) {
  return {
    startDate: '2024-04-18',
    endDate: '9999-12-31',
    rateBlockUType: 'timeOfUseRates',
    timeOfUseRates: [{ ...annual(price, ...hours), dailySupplyCharge: '0.00' }],
  }
}
const revisions = {
  general: ['ORI1214874MRE1@EME', '800'],
  flat: ['ORI1206310MRE1@EME', '846'],
  timed: ['ORI1214875MRE1@EME', '766'],
} as const
export function origin(kind: keyof typeof revisions = 'general') {
  const [planId, ms] = revisions[kind]
  const selection: Selection = {
    scope: { ...area, endpoint: 'origin', planId, lastUpdated: '2026-10-27T02:32:35.' + ms + 'Z' },
    family: 'origin',
    controlledLoad: kind !== 'general',
    fairUseExampleKWh: null,
  }
  return {
    selection,
    type: 'MARKET',
    displayName: 'Origin Battery Earner',
    effectiveFrom: '2026-10-27T00:00:00.000Z',
    electricityContract: {
      timeZone: 'LOCAL',
      meterTypes: ['Type 4', 'Type 4a'],
      eligibility: [
        {
          type: 'OTHER',
          description: 'PV must be net metered and must not be receiving a premium feed-in tariff.',
        },
        {
          type: 'OTHER',
          description:
            'PV must not exceed 50kW of inverter capacity or must be limited to 50kW of export.',
        },
        { type: 'OTHER', description: 'Check eligible network tariff.' },
      ],
      pricingModel: kind === 'general' ? 'TIME_OF_USE' : 'TIME_OF_USE_CONT_LOAD',
      tariffPeriod: [
        {
          startDate: '07-01',
          endDate: '06-30',
          dailySupplyCharge: '1.673',
          dailySupplyChargeType: 'SINGLE',
          rateBlockUType: 'timeOfUseRates',
          timeOfUseRates: [annual('0.536', '17:00-20:59'), annual('0.30', '21:00-16:59')],
        },
      ],
      controlledLoad:
        kind === 'general'
          ? undefined
          : kind === 'flat'
            ? [
                {
                  rateBlockUType: 'singleRate',
                  singleRate: {
                    period: 'P1Y',
                    dailySupplyCharge: '0.00',
                    rates: [{ unitPrice: '0.20172', measureUnit: 'KWH' }],
                  },
                },
              ]
            : [
                circuit('0.38324', '06:30-09:29', '16:30-23:29'),
                circuit('0.26125', '23:30-06:29'),
                circuit('0.12679', '09:30-16:29'),
              ],
      solarFeedInTariff: [feed('0.27', '17:00-20:59'), feed('0.02', '21:00-16:59')],
    },
  }
}
export const originVersions = () => [origin(), origin('flat'), origin('timed')]
