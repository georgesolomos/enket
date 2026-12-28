import type { Detail } from '../../src/ingest/source.ts'

// Minimal synthetic residential detail for interpretation without a capture.
export function fixedDetail(): Detail {
  return {
    planId: 'TEST1@EME',
    brand: 'example',
    displayName: 'Residential',
    lastUpdated: '2026-12-01T00:00:00Z',
    fuelType: 'ELECTRICITY',
    customerType: 'RESIDENTIAL',
    electricityContract: {
      tariffPeriod: [
        {
          rateBlockUType: 'singleRate',
          singleRate: { rates: [{ unitPrice: '0.32', measureUnit: 'KWH' }] },
        },
      ],
      solarFeedInTariff: [
        {
          tariffUType: 'singleTariff',
          singleTariff: { rates: [{ unitPrice: '0.02', measureUnit: 'KWH' }] },
        },
      ],
    },
  }
}
