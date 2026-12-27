import type { Selection } from '../../../src/ingest/catalogue.ts'
import { area, band } from '../tariff.ts'

export type DailyFixture = {
  endpoint: string
  planId: string
  lastUpdated: string
  start: string
  end?: string
  tail: string
  blocks: number
}

// Reduced standing offers. Keep the exact noon tail and use illustrative
// positive rates elsewhere. Each separate circuit stays outside general use.
export const discoveryDailyFixtures = {
  alinta: {
    endpoint: 'alinta',
    planId: 'ALI1138361SRE2@EME',
    lastUpdated: '2026-07-09T05:07:16.178Z',
    start: '2026-07-09',
    tail: '0.17876',
    blocks: 3,
  },
  covau: {
    endpoint: 'covau',
    planId: 'COV1117999SRE1@EME',
    lastUpdated: '2026-06-30T14:06:51.067Z',
    start: '2026-07-01',
    tail: '0.1787',
    blocks: 0,
  },
  'future-x': {
    endpoint: 'future-x',
    planId: 'FXP1125577SRE1@EME',
    lastUpdated: '2026-07-01T00:32:10.606Z',
    start: '2026-07-01',
    end: '2027-06-30',
    tail: '0.17875636',
    blocks: 0,
  },
  globird: {
    endpoint: 'globird',
    planId: 'GLO1128317SRE2@EME',
    lastUpdated: '2026-07-03T07:56:30.462Z',
    start: '2026-07-03',
    end: '2027-06-30',
    tail: '0.178756',
    blocks: 1,
  },
  lumo: {
    endpoint: 'lumo',
    planId: 'LUM1116702SRE3@EME',
    lastUpdated: '2026-12-14T14:05:26.023Z',
    start: '2026-12-15',
    tail: '0.17875',
    blocks: 0,
  },
  powershop: {
    endpoint: 'powershop',
    planId: 'PSH1221650SRE1@EME',
    lastUpdated: '2026-12-09T14:05:25.109Z',
    start: '2026-12-10',
    tail: '0.178756',
    blocks: 1,
  },
} as const satisfies Record<string, DailyFixture>

export const dailyFixtures = {
  ...discoveryDailyFixtures,
  globirdGeneral: {
    endpoint: 'globird',
    planId: 'GLO1128316SRE2@EME',
    lastUpdated: '2026-07-03T07:56:30.474Z',
    start: '2026-07-03',
    end: '2027-06-30',
    tail: '0.178756',
    blocks: 0,
  },
  lumoSR: {
    endpoint: 'lumo',
    planId: 'LUM1116704SRE3@EME',
    lastUpdated: '2026-12-14T14:05:26.573Z',
    start: '2026-12-15',
    tail: '0.17875',
    blocks: 0,
  },
} as const satisfies Record<string, DailyFixture>

export function dailyOffer(fixture: DailyFixture) {
  const { endpoint, planId, lastUpdated, start, end, tail, blocks } = fixture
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
    ...(end ? { effectiveTo: end + 'T00:00:00.000Z' } : {}),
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
