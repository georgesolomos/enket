import type { Selection } from '../../../src/ingest/catalogue.ts'
import { area, band } from '../tariff.ts'

// Synthetic review pins cover the complete reduced details. The study
// supplies separate reviews for its captures.
export function subscriptionOffer({ controlledLoad = false } = {}) {
  const selection: Selection = {
    scope: {
      ...area,
      endpoint: 'engie',
      planId: controlledLoad ? 'ENG1230061MRE1@EME' : 'ENG1230062MRE1@EME',
      lastUpdated: controlledLoad ? '2026-12-16T00:54:55.538Z' : '2026-12-16T00:54:55.424Z',
    },
    family: 'managed-subscription',
    subscriptionSha256: controlledLoad
      ? '0a0d8e4fd339bad493ae06407372cc668178ff4e958532bff5a5f915e1a03e2e'
      : '8818e55b278f6080e4aaf48d70453b30a5b69f2ff174cbd37733b6d1737a103f',
    controlledLoad,
    fairUseExampleKWh: null,
  }
  return {
    selection,
    displayName: 'Battery Set and Forget Extra example',
    type: 'MARKET',
    effectiveFrom: '2026-12-16T00:00:00.000Z',
    electricityContract: {
      pricingModel: controlledLoad ? 'TIME_OF_USE_CONT_LOAD' : 'TIME_OF_USE',
      timeZone: 'AEST',
      meterTypes: ['Type 4', 'Type 4a'],
      eligibility: [
        { type: 'EXISTING_SOLAR' },
        { type: 'EXISTING_SMART_METER' },
        { type: 'OTHER', description: 'Continuous internet required.' },
        { type: 'EXISTING_BATTERY' },
      ],
      tariffPeriod: [
        {
          startDate: '01-01',
          endDate: '12-31',
          dailySupplyChargeType: 'SINGLE',
          dailySupplyCharge: '3.8961',
          rateBlockUType: 'timeOfUseRates',
          timeOfUseRates: [
            band('0.00', '06:00-09:59', '15:00-00:59'),
            band('0.00', '01:00-05:59'),
            band('0.00', '10:00-14:59'),
          ],
        },
      ],
      controlledLoad: controlledLoad
        ? [
            band('0.00', '07:00-09:00', '15:00-23:00'),
            band('0.00', '23:00-07:00'),
            band('0.00', '09:00-15:00'),
          ].map((b) => ({ rateBlockUType: 'timeOfUseRates', timeOfUseRates: [b] }))
        : undefined,
      solarFeedInTariff: [
        {
          scheme: 'OTHER',
          payerType: 'RETAILER',
          tariffUType: 'singleTariff',
          singleTariff: { period: 'P1Y', rates: [{ unitPrice: '0.00', measureUnit: 'KWH' }] },
        },
      ],
    },
  }
}
