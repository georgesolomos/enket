// Reduced Adelaide revisions and short synthetic clauses for the wording checks.
import type { Selection } from '../../../src/ingest/catalogue.ts'
import { area, band } from '../tariff.ts'

function feed(unitPrice: string, description: string, window: string, volume?: number) {
  const { timeOfUse } = band(unitPrice, window)
  return {
    payerType: 'RETAILER',
    scheme: 'OTHER',
    description,
    tariffUType: 'timeVaryingTariffs',
    timeVaryingTariffs: [
      {
        period: 'P1Y',
        timeVariations: timeOfUse,
        rates: [{ unitPrice, measureUnit: 'KWH', volume }],
      },
    ],
  }
}

function discount(category: string, rate: string, description: string) {
  return {
    type: 'CONDITIONAL',
    category,
    description,
    methodUType: 'percentOfBill',
    percentOfBill: { rate },
  }
}

export function four4free({ controlledLoad = false } = {}) {
  const selection: Selection = {
    scope: {
      ...area,
      endpoint: 'globird',
      planId: controlledLoad ? 'GLO1221671MRE1@EME' : 'GLO1221670MRE1@EME',
      lastUpdated: controlledLoad ? '2026-11-29T14:05:28.709Z' : '2026-11-29T14:05:28.707Z',
    },
    family: 'four4free',
    controlledLoad,
    fairUseExampleKWh: null,
    eveningOrder: 'volume-first',
  }
  const midday = band('0.00', '11:00-14:59')
  return {
    selection,
    type: 'MARKET',
    displayName: 'FOUR4FREE Residential',
    effectiveFrom: '2026-11-30T00:00:00.000Z',
    electricityContract: {
      pricingModel: controlledLoad ? 'TIME_OF_USE_CONT_LOAD' : 'TIME_OF_USE',
      timeZone: 'LOCAL',
      meterTypes: ['Type 4'],
      tariffPeriod: [
        {
          startDate: '07-01',
          endDate: '06-30',
          dailySupplyCharge: '1.80',
          dailySupplyChargeType: 'SINGLE',
          rateBlockUType: 'timeOfUseRates',
          timeOfUseRates: [
            band('0.58', '16:00-22:59'),
            {
              ...midday,
              rates: [
                { ...midday.rates[0]!, volume: 30 },
                { unitPrice: '0.20', measureUnit: 'KWH' },
              ],
            },
            band('0.33', '00:00-10:59', '15:00-15:59', '23:00-23:59'),
          ],
        },
      ],
      controlledLoad: controlledLoad
        ? [
            {
              rateBlockUType: 'singleRate',
              singleRate: { period: 'P1M', rates: [{ unitPrice: '0.27', measureUnit: 'KWH' }] },
            },
          ]
        : undefined,
      solarFeedInTariff: [
        feed(
          controlledLoad ? '0.08' : '0.10',
          'For the first 30 kWh/day between 4pm and 11pm.',
          '16:00-22:59',
          30,
        ),
        feed(
          controlledLoad ? '0.05' : '0.06',
          'For export over 30 kWh/day between 4pm and 11pm.',
          '16:00-22:59',
        ),
        feed('0.00', 'For all other time.', '23:00-23:59'),
      ],
      discounts: [
        discount(
          'DIRECT_DEBIT',
          '0.01',
          '1% discount off usage & supply charges when you pay your bill on-time by direct debit',
        ),
        discount(
          'PAY_ON_TIME',
          '0.02',
          '2% discount off usage & supply charges when you pay your bill on-time',
        ),
      ],
    },
  }
}
