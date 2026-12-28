import type { Selection } from '../../../src/ingest/catalogue.ts'
import { area, band } from '../tariff.ts'

export const linkedFixtures = [
  [
    'AGL1175228MRE2@EME',
    '2026-12-09T04:45:24.881Z',
    '2026-12-09',
    0,
    '5598059795936c995e7f77c1865275f82090be38d8c439a167e3309fa122c7eb',
  ],
  [
    'AGL1175233MRE2@EME',
    '2026-12-09T04:45:16.513Z',
    '2026-12-09',
    3,
    'ee1c75aa0157760823194ed36b8e463618a87bd65136de5a40af9af7dba35669',
  ],
  [
    'AGL1175234MRE3@EME',
    '2026-12-09T04:45:16.263Z',
    '2026-12-09',
    1,
    '12ae3aefa2850349a7a467b567b83691607e4b189b0bf163a11baaa95ba2876c',
  ],
  [
    'ORI1202136MRE1@EME',
    '2026-10-02T05:24:00.017Z',
    '2026-10-02',
    0,
    '877c077e0435c771774042fa87e5feead40a346e512150d19d3e1ac68b3040fc',
  ],
  [
    'ORI1202137MRE2@EME',
    '2026-10-27T02:10:50.030Z',
    '2026-10-27',
    1,
    '2cd7840018c45ee6ae877195e2e182add2ffdfef552e06c84d7f86b84fbc8863',
  ],
] as const

function aglRates() {
  const free = band('0.00', '12:00-14:59')
  Object.assign(free.rates[0]!, { volume: 24 })
  free.rates.push({ unitPrice: '0.1787', measureUnit: 'KWH' })
  return [
    band('0.5349', '06:00-09:59', '16:00-23:59'),
    band('0.3197', '00:00-05:59'),
    free,
    band('0.1787', '10:00-11:59', '15:00-15:59'),
  ]
}
function originRates() {
  return [
    { ...band('0.5518636', '16:00-21:59', '06:00-08:59'), displayName: 'Peak' },
    { ...band('0.4627273', '22:00-05:59'), displayName: 'Overnight' },
    { ...band('0.40', '09:00-10:59', '15:00-15:59'), displayName: 'Shoulder' },
    { ...band('0.00', '11:00-14:59'), displayName: 'Free usage periods' },
  ].map((b) => ({ ...b, period: 'P1Y' }))
}

export function linkedOffer([
  planId,
  lastUpdated,
  start,
  blocks,
  marketTermsSha256,
]: (typeof linkedFixtures)[number]) {
  const agl = planId.startsWith('AGL')
  const selection: Selection = {
    scope: { ...area, endpoint: agl ? 'agl' : 'origin', planId, lastUpdated },
    family: 'linked-sale',
    controlledLoad: !!blocks,
    fairUseExampleKWh: null,
    marketTermsSha256,
  }
  function feed(price: string, hours: string, description: string) {
    const { rates, timeOfUse } = band(price, hours)
    return {
      scheme: 'OTHER',
      payerType: 'RETAILER',
      description,
      ...(agl && { startDate: '2026-10-01', endDate: '9999-12-31' }),
      tariffUType: 'timeVaryingTariffs',
      timeVaryingTariffs: [{ period: 'P1Y', rates, timeVariations: timeOfUse }],
    }
  }
  return {
    selection,
    type: 'MARKET',
    displayName: agl ? 'Three for Free' : 'Battery Charge',
    effectiveFrom: start + 'T00:00:00.000Z',
    electricityContract: {
      pricingModel: blocks ? 'TIME_OF_USE_CONT_LOAD' : 'TIME_OF_USE',
      timeZone: 'LOCAL',
      meterTypes: ['Type 4', 'Type 4a'],
      controlledLoad: blocks
        ? Array.from({ length: blocks }, () => ({
            rateBlockUType: blocks === 3 ? 'timeOfUseRates' : 'singleRate',
          }))
        : undefined,
      tariffPeriod: [
        {
          startDate: '07-01',
          endDate: '06-30',
          rateBlockUType: 'timeOfUseRates',
          timeOfUseRates: agl ? aglRates() : originRates(),
        },
      ],
      terms: agl ? 'Eligible network tariff.' : '28 kWh daily 11am-3pm then off-peak.',
      incentives: agl
        ? [{ description: '24 kWh/day from 12pm-3pm every day. Separate controlled load.' }]
        : undefined,
      eligibility: agl
        ? undefined
        : ['Net metered solar', 'No government feed-in tariff', 'Network tariff'].map(
            (description) => ({ type: 'OTHER', description }),
          ),
      solarFeedInTariff: agl
        ? [feed('0.15', '17:00-20:59', 'Evening'), feed('0.00', '21:00-16:59', 'Other hours')]
        : [
            feed('0.11', '18:00-20:59', '10 kWh daily averaged over the billing period'),
            feed('0.02', '21:00-17:59', '3 cents per kWh outside and above the peak limit'),
          ],
    },
  }
}
