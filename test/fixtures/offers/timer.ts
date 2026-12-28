import type { Selection } from '../../../src/ingest/catalogue.ts'
import { area, band } from '../tariff.ts'

function tier(hours: string, description: string) {
  return {
    ...band('0.00', hours),
    description,
    rates: [
      { unitPrice: '0.00', measureUnit: 'KWH', volume: 24 },
      { unitPrice: '0.1787', measureUnit: 'KWH' },
    ],
  }
}

export function seasonalStanding({ controlledLoad = false } = {}) {
  const selection: Selection = {
    scope: {
      ...area,
      endpoint: 'engie',
      planId: controlledLoad ? 'ENG1118351SRE2@EME' : 'ENG1118352SRE2@EME',
      lastUpdated: controlledLoad ? '2026-07-01T23:13:19.027Z' : '2026-07-01T23:13:19.116Z',
    },
    family: 'seasonal-timer',
    controlledLoad,
    fairUseExampleKWh: null,
    conflictingHoursSha256: controlledLoad
      ? 'a39af5a80e204454d0278d8abe040abfd0166e196bfe93bdc478fa2bf3ce10da'
      : 'aed12a4ea5a0c359307e8dc10b7d9e465a79315d8f1dc4bfc9cf21cbcc0c9b9c',
  }
  return {
    selection,
    displayName: 'Seasonal standing example',
    type: 'STANDING',
    effectiveFrom: '2026-07-02T00:00:00.000Z',
    electricityContract: {
      pricingModel: controlledLoad ? 'TIME_OF_USE_CONT_LOAD' : 'TIME_OF_USE',
      timeZone: 'AEST',
      terms: 'Usage rates are billed in AEST.',
      meterTypes: ['Type 4', 'Type 4a', 'Type 5', 'Type 6'],
      eligibility: [{ type: 'EXISTING_SMART_METER' }],
      tariffPeriod: [
        {
          startDate: '10-01',
          endDate: '04-30',
          rateBlockUType: 'timeOfUseRates',
          timeOfUseRates: [
            band('0.5349', '06:00-08:59', '16:00-22:59'),
            band('0.3197', '23:00-05:59'),
            band('0.1787', '09:00-10:59', '15:00-15:59'),
            tier('11:00-14:59', 'Oct-Apr, 11:00-15:00 (AEST)'),
          ],
        },
        {
          startDate: '05-01',
          endDate: '09-30',
          rateBlockUType: 'timeOfUseRates',
          timeOfUseRates: [
            band('0.5349', '07:00-09:59', '17:00-23:59'),
            band('0.3197', '00:00-06:59'),
            band('0.1787', '10:00-11:59', '16:00-16:59'),
            tier('12:00-15:59', 'May-Sep, 12:00-16:00 (AEST)'),
          ],
        },
      ],
      controlledLoad: controlledLoad
        ? [
            band('0.3832', '07:00-09:00', '17:00-23:00'),
            band('0.2612', '23:00-07:00'),
            band('0.1267', '09:00-17:00'),
          ].map((b) => ({ rateBlockUType: 'timeOfUseRates', timeOfUseRates: [b] }))
        : undefined,
    },
  }
}

export const moreTimers = [
  [
    'ENG1118353SRE1@EME',
    '2026-06-30T14:07:36.481Z',
    '2026-07-01',
    false,
    false,
    false,
    'f435a048c63b4f6763f0533789e0bc85a3c360658a85911a7c56807693560ae2',
  ],
  [
    'ENG1118354SRE1@EME',
    '2026-06-30T14:07:35.487Z',
    '2026-07-01',
    true,
    false,
    false,
    '6485d8eac7d370c94e8044ce24201de44b575b3c315ee6603b232888a10a7a71',
  ],
  [
    'ENG1118355SRE3@EME',
    '2026-09-21T06:29:48.236Z',
    '2026-09-21',
    false,
    true,
    true,
    'f02602637ccd11a8b625ddbf2251cf986f7b28ac47198b0dd8a4fec5da3c686e',
  ],
  [
    'ENG1118356SRE3@EME',
    '2026-09-21T06:29:48.046Z',
    '2026-09-21',
    true,
    true,
    true,
    '7fe1d854a1e08fd363240a6218722fb7636130dfd52d239b26a6e2684cee3634',
  ],
  [
    'ENG1118357SRE2@EME',
    '2026-09-21T06:29:48.338Z',
    '2026-09-21',
    false,
    false,
    true,
    '788ee0c579a950cc3ce38c163c0a376dc19a2da2d948486875792acd642dc325',
  ],
  [
    'ENG1118358SRE2@EME',
    '2026-09-21T06:29:48.340Z',
    '2026-09-21',
    true,
    false,
    true,
    '098200701f3e31a6aa70a15e0b029438040395414d5eedfedd2457ae3eb009ed',
  ],
] as const

export function timerOffer([
  planId,
  lastUpdated,
  start,
  controlledLoad,
  extendedMeters,
  business,
  pin,
]: (typeof moreTimers)[number]) {
  const offer = seasonalStanding({ controlledLoad })
  Object.assign(offer.selection.scope, { planId, lastUpdated })
  offer.effectiveFrom = start + 'T00:00:00.000Z'
  offer.selection.conflictingHoursSha256 = pin
  const c = offer.electricityContract
  if (!extendedMeters) c.meterTypes.splice(2)
  if (business) {
    offer.displayName = 'Standing home business'
    const restriction = {
      type: 'OTHER',
      information: 'SOHO',
      description: 'Only available to home business customers',
    }
    c.eligibility.push(restriction)
  }
  return offer
}
