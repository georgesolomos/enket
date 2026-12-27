// Reduced Adelaide fields with synthetic wording for the two interpretation rules.
// No archived bytes or review text required.
import type { Selection } from '../../../src/ingest/catalogue.ts'
import { area, band } from '../tariff.ts'

function timed(unitPrice: string, window: string, volume?: number) {
  const { period, timeOfUse } = band(unitPrice, window)
  return {
    payerType: 'RETAILER',
    scheme: 'OTHER',
    tariffUType: 'timeVaryingTariffs',
    timeVaryingTariffs: [
      {
        period,
        timeVariations: timeOfUse,
        rates: [{ unitPrice, measureUnit: 'KWH', volume }],
      },
    ],
  }
}

export function fourFree() {
  const scope = {
    ...area,
    endpoint: 'flow-power',
    planId: 'FP11199378MRE1@EME',
    lastUpdated: '2026-09-30T14:05:50.178Z',
  }
  const selection: Selection = {
    scope,
    family: 'flow-4free',
    accessReview: {
      eligibilitySha256: 'ffe42b7bb9a7dbaa9b3181f3105e74ae6b912c8c3a28453c1c78bea9ede02ce8',
      additionalRequirements: [],
    },
    controlledLoad: false,
    fairUseExampleKWh: null,
    eveningOrder: 'volume-first',
  }
  const midday = band('0.00', '11:00-14:59')
  const estimate = { unitPrice: '0.35581818', measureUnit: 'KWH' }
  return {
    selection,
    type: 'MARKET',
    displayName: '4Free Battery + Solar',
    effectiveFrom: '2026-10-01T00:00:00.000Z',
    effectiveTo: '2027-07-31T00:00:00.000Z',
    electricityContract: {
      pricingModel: 'TIME_OF_USE',
      meterTypes: ['Type 4'],
      timeZone: 'LOCAL',
      variation: 'Test monthly PEA. Free electricity capped at 8 kWh/hour.',
      eligibility: ['EXISTING_SOLAR', 'EXISTING_BATTERY', 'EXISTING_SMART_METER', 'OTHER'].map(
        (type) => ({ type }),
      ),
      tariffPeriod: [
        {
          startDate: '07-01',
          endDate: '06-30',
          dailySupplyCharge: '2.27520775',
          dailySupplyChargeType: 'SINGLE',
          rateBlockUType: 'timeOfUseRates',
          timeOfUseRates: [
            { ...midday, rates: [{ ...midday.rates[0]!, volume: 32 }, estimate] },
            band(estimate.unitPrice, '00:00-10:59', '15:00-23:59'),
          ],
        },
      ],
      solarFeedInTariff: [
        timed('0.20', '17:30-21:29', 15),
        timed('0.05', '17:30-21:29'),
        timed('0.00', '21:30-17:29'),
      ],
    },
  }
}

export function happyHour({ singleRate }: { singleRate: boolean }) {
  const v = fourFree()
  const tou = (...spans: string[]) => ({ ...band('0.35581818', ...spans), period: 'P1Y' })
  const selection: Selection = {
    ...v.selection,
    family: 'happy-hour',
    scope: {
      ...v.selection.scope,
      planId: singleRate ? 'FP11199047MRE2@EME' : 'FP11199048MRE2@EME',
      lastUpdated: singleRate ? '2026-11-25T01:00:32.378Z' : '2026-11-25T01:00:32.614Z',
    },
  }
  const rates = singleRate
    ? {
        rateBlockUType: 'singleRate',
        singleRate: { period: 'P1Y', rates: [{ unitPrice: '0.35581818' }] },
      }
    : {
        rateBlockUType: 'timeOfUseRates',
        timeOfUseRates: [tou('15:00-00:59', '06:00-09:59'), tou('01:00-05:59'), tou('10:00-14:59')],
      }
  return {
    ...v,
    selection,
    displayName: 'Happy Hour Battery + Solar',
    effectiveFrom: '2026-11-25T00:00:00.000Z',
    electricityContract: {
      ...v.electricityContract,
      pricingModel: singleRate ? 'SINGLE_RATE' : 'TIME_OF_USE',
      variation: 'Test monthly PEA.',
      tariffPeriod: [
        {
          startDate: '07-01',
          endDate: '06-30',
          dailySupplyCharge: '2.275208',
          dailySupplyChargeType: 'SINGLE',
          ...rates,
        },
      ],
      solarFeedInTariff: [
        timed('0.35', '17:30-21:29', 15),
        timed('0.10', '17:30-21:29'),
        timed('0.00', '21:30-17:29'),
      ],
    },
  }
}
export function flowVersions() {
  return [fourFree(), happyHour({ singleRate: false }), happyHour({ singleRate: true })] as const
}

// Isolated probes only. Keep the same titles as the non-EV controls and
// leave the evening order unreviewed on all three.
export function flowEV(kind: 'single' | 'tou' | '4free') {
  const v = kind === '4free' ? fourFree() : happyHour({ singleRate: kind === 'single' })
  const revisions = {
    single: ['FP11199061MRE2@EME', '2026-11-25T01:00:32.214Z'],
    tou: ['FP11199062MRE2@EME', '2026-11-25T01:00:32.476Z'],
    '4free': ['FP11199377MRE1@EME', '2026-09-30T14:05:49.555Z'],
  } as const
  const [planId, lastUpdated] = revisions[kind]
  Object.assign(v.selection.scope, { planId, lastUpdated })
  v.selection.accessReview = {
    eligibilitySha256: 'a70705c6a5aa7a03b5e2a52af7f9020c1b2ecc2eeeb42e7070bce8184d4bcc92',
    additionalRequirements: kind === '4free' ? ['ev'] : ['ev', 'existing-customer'],
  }
  delete v.selection.eveningOrder
  Object.assign(v.electricityContract.eligibility[3]!, {
    description: 'An EV is required. Driving distance is an estimate only.',
    information: 'Vehicle and estimate',
  })
  return v
}
