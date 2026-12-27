import type { Selection } from '../../../src/ingest/catalogue.ts'
import { area, band } from '../tariff.ts'

// Only the two retailer export bands. No EV charging terms or import prices.
function feed(unitPrice: string, hours: string) {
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
        rates: [{ unitPrice, measureUnit: 'KWH' }],
      },
    ],
  }
}

export function evMax() {
  const selection: Selection = {
    scope: {
      ...area,
      endpoint: 'covau',
      planId: 'COV1117615MRE3@EME',
      lastUpdated: '2026-09-30T14:08:00.190Z',
    },
    family: 'evmax',
    controlledLoad: false,
    fairUseExampleKWh: null,
  }
  return {
    selection,
    type: 'MARKET',
    displayName: 'EVMax',
    effectiveFrom: '2026-10-01T00:00:00.000Z',
    electricityContract: {
      pricingModel: 'TIME_OF_USE',
      timeZone: 'AEST',
      meterTypes: ['Type 4', 'Type 4a'],
      eligibility: [{ type: 'EXISTING_SMART_METER' }],
      tariffPeriod: [{ rateBlockUType: 'timeOfUseRates' }],
      solarFeedInTariff: [feed('0.02', '16:00-22:59'), feed('0.00', '23:00-15:59')],
    },
  }
}
