// Reduced published fields from the SAPN matrix. Rebuild the capture with
// its own digest and no private terms or review records.
import type { Selection } from '../../../src/ingest/catalogue.ts'
import { area, band } from '../tariff.ts'

function feed(unitPrice: string, hours: string, volume?: number) {
  return {
    payerType: 'RETAILER',
    scheme: 'OTHER',
    startDate: '2026-07-01',
    endDate: '2030-06-30',
    tariffUType: 'timeVaryingTariffs',
    timeVaryingTariffs: [
      {
        period: 'P1D',
        timeVariations: band(unitPrice, hours).timeOfUse,
        rates: [{ unitPrice, measureUnit: 'KWH', volume }],
      },
    ],
  }
}

export function solarMax() {
  const selection: Selection = {
    scope: {
      ...area,
      endpoint: 'covau',
      planId: 'COV1117616MRE3@EME',
      lastUpdated: '2026-09-30T14:05:31.090Z',
    },
    family: 'solarmax',
    controlledLoad: false,
    fairUseExampleKWh: null,
    eveningOrder: 'volume-first',
  }
  return {
    selection,
    type: 'MARKET',
    displayName: 'SolarMax',
    effectiveFrom: '2026-10-01T00:00:00.000Z',
    electricityContract: {
      pricingModel: 'TIME_OF_USE',
      timeZone: 'AEST',
      meterTypes: ['Type 4', 'Type 4a'],
      eligibility: [{ type: 'EXISTING_SMART_METER' }],
      tariffPeriod: [
        {
          startDate: '01-01',
          endDate: '12-31',
          dailySupplyCharge: '1.5636',
          dailySupplyChargeType: 'SINGLE',
          rateBlockUType: 'timeOfUseRates',
          timeOfUseRates: [
            band('0.5344', '15:00-20:59'),
            band('0.3197', '06:00-10:59', '14:00-14:59', '21:00-23:59'),
            band('0.15', '00:00-05:59'),
            {
              ...band('0.00', '11:00-13:59'),
              rates: [
                { unitPrice: '0.00', measureUnit: 'KWH', volume: 50 },
                { unitPrice: '0.3197', measureUnit: 'KWH' },
              ],
            },
          ],
        },
      ],
      solarFeedInTariff: [
        feed('0.15', '18:00-20:59', 30),
        feed('0.05', '18:00-20:59'),
        feed('0.05', '21:00-17:59'),
      ],
    },
  }
}
