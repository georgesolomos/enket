// Reduced fields and a synthetic credit condition. No retailer response.
import type { Selection } from '../../../src/ingest/catalogue.ts'
import { area, band } from '../tariff.ts'

export function dodo({ controlledLoad = false } = {}) {
  const selection: Selection = {
    scope: {
      ...area,
      endpoint: 'dodo',
      planId: controlledLoad ? 'DOD1212809SRE1@EME' : 'DOD1110329SRE1@EME',
      lastUpdated: controlledLoad ? '2026-10-20T02:44:24.439Z' : '2026-06-30T14:07:35.996Z',
    },
    family: 'dodo',
    // Only these reduced examples. The private replay supplies its own pins.
    solarSharerSha256: controlledLoad
      ? 'f1ac68a373e61c524e89d491128caa24d62bf24d29a6e7af0bdbf8e846433676'
      : 'aa642a6d58533e74b30f00329522f04607589adbbf83fee291770563b3fa366f',
    controlledLoad,
    fairUseExampleKWh: null,
  }
  const dates = { startDate: '2026-07-01', endDate: '2027-06-30' }
  const noon = {
    ...band('0.00', '12:00-14:59'),
    rates: controlledLoad
      ? [{ unitPrice: '0.00', measureUnit: 'KWH' }]
      : [
          { unitPrice: '0.00', measureUnit: 'KWH', volume: 24 },
          { unitPrice: '0.178756', measureUnit: 'KWH' },
        ],
  }
  const night = band('0.319735', '00:00-05:59')
  return {
    selection,
    type: 'STANDING',
    displayName: 'Solar Sharer Offer',
    effectiveFrom: controlledLoad ? '2026-10-20T00:00:00.000Z' : '2026-07-01T00:00:00.000Z',
    electricityContract: {
      timeZone: 'LOCAL',
      meterTypes: ['Type 4', 'Type 4a'],
      pricingModel: controlledLoad ? 'TIME_OF_USE_CONT_LOAD' : 'TIME_OF_USE',
      tariffPeriod: [
        {
          startDate: '07-01',
          endDate: '06-30',
          dailySupplyCharge: '1.636829',
          dailySupplyChargeType: 'SINGLE',
          rateBlockUType: 'timeOfUseRates',
          timeOfUseRates: [
            band('0.534927', '06:00-09:59', '16:00-23:59'),
            ...(controlledLoad ? [night, noon] : [noon, night]),
            band('0.178756', '10:00-11:59', '15:00-15:59'),
          ],
        },
      ],
      controlledLoad: controlledLoad
        ? [
            {
              ...dates,
              rateBlockUType: 'singleRate',
              singleRate: {
                period: 'P1Y',
                dailySupplyCharge: '0.00',
                rates: [{ unitPrice: '0.20227', measureUnit: 'KWH' }],
              },
            },
          ]
        : undefined,
      solarFeedInTariff: [
        {
          ...dates,
          payerType: 'RETAILER',
          scheme: 'OTHER',
          description:
            'Eligible small solar customers with a maximum 10kW panel size and an inverter system no greater than 10kW as part of an ongoing contract.',
          tariffUType: 'singleTariff',
          singleTariff: { period: 'P1Y', rates: [{ unitPrice: '0.01', measureUnit: 'KWH' }] },
        },
      ],
    },
  }
}
