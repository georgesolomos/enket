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

// Include the earlier EV access probes under a separate, explicit sale
// review. The five Type 0 records have no eligibility array in the feed.
export const saleFixtures = [
  [
    'FP11199031MRE2@EME',
    '2026-11-25T01:00:32.837Z',
    'single',
    'happy',
    '453f479562649757901ac958d773050fcca89a4399bffc254f9693343bb1183f',
  ],
  [
    'FP11199034MRE2@EME',
    '2026-11-25T01:00:32.919Z',
    'tou',
    'happy',
    '11d9b7d6230bfeb55f95fc31ce03ad8d505edc6aab7341878c855c0403a7ae22',
  ],
  [
    'FP11199061MRE2@EME',
    '2026-11-25T01:00:32.214Z',
    'single',
    'ev',
    'ba4cb75a86d671eedbf78c962335c94fcb26ee54420386f1d72fd0195b837ecf',
  ],
  [
    'FP11199062MRE2@EME',
    '2026-11-25T01:00:32.476Z',
    'tou',
    'ev',
    '48f4998db01b9fb767cccfe36451cf61532845de13edc5d5a7812fe31829dce4',
  ],
  [
    'FP11215332MRE1@EME',
    '2026-11-03T14:05:18.953Z',
    'single',
    'plus',
    'a1d2f4c0b64f0fab6689a995b7b3fcca6d7f5f96db43894b9c488cdded7e1aaa',
  ],
  [
    'FP11215331MRE1@EME',
    '2026-11-03T14:05:18.902Z',
    'tou',
    'plus',
    '093f699a76accfe6f43e8ff33a5f9d7c96d01358b44ba6f6a8765437822c10ad',
  ],
  [
    'FP11199364MRE1@EME',
    '2026-09-30T14:05:55.819Z',
    '4free',
    'four',
    'f7fab441db227125cc876dea2a819e791bbaedd7b60be952718bd881f9b19efd',
  ],
  [
    'FP11199377MRE1@EME',
    '2026-09-30T14:05:49.555Z',
    '4free',
    'ev',
    'add3637b20ffe1076626ec569047666976ddce7e04a0c8c9b75b2ae3ac242cfb',
  ],
] as const
export function flowSaleOffer([
  planId,
  lastUpdated,
  kind,
  product,
  pin,
]: (typeof saleFixtures)[number]) {
  const offer =
    product === 'ev'
      ? flowEV(kind)
      : kind === '4free'
        ? fourFree()
        : happyHour({ singleRate: kind === 'single' })
  const { selection, electricityContract: c } = offer
  Object.assign(selection.scope, { planId, lastUpdated })
  selection.family = 'flow-sale'
  selection.marketTermsSha256 = pin
  selection.eveningOrder = 'volume-first'
  if (product !== 'ev') {
    delete selection.accessReview
    Reflect.deleteProperty(c, 'eligibility')
    c.meterTypes = ['Type 0']
    c.variation = kind === '4free' ? 'Free electricity capped at 8 kWh/hour.' : 'Variable usage.'
    if (kind !== '4free')
      for (const e of c.solarFeedInTariff.slice(1)) e.timeVaryingTariffs[0]!.period = 'P1Y'
  }
  if (product === 'plus') {
    offer.effectiveFrom = '2026-11-04T00:00:00.000Z'
    c.solarFeedInTariff[0]!.timeVaryingTariffs[0]!.rates[0]!.unitPrice = '0.40'
  }
  return offer
}
