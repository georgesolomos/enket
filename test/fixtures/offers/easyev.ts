import type { Selection } from '../../../src/ingest/catalogue.ts'
import { area, band } from '../tariff.ts'

function feed(rate: string, hours: string) {
  const { rates, timeOfUse } = band(rate, hours)
  return {
    scheme: 'OTHER',
    payerType: 'RETAILER',
    tariffUType: 'timeVaryingTariffs',
    timeVaryingTariffs: [{ period: 'P1Y', rates, timeVariations: timeOfUse }],
  }
}

export function easyEV({ controlledLoad = false } = {}) {
  const selection: Selection = {
    scope: {
      ...area,
      endpoint: 'globird',
      planId: controlledLoad ? 'GLO1221661MRE1@EME' : 'GLO1221660MRE1@EME',
      lastUpdated: controlledLoad ? '2026-11-29T14:05:28.708Z' : '2026-11-29T14:05:28.705Z',
    },
    family: 'easyev',
    controlledLoad,
    fairUseExampleKWh: null,
    marketTermsSha256: controlledLoad
      ? 'd42d25dc887629bc54501470134f0f9db91d8cdca0b4ec2da38b02defb1d2d02'
      : '716b6aa788b8e79bd314f70da743b8fd346e1e1d89c8be41e8971ef607b7b380',
  }
  return {
    selection,
    type: 'MARKET',
    displayName: 'EASYEV',
    effectiveFrom: '2026-11-30T00:00:00.000Z',
    electricityContract: {
      pricingModel: controlledLoad ? 'TIME_OF_USE_CONT_LOAD' : 'TIME_OF_USE',
      meterTypes: ['Type 4'],
      terms: 'Eligible smart meter and EV charging at the property required.',
      timeZone: 'LOCAL',
      tariffPeriod: [{ rateBlockUType: 'timeOfUseRates' }],
      controlledLoad: controlledLoad
        ? [
            {
              rateBlockUType: 'singleRate',
              singleRate: { period: 'P1M', rates: [{ unitPrice: '0.26', measureUnit: 'KWH' }] },
            },
          ]
        : undefined,
      solarFeedInTariff: [feed('0.02', '16:00-22:59'), feed('0.00', '23:00-23:59')],
    },
  }
}
