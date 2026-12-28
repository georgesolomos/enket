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
  meterTypes?: readonly string[]
  circuitDates?: { startDate: string; endDate: string }
  calendarYear?: boolean
  clock?: 'AEST' | 'LOCAL'
  isFixed?: boolean
  existingSmartMeter?: boolean
  otherEligibility?: string
  eligibilitySha256?: string
  additionalFeeInformation?: string
  incentive?: string
  retailerCredit?: {
    period: 'P1Y' | 'P1D'
    unitPrice: string
    dates?: { startDate: string; endDate: string }
  }
  primaryLoadSha256?: string
  solarSharerSha256?: string
}

const alinta = {
  calendarYear: true,
  existingSmartMeter: true,
  endpoint: 'alinta',
  start: '2026-07-09',
  tail: '0.17876',
} as const
const covau = {
  calendarYear: true,
  existingSmartMeter: true,
  endpoint: 'covau',
  clock: 'AEST',
  tail: '0.1787',
} as const
const diamond = {
  endpoint: 'diamond',
  start: '2026-08-07',
  end: '2027-07-01',
  meterTypes: ['Type 4', 'Type 5', 'Type 4a'],
  tail: '0.178756',
} as const
const energyAustralia = {
  endpoint: 'energyaustralia',
  start: '2026-10-01',
  meterTypes: ['Type 4', 'Type 4a', 'Type 5'],
  existingSmartMeter: true,
  incentive: 'PowerResponse event participation may qualify for a rebate.',
  retailerCredit: { period: 'P1Y', unitPrice: '0.03' },
  tail: '0.178756',
} as const
const globird = {
  endpoint: 'globird',
  start: '2026-07-03',
  end: '2027-06-30',
  tail: '0.178756',
} as const
const lumo = {
  endpoint: 'lumo',
  start: '2026-12-15',
  tail: '0.17875',
} as const
const powershop = {
  existingSmartMeter: true,
  endpoint: 'powershop',
  start: '2026-12-10',
  tail: '0.178756',
} as const
const redEnergy = {
  endpoint: 'red-energy',
  start: '2026-12-15',
  tail: '0.17875',
  incentive:
    'Primary load only, noon to 3 pm daily. Reasonable use 24 kWh. Controlled load charged separately.',
  retailerCredit: {
    period: 'P1Y',
    unitPrice: '0.02',
    dates: { startDate: '2025-07-01', endDate: '9999-12-31' },
  },
} as const
const sumo = {
  endpoint: 'sumo-power',
  start: '2026-11-18',
  clock: 'AEST',
  calendarYear: true,
  existingSmartMeter: true,
  tail: '0.1787',
  retailerCredit: {
    period: 'P1D',
    unitPrice: '0.00',
    dates: { startDate: '2026-04-01', endDate: '2026-12-31' },
  },
} as const
const tango = {
  endpoint: 'tango',
  start: '2026-10-01',
  clock: 'AEST',
  calendarYear: true,
  otherEligibility: 'Residential opt-in, local network and smart meter required.',
  eligibilitySha256: '03ae37c852be53216b4047ee558e9167c9f0df8ad343d4075ef78b7ac03daef4',
  additionalFeeInformation: 'Usage aggregated in AEST with a possible local time adjustment.',
  tail: '0.178756',
  retailerCredit: {
    period: 'P1D',
    unitPrice: '0.00',
    dates: { startDate: '2023-07-01', endDate: '2030-12-31' },
  },
} as const
const firstEnergy = {
  endpoint: '1st-energy',
  calendarYear: true,
  tail: '0.17875',
} as const
// Reduced standing offers. Keep the exact noon tail and use illustrative
// positive rates elsewhere. Each separate circuit stays outside general use.
export const discoveryDailyFixtures = {
  alinta: {
    ...alinta,
    planId: 'ALI1138361SRE2@EME',
    lastUpdated: '2026-07-09T05:07:16.178Z',
    blocks: 3,
  },
  covau: {
    ...covau,
    planId: 'COV1117999SRE1@EME',
    solarSharerSha256: '4253c29a600d63e89279ab1a146190d66741ef3da4b4f018f49672b9103ab053',
    lastUpdated: '2026-06-30T14:06:51.067Z',
    start: '2026-07-01',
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
    ...globird,
    planId: 'GLO1128317SRE2@EME',
    lastUpdated: '2026-07-03T07:56:30.462Z',
    blocks: 1,
  },
  lumo: {
    ...lumo,
    planId: 'LUM1116702SRE3@EME',
    lastUpdated: '2026-12-14T14:05:26.023Z',
    primaryLoadSha256: 'c982deef26b32449a2d70ed034c9de16e50447bc802b873717e5cf3aebe4a6f7',
    blocks: 0,
  },
  powershop: {
    ...powershop,
    planId: 'PSH1221650SRE1@EME',
    lastUpdated: '2026-12-09T14:05:25.109Z',
    blocks: 1,
  },
} as const satisfies Record<string, DailyFixture>

export const dailyFixtures = {
  ...discoveryDailyFixtures,
  flowStanding: {
    endpoint: 'flow-power',
    planId: 'FP11199353SRE1@EME',
    solarSharerSha256: '1fa355a9adbf7a816f2586ec7c72494c34b311aee70c7355487dc5d766d66d2e',
    lastUpdated: '2026-09-30T14:05:36.076Z',
    start: '2026-10-01',
    end: '2027-06-30',
    blocks: 0,
    meterTypes: ['Type 4'],
    isFixed: true,
    tail: '0.17875636',
  },
  covauControlled: {
    ...covau,
    planId: 'COV1165753SRE1@EME',
    lastUpdated: '2026-09-08T14:05:21.644Z',
    start: '2026-09-09',
    blocks: 3,
    circuitDates: { startDate: '2026-01-01', endDate: '2026-12-31' },
    retailerCredit: {
      period: 'P1D',
      unitPrice: '0.00',
      dates: { startDate: '2026-01-01', endDate: '2030-06-30' },
    },
    solarSharerSha256: '474c778470bcec7c9cb8283e9faaf8bad952083b8ff059b0d87267c7fb7a47b1',
  },
  diamondGeneral: {
    ...diamond,
    planId: 'DIA1122061SRE2@EME',
    lastUpdated: '2026-08-07T03:51:07.057Z',
    solarSharerSha256: '6f78b9d6b18804b4ed2df62dfe53c15c8b4a23d4193eb296e3425f3c2c0f6cd7',
    blocks: 0,
  },
  diamondControlled: {
    ...diamond,
    planId: 'DIA1122062SRE2@EME',
    lastUpdated: '2026-08-07T03:51:07.082Z',
    solarSharerSha256: 'a15f8988b823515a8a7a8f2d5a156b7e0c6536dc92c7a7cc1d5d108ad4ed34f5',
    blocks: 1,
  },
  energyAustraliaGeneral: {
    ...energyAustralia,
    planId: 'ENE1147744SRE3@EME',
    lastUpdated: '2026-09-30T14:07:41.315Z',
    solarSharerSha256: '52340607749e1496c1271e81854d723f139447d3259ac36136811ea71bc42081',
    blocks: 0,
  },
  energyAustraliaControlled: {
    ...energyAustralia,
    planId: 'ENE1147745SRE3@EME',
    lastUpdated: '2026-09-30T14:07:40.874Z',
    solarSharerSha256: '7e58cb0c481583cadc4eb14b46e45a60661faec58feec1ffa0306bd11cf3c018',
    blocks: 3,
  },
  firstEnergyGeneral: {
    ...firstEnergy,
    planId: '1ST1123336SRE1@EME',
    lastUpdated: '2026-06-30T14:06:55.093Z',
    start: '2026-07-01',
    blocks: 0,
  },
  firstEnergyControlled: {
    ...firstEnergy,
    planId: '1ST1166240SRE1@EME',
    circuitDates: { startDate: '2026-01-01', endDate: '2026-12-31' },
    lastUpdated: '2026-09-08T05:03:22.533Z',
    start: '2026-09-08',
    blocks: 1,
  },
  alintaGeneral: {
    ...alinta,
    planId: 'ALI1138360SRE2@EME',
    lastUpdated: '2026-07-09T05:07:16.348Z',
    blocks: 0,
  },
  globirdGeneral: {
    ...globird,
    planId: 'GLO1128316SRE2@EME',
    lastUpdated: '2026-07-03T07:56:30.474Z',
    blocks: 0,
  },
  lumoSR: {
    ...lumo,
    planId: 'LUM1116704SRE3@EME',
    lastUpdated: '2026-12-14T14:05:26.573Z',
    primaryLoadSha256: '171a63e8590c72513f0ba9851db4ab2b7ea0f817b920141e365057f5e20c3b82',
    blocks: 0,
  },
  lumoSRCL: {
    ...lumo,
    planId: 'LUM1116703SRE3@EME',
    circuitDates: { startDate: '2024-10-31', endDate: '9999-12-31' },
    lastUpdated: '2026-12-14T14:05:25.554Z',
    primaryLoadSha256: '1c092f8d82ff3d61b00fdb2f0f98ef1262b15e9f806fd9b0923c80782b0a7934',
    blocks: 1,
  },
  lumoTUCL: {
    ...lumo,
    planId: 'LUM1116705SRE3@EME',
    circuitDates: { startDate: '2024-07-01', endDate: '9999-12-31' },
    lastUpdated: '2026-12-14T14:05:25.806Z',
    primaryLoadSha256: 'f5afd59b80aeece5f53930ab8d756767b930db23061654d3ffdb035fc9a44eb0',
    blocks: 3,
  },
  powershopGeneral: {
    ...powershop,
    planId: 'PSH1221614SRE1@EME',
    lastUpdated: '2026-12-09T14:05:24.322Z',
    blocks: 0,
  },
  redSR: {
    ...redEnergy,
    planId: 'RED1116698SRE3@EME',
    solarSharerSha256: '99384a24627a71986b8beabdd9d51b6d03ddf585d46241aa89810de7a015941c',
    lastUpdated: '2026-12-14T14:05:46.845Z',
    blocks: 0,
  },
  redTU: {
    ...redEnergy,
    planId: 'RED1116701SRE3@EME',
    solarSharerSha256: '839c2bde8752ea53308eaa09e4910c5d084bbda0f926ee2be0e32c687dbce4ee',
    lastUpdated: '2026-12-14T14:05:46.874Z',
    blocks: 0,
  },
  redSRCL: {
    ...redEnergy,
    planId: 'RED1116700SRE3@EME',
    solarSharerSha256: '537a708a1951c4923cb7402f088a2cd36812fb51fd2000a3a7f6d83919a41f88',
    lastUpdated: '2026-12-14T14:05:46.864Z',
    blocks: 1,
    circuitDates: { startDate: '2024-10-31', endDate: '9999-12-31' },
  },
  redTUCL: {
    ...redEnergy,
    planId: 'RED1116699SRE3@EME',
    solarSharerSha256: '276cb3e05684cc1cffb8dee354b0a264049eb3a3b6fc7dcefb730e9ca411d890',
    lastUpdated: '2026-12-14T14:05:46.819Z',
    blocks: 3,
    circuitDates: { startDate: '2024-07-01', endDate: '9999-12-31' },
  },
  sumoGeneral: {
    ...sumo,
    planId: 'SUM1125533SRE3@EME',
    solarSharerSha256: 'ba3af2a34b72a20c5b002b78fe547505a6feba9b0228b5380d23fcdd6d36a3a8',
    lastUpdated: '2026-11-18T06:07:50.206Z',
    blocks: 0,
  },
  sumoControlled: {
    ...sumo,
    planId: 'SUM1125536SRE4@EME',
    solarSharerSha256: 'c7ddec848a5556e921991975d7add04b3c759638d1af6be05fe350aac10d0284',
    lastUpdated: '2026-11-18T06:07:50.540Z',
    blocks: 3,
    circuitDates: { startDate: '2026-01-01', endDate: '2026-12-31' },
  },
  tangoGeneral: {
    ...tango,
    planId: 'TAN1128312SRE2@EME',
    solarSharerSha256: 'c7ee8fe67b3110853a89981015d2f354a77c05dcc23a4609c26f1b96eb26eb3d',
    lastUpdated: '2026-09-30T14:06:49.659Z',
    blocks: 0,
  },
  tangoControlled: {
    ...tango,
    planId: 'TAN1128313SRE2@EME',
    solarSharerSha256: '87ee331608e8ab0804fdb27e4af0903dba28b5582460d234577beca8ffff2456',
    lastUpdated: '2026-09-30T14:06:48.548Z',
    blocks: 1,
    circuitDates: { startDate: '2026-01-01', endDate: '2026-12-31' },
  },
} as const satisfies Record<string, DailyFixture>

export function dailyOffer(fixture: DailyFixture) {
  const { endpoint, planId, lastUpdated, start, end, tail, blocks } = fixture
  const selection: Selection = {
    scope: { ...area, endpoint, planId, lastUpdated },
    family: 'daily-24kWh',
    ...(fixture.eligibilitySha256 && {
      accessReview: {
        eligibilitySha256: fixture.eligibilitySha256,
        additionalRequirements: [],
      },
    }),
    ...(fixture.solarSharerSha256 && { solarSharerSha256: fixture.solarSharerSha256 }),
    ...(fixture.primaryLoadSha256 && { primaryLoadSha256: fixture.primaryLoadSha256 }),
    controlledLoad: blocks > 0,
    fairUseExampleKWh: null,
  }
  const eligibility: { type: string; description?: string }[] = []
  if (fixture.existingSmartMeter) eligibility.push({ type: 'EXISTING_SMART_METER' })
  if (fixture.otherEligibility)
    eligibility.push({ type: 'OTHER', description: fixture.otherEligibility })
  const meterTypes = ['Type 4']
  if (endpoint !== 'globird') meterTypes.push('Type 4a')
  if (endpoint === 'alinta' || endpoint === 'powershop') meterTypes.push('Type 5')
  const incentive =
    endpoint === 'lumo'
      ? '24 kWh per day 12pm-3pm on primary load, reasonable use applies.'
      : fixture.incentive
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
      ...(fixture.isFixed !== undefined && { isFixed: fixture.isFixed }),
      timeZone: fixture.clock ?? 'LOCAL',
      meterTypes: fixture.meterTypes ? [...fixture.meterTypes] : meterTypes,
      eligibility: eligibility.length ? eligibility : undefined,
      additionalFeeInformation: fixture.additionalFeeInformation,
      pricingModel: blocks ? 'TIME_OF_USE_CONT_LOAD' : 'TIME_OF_USE',
      controlledLoad: blocks
        ? Array.from({ length: blocks }, () => ({
            ...fixture.circuitDates,
            rateBlockUType: blocks === 3 ? 'timeOfUseRates' : 'singleRate',
          }))
        : undefined,
      incentives: incentive ? [{ description: incentive }] : undefined,
      ...(fixture.retailerCredit && {
        solarFeedInTariff: [
          {
            ...fixture.retailerCredit.dates,
            payerType: 'RETAILER',
            scheme: 'OTHER',
            tariffUType: 'singleTariff',
            singleTariff: {
              period: fixture.retailerCredit.period,
              rates: [{ unitPrice: fixture.retailerCredit.unitPrice, measureUnit: 'KWH' }],
            },
          },
        ],
      }),
      tariffPeriod: [
        {
          startDate: fixture.calendarYear ? '01-01' : '07-01',
          endDate: fixture.calendarYear ? '12-31' : '06-30',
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

const daylight = {
  endpoint: 'diamond',
  start: '2026-08-07',
  end: '2027-07-01',
  meterTypes: ['Type 4', 'Type 5', 'Type 4a'],
  tail: '0.143915',
  retailerCredit: { period: 'P1Y', unitPrice: '0.031' },
} as const
const marketSharer = {
  start: '2026-12-10',
  meterTypes: ['Type 4', 'Type 4a', 'Type 5'],
  existingSmartMeter: true,
  tail: '0.178756',
  retailerCredit: { period: 'P1Y', unitPrice: '0.01' },
} as const

export const marketFixtures = [
  {
    ...daylight,
    planId: 'DIA1122059MRE2@EME',
    lastUpdated: '2026-08-07T03:51:07.076Z',
    blocks: 0,
    pin: '06a3d8e2a70544b8f6e994be5c2d536d84360b01abbf632999e9268d5747f0d8',
  },
  {
    ...daylight,
    planId: 'DIA1122060MRE2@EME',
    lastUpdated: '2026-08-07T03:51:06.921Z',
    blocks: 1,
    pin: '0c79843662b95f3b1ed4cd59667639f7dad62f4c11cc28a07d2a3e4833ea4cf5',
  },
  {
    ...marketSharer,
    endpoint: 'kogan',
    planId: 'KOG1221648MRE1@EME',
    lastUpdated: '2026-12-09T14:05:23.567Z',
    blocks: 0,
    pin: '0524c791dd8797c1f3612ac86f1085a2b7e2439e11771fd0497eca3b604c8fcc',
  },
  {
    ...marketSharer,
    endpoint: 'kogan',
    planId: 'KOG1221651MRE1@EME',
    lastUpdated: '2026-12-09T14:05:24.324Z',
    blocks: 1,
    pin: '7f576ce6f9e365be1384ca991be756f83dfae88386a8b08a83a035cb13389bf3',
  },
  {
    ...marketSharer,
    endpoint: 'powershop',
    planId: 'PSH1221610MRE1@EME',
    lastUpdated: '2026-12-09T14:05:24.268Z',
    blocks: 0,
    pin: '5e309135ad72712b423ec406f9b2c7d3be8da62ab0a621ba4bbc7d376ba56757',
  },
  {
    ...marketSharer,
    endpoint: 'powershop',
    planId: 'PSH1221649MRE1@EME',
    lastUpdated: '2026-12-09T14:05:25.189Z',
    blocks: 1,
    pin: 'a513d35feb9e8fa92583e2e101ef330fdade5c32b62512065b6efeb0f0e9b290',
  },
] as const

export function marketOffer(fixture: DailyFixture & { pin: string }) {
  const offer = dailyOffer(fixture)
  offer.type = 'MARKET'
  offer.selection.marketTermsSha256 = fixture.pin
  return offer
}

// Each review covers the reduced incentive and exact scope.
export const lunchFixtures = [
  {
    planId: 'GLO1176090MRE3@EME',
    lastUpdated: '2026-12-14T23:32:48.584Z',
    start: '2026-12-15',
    blocks: 1,
    from: '11am',
    pin: '56f4b4394587a7fb297bdd307df6f214d5f150c5f6b34822d8b273f21cda91c2',
  },
  {
    planId: 'GLO1176091MRE3@EME',
    lastUpdated: '2026-12-14T23:32:48.645Z',
    start: '2026-12-15',
    blocks: 0,
    from: '11am',
    pin: 'b4ef247268b8c123de3fdbd93a655d82a4b9d301c4c8eebaa5615b4065503fde',
  },
  {
    planId: 'GLO1176090MRE2@EME',
    lastUpdated: '2026-09-30T14:05:50.185Z',
    start: '2026-10-01',
    blocks: 1,
    from: '11pm',
    pin: 'ce211bf4f0ab9077215e5183bb21473ecd27c694a300c508a866c6d6ce4e1b01',
  },
  {
    planId: 'GLO1176091MRE2@EME',
    lastUpdated: '2026-09-30T14:05:49.564Z',
    start: '2026-10-01',
    blocks: 0,
    from: '11pm',
    pin: '0a8cd62da81e80a55c992b26f3e59b887493cc1e7485f8ad4640b10ad3f4d824',
  },
] as const

export function freeLunch(fixture: (typeof lunchFixtures)[number] = lunchFixtures[0]) {
  const offer = dailyOffer({
    ...fixture,
    endpoint: 'globird',
    end: '2027-06-30',
    tail: '0.178756',
  })
  offer.type = 'MARKET'
  offer.displayName = 'FREELUNCH example'
  offer.electricityContract.incentives = [
    { description: 'General use ' + fixture.from + '-2pm, first 24 kWh per day.' },
  ]
  offer.selection.conflictingHoursSha256 = fixture.pin
  return offer
}
