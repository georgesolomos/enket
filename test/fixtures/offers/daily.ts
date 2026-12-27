import type { Selection } from '../../../src/ingest/catalogue.ts'
import { area, band } from '../tariff.ts'

export const dailyEndpoints = [
  'alinta',
  'covau',
  'future-x',
  'globird',
  'lumo',
  'powershop',
] as const
type Endpoint = (typeof dailyEndpoints)[number]

// Reduced standing offers. Keep the exact noon tail and use illustrative
// positive rates elsewhere. Each separate circuit stays outside general use.
const revisions = {
  alinta: ['ALI1138361SRE2@EME', '2026-07-09T05:07:16.178Z', '2026-07-09', '0.17876', 3],
  covau: ['COV1117999SRE1@EME', '2026-06-30T14:06:51.067Z', '2026-07-01', '0.1787', 0],
  'future-x': ['FXP1125577SRE1@EME', '2026-07-01T00:32:10.606Z', '2026-07-01', '0.17875636', 0],
  globird: ['GLO1128317SRE2@EME', '2026-07-03T07:56:30.462Z', '2026-07-03', '0.178756', 1],
  lumo: ['LUM1116702SRE3@EME', '2026-12-14T14:05:26.023Z', '2026-12-15', '0.17875', 0],
  powershop: ['PSH1221650SRE1@EME', '2026-12-09T14:05:25.109Z', '2026-12-10', '0.178756', 1],
} as const

export function dailyOffer(endpoint: Endpoint) {
  const [planId, lastUpdated, start, tail, blocks] = revisions[endpoint]
  const selection: Selection = {
    scope: { ...area, endpoint, planId, lastUpdated },
    family: 'daily-24kWh',
    controlledLoad: blocks > 0,
    fairUseExampleKWh: null,
  }
  const january = endpoint === 'alinta' || endpoint === 'covau'
  const meterTypes = ['Type 4']
  if (endpoint !== 'globird') meterTypes.push('Type 4a')
  if (endpoint === 'alinta' || endpoint === 'powershop') meterTypes.push('Type 5')
  const noon = band(tail, '12:00-14:59')
  const first = { unitPrice: '0.00', volume: 24, measureUnit: 'KWH' }
  noon.rates.unshift(first)
  return {
    selection,
    type: 'STANDING',
    displayName: 'Daily example',
    effectiveFrom: start + 'T00:00:00.000Z',
    ...(endpoint === 'globird' || endpoint === 'future-x'
      ? { effectiveTo: '2027-06-30T00:00:00.000Z' }
      : {}),
    electricityContract: {
      timeZone: endpoint === 'covau' ? 'AEST' : 'LOCAL',
      meterTypes,
      eligibility:
        january || endpoint === 'powershop' ? [{ type: 'EXISTING_SMART_METER' }] : undefined,
      pricingModel: blocks ? 'TIME_OF_USE_CONT_LOAD' : 'TIME_OF_USE',
      controlledLoad: blocks
        ? Array.from({ length: blocks }, () => ({
            rateBlockUType: blocks === 3 ? 'timeOfUseRates' : 'singleRate',
          }))
        : undefined,
      incentives:
        endpoint === 'lumo'
          ? [{ description: '24 kWh per day 12pm-3pm on primary load, reasonable use applies.' }]
          : undefined,
      tariffPeriod: [
        {
          startDate: january ? '01-01' : '07-01',
          endDate: january ? '12-31' : '06-30',
          rateBlockUType: 'timeOfUseRates',
          timeOfUseRates: [
            noon,
            band('0.53', '06:00-09:59', '16:00-23:59'),
            band('0.32', '00:00-05:59'),
            band(tail, '10:00-11:59', '15:00-15:59'),
          ],
        },
      ],
    },
  }
}
