// Reduced structured fields for the archived offer. Battery Rewards is a separate quote.
import type { Selection } from '../../../src/ingest/catalogue.ts'
import { area } from '../tariff.ts'

export function aglStanding() {
  const selection: Selection = {
    scope: {
      ...area,
      endpoint: 'agl',
      planId: 'AGL15385SRE34@EME',
      lastUpdated: '2026-12-09T01:02:51.843Z',
    },
    family: 'agl-standing',
    controlledLoad: false,
    fairUseExampleKWh: null,
  }
  return {
    selection,
    type: 'STANDING',
    displayName: 'Residential Standing Offer',
    effectiveFrom: '2026-12-09T00:00:00.000Z',
    electricityContract: {
      pricingModel: 'SINGLE_RATE',
      timeZone: 'LOCAL',
      meterTypes: ['Type 4', 'Type 4a', 'Type 5', 'Type 6'],
      tariffPeriod: [
        {
          startDate: '07-01',
          endDate: '06-30',
          dailySupplyCharge: '1.636828',
          dailySupplyChargeType: 'SINGLE',
          rateBlockUType: 'singleRate',
          singleRate: {
            period: 'P1Y',
            rates: [{ volume: 4000, unitPrice: '0.381002' }, { unitPrice: '0.381002' }],
          },
        },
      ],
      greenPowerCharges: [
        {
          type: 'FIXED_PER_UNIT',
          scheme: 'GREENPOWER',
          tiers: [{ amount: '0.011', percentGreen: '1.0' }],
        },
      ],
      solarFeedInTariff: [
        {
          payerType: 'RETAILER',
          scheme: 'OTHER',
          tariffUType: 'singleTariff',
          singleTariff: { period: 'P1Y', rates: [{ unitPrice: '0.00', measureUnit: 'KWH' }] },
        },
      ],
    },
  }
}
