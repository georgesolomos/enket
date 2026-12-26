// Reduced Adelaide fields. Use synthetic event and discount examples and
// the portable interpretation templates, never archived responses.
import { buildCatalogue, type Selection } from '../src/ingest/catalogue.ts'
import { area, at, band, input } from './home-fixture.ts'

function feed(unitPrice: string, window: string) {
  const { rates, timeOfUse } = band(unitPrice, window)
  return {
    payerType: 'RETAILER',
    scheme: 'OTHER',
    tariffUType: 'timeVaryingTariffs',
    timeVaryingTariffs: [{ period: 'P1Y', rates, timeVariations: timeOfUse }],
  }
}

export function zerohero(controlledLoad = false) {
  const selection: Selection = {
    scope: {
      ...area,
      endpoint: 'globird',
      planId: controlledLoad ? 'GLO1127667MRE2@EME' : 'GLO1127666MRE2@EME',
      lastUpdated: controlledLoad ? '2026-07-03T07:57:15.594Z' : '2026-07-03T07:56:29.600Z',
    },
    family: 'zerohero',
    controlledLoad,
    fairUseExampleKWh: null,
  }
  const midday = band('0.00', '12:00-14:59')
  return {
    selection,
    type: 'MARKET',
    displayName: 'ZEROHERO VPP Residential',
    effectiveFrom: '2026-07-03T00:00:00.000Z',
    electricityContract: {
      pricingModel: controlledLoad ? 'TIME_OF_USE_CONT_LOAD' : 'TIME_OF_USE',
      timeZone: 'LOCAL',
      meterTypes: ['Type 4'],
      eligibility: ['EXISTING_SOLAR', 'EXISTING_SMART_METER', 'EXISTING_BATTERY'].map((type) => ({
        type,
      })),
      tariffPeriod: [
        {
          startDate: '07-01',
          endDate: '06-30',
          dailySupplyCharge: '1.85',
          dailySupplyChargeType: 'SINGLE',
          rateBlockUType: 'timeOfUseRates',
          timeOfUseRates: [
            band('0.52', '16:00-22:59'),
            {
              ...midday,
              rates: [
                { ...midday.rates[0]!, volume: 50 },
                { unitPrice: '0.28', measureUnit: 'KWH' },
              ],
            },
            band('0.45', '15:00-15:59', '23:00-23:59', '00:00-11:59'),
          ],
        },
      ],
      controlledLoad: controlledLoad
        ? [
            {
              rateBlockUType: 'singleRate',
              singleRate: { period: 'P1D', rates: [{ unitPrice: '0.28', measureUnit: 'KWH' }] },
            },
          ]
        : undefined,
      solarFeedInTariff: [feed('0.02', '16:00-22:59'), feed('0.00', '23:00-15:59')],
      incentives: [
        { description: 'Test VPP dispatch event $1/kWh' },
        {
          description:
            '$1/Day when imports are 0.03 kWh/hour or less, between 6pm-9pm (Local Time).',
        },
        {
          description:
            '10 cents/kWh applies to the first 15 kWh of exports between 6pm-9pm (Local Time) everyday, and is inclusive of any other Feed-in tariff as applicable in Energy Plan.',
        },
      ],
      discounts: [{ description: 'Test annual equivalent of low-import reward', amount: '365' }],
    },
  }
}
export function heroCatalogue(...offers: ReturnType<typeof zerohero>[]) {
  return buildCatalogue(at, offers.map(input), [])
}
