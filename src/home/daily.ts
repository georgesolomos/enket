import type { DailyVersion } from './catalogue.ts'

type DailyTerms = Pick<
  DailyVersion,
  'endpoint' | 'offerType' | 'planId' | 'lastUpdated' | 'effectiveFrom' | 'effectiveTo'
>
type DailyRevision = DailyTerms & {
  controlledLoadTypes: readonly ('singleRate' | 'timeOfUseRates')[]
  meterTypes: readonly string[]
  clock: DailyVersion['freeWindow']['clock']
  season: DailyVersion['freeWindow']['season']
  tail: string | null
  controlledLoadDates?: { from: string; through: string }
  eligibility?: 'reviewed-other' | 'existing-smart-meter'
  marketHours?: 'listed' | '11:00' | '23:00'
  primaryLoadReview?: true
  fixedPriceReview?: true
  solarSharer?: {
    period: 'P1Y' | 'P1D'
    listedBlockKWh: 24 | null
    retailerDailyKWh: number | null
    billingPeriodAverageKWhPerDay?: number
    retailerBatteryCharging?: 'included-in-primary-load'
    localClockReview?: true
    retainIncompleteTier?: true
    namedExcess?: NonNullable<DailyVersion['freeWindow']['namedExcess']>
  }
  checks: readonly string[]
}
type DailyFacts = DailyTerms &
  Pick<
    DailyVersion,
    | 'fixedOffer'
    | 'controlledLoadBlocks'
    | 'controlledLoad'
    | 'controlledLoadDates'
    | 'meterTypes'
    | 'freeWindow'
  >

// Exact historical offers. Matching hours do not establish a
// regulated entitlement, a shared allowance or a right to charge.
const january = { from: '01-01', through: '12-31' }
const july = { from: '07-01', through: '06-30' }
const juneEnd = '2027-06-30T00:00:00.000Z'
const meters = ['Type 4', 'Type 4a']
// These profiles describe reviewed source shapes. Only a matching private
// review can activate the regional rule on an individual example date.
const aglSharer = {
  offerType: 'STANDING',
  endpoint: 'agl',
  effectiveFrom: '2026-12-09T00:00:00.000Z',
  effectiveTo: null,
  meterTypes: meters,
  clock: 'LOCAL',
  season: july,
  tail: '0.178756',
  solarSharer: { period: 'P1Y', listedBlockKWh: 24, retailerDailyKWh: 24 },
  checks: ['smart-meter', 'network-tariff', 'reasonable-use'],
} as const
const ovoSharer = {
  offerType: 'STANDING',
  endpoint: 'ovo-energy',
  effectiveFrom: '2026-07-01T00:00:00.000Z',
  effectiveTo: null,
  meterTypes: ['Type 5', ...meters],
  clock: 'LOCAL',
  season: july,
  tail: null,
  solarSharer: { period: 'P1D', listedBlockKWh: null, retailerDailyKWh: 24 },
  checks: ['smart-meter'],
} as const
const firstEnergy = {
  offerType: 'STANDING',
  endpoint: '1st-energy',
  effectiveTo: null,
  meterTypes: meters,
  clock: 'LOCAL',
  season: january,
  tail: '0.17875',
  checks: ['meter'],
} as const
const alinta = {
  offerType: 'STANDING',
  endpoint: 'alinta',
  effectiveFrom: '2026-07-09T00:00:00.000Z',
  effectiveTo: null,
  meterTypes: [...meters, 'Type 5'],
  clock: 'LOCAL',
  season: january,
  tail: '0.17876',
  eligibility: 'existing-smart-meter',
  checks: ['smart-meter', 'network-tariff', 'contract', 'qualifications'],
} as const
const covau = {
  offerType: 'STANDING',
  endpoint: 'covau',
  eligibility: 'existing-smart-meter',
  effectiveTo: null,
  meterTypes: meters,
  clock: 'AEST',
  season: january,
  tail: '0.1787',
  solarSharer: {
    period: 'P1D',
    listedBlockKWh: 24,
    retailerDailyKWh: 24,
    localClockReview: true,
    retainIncompleteTier: true,
  },
  checks: ['smart-meter', 'fixed-aest', 'meter-clock', 'qualifications'],
} as const
const diamond = {
  offerType: 'STANDING',
  endpoint: 'diamond',
  effectiveFrom: '2026-08-07T00:00:00.000Z',
  effectiveTo: '2027-07-01T00:00:00.000Z',
  meterTypes: ['Type 4', 'Type 5', 'Type 4a'],
  clock: 'LOCAL',
  season: july,
  tail: '0.178756',
  solarSharer: {
    period: 'P1D',
    listedBlockKWh: 24,
    retailerDailyKWh: 24,
    retainIncompleteTier: true,
  },
  // The SA standing rate sheet prints 11–2 despite the local noon listings.
  checks: ['smart-meter', 'network-tariff', 'offer-end', 'free-window-hours'],
} as const
const energyAustralia = {
  offerType: 'STANDING',
  endpoint: 'energyaustralia',
  effectiveFrom: '2026-10-01T00:00:00.000Z',
  effectiveTo: null,
  meterTypes: [...meters, 'Type 5'],
  eligibility: 'existing-smart-meter',
  clock: 'LOCAL',
  season: july,
  tail: '0.178756',
  solarSharer: {
    period: 'P1D',
    listedBlockKWh: 24,
    retailerDailyKWh: null,
    billingPeriodAverageKWhPerDay: 24,
    retainIncompleteTier: true,
  },
  checks: [
    'smart-meter',
    'network-tariff',
    'billing-period-average',
    'power-response-events',
    'greenpower',
    'feed-in-eligibility',
    'government-eligibility',
    'scheme-combination',
  ],
} as const
const globird = {
  offerType: 'STANDING',
  endpoint: 'globird',
  effectiveFrom: '2026-07-03T00:00:00.000Z',
  effectiveTo: juneEnd,
  meterTypes: ['Type 4'],
  clock: 'LOCAL',
  season: july,
  tail: '0.178756',
  checks: ['type-4-meter', 'offer-end'],
} as const
const lumo = {
  offerType: 'STANDING',
  endpoint: 'lumo',
  effectiveFrom: '2026-12-15T00:00:00.000Z',
  effectiveTo: null,
  meterTypes: meters,
  clock: 'LOCAL',
  season: july,
  tail: '0.17875',
  primaryLoadReview: true,
  checks: ['meter', 'meter-clock', 'network-tariff', 'primary-load', 'reasonable-use'],
} as const
const powershop = {
  offerType: 'STANDING',
  endpoint: 'powershop',
  effectiveFrom: '2026-12-10T00:00:00.000Z',
  effectiveTo: null,
  meterTypes: [...meters, 'Type 5'],
  clock: 'LOCAL',
  season: july,
  tail: '0.178756',
  eligibility: 'existing-smart-meter',
  checks: ['smart-meter', 'network-tariff', 'qualifications'],
} as const
const redEnergy = {
  offerType: 'STANDING',
  endpoint: 'red-energy',
  effectiveFrom: '2026-12-15T00:00:00.000Z',
  effectiveTo: null,
  meterTypes: meters,
  clock: 'LOCAL',
  season: july,
  tail: '0.17875',
  // The review covers the whole detail, including the primary-load incentive.
  solarSharer: {
    period: 'P1D',
    listedBlockKWh: 24,
    retailerDailyKWh: 24,
    retailerBatteryCharging: 'included-in-primary-load',
    retainIncompleteTier: true,
  },
  checks: [
    'smart-meter',
    'meter-clock',
    'network-tariff',
    'primary-load',
    'reasonable-use',
    'market-benefits',
    'feed-in-eligibility',
    'government-eligibility',
    'scheme-combination',
  ],
} as const
const sumo = {
  endpoint: 'sumo-power',
  offerType: 'STANDING',
  effectiveFrom: '2026-11-18T00:00:00.000Z',
  effectiveTo: null,
  meterTypes: meters,
  eligibility: 'existing-smart-meter',
  clock: 'AEST',
  season: january,
  tail: '0.1787',
  solarSharer: {
    period: 'P1D',
    listedBlockKWh: 24,
    retailerDailyKWh: 24,
    localClockReview: true,
    retainIncompleteTier: true,
  },
  checks: ['smart-meter', 'fixed-aest', 'meter-clock', 'network-tariff', 'feed-in-dates'],
} as const
const tango = {
  endpoint: 'tango',
  offerType: 'STANDING',
  effectiveFrom: '2026-10-01T00:00:00.000Z',
  effectiveTo: null,
  meterTypes: meters,
  eligibility: 'reviewed-other',
  clock: 'AEST',
  season: january,
  tail: '0.178756',
  solarSharer: {
    period: 'P1D',
    listedBlockKWh: 24,
    retailerDailyKWh: 24,
    localClockReview: true,
    retainIncompleteTier: true,
  },
  // The feed mentions a possible local adjustment. Only the protected
  // general-use window has a verified clock for these revisions.
  checks: [
    'smart-meter',
    'area-availability',
    'network-tariff',
    'fixed-aest',
    'meter-clock',
    'local-time-adjustment',
    'rate-units',
    'feed-in-eligibility',
    'government-eligibility',
    'scheme-combination',
  ],
} as const
const marketNoon = {
  offerType: 'MARKET',
  marketHours: 'listed',
  clock: 'LOCAL',
  season: july,
} as const
const daylight = {
  ...marketNoon,
  endpoint: 'diamond',
  effectiveFrom: '2026-08-07T00:00:00.000Z',
  effectiveTo: '2027-07-01T00:00:00.000Z',
  meterTypes: ['Type 4', 'Type 5', 'Type 4a'],
  tail: '0.143915',
  checks: [
    'interval-meter',
    'network-tariff',
    'daylight-opt-in',
    'offer-end',
    'referral-discount',
    'greenpower',
    'feed-in-eligibility',
    'government-eligibility',
    'scheme-combination',
  ],
} as const
const marketSharer = {
  ...marketNoon,
  effectiveFrom: '2026-12-10T00:00:00.000Z',
  effectiveTo: null,
  meterTypes: [...meters, 'Type 5'],
  eligibility: 'existing-smart-meter',
  tail: '0.178756',
  checks: [
    'smart-meter',
    'network-tariff',
    'qualifications',
    'signup-card-or-direct-debit',
    'feed-in-eligibility',
    'government-eligibility',
    'scheme-combination',
  ],
} as const
const koganMarket = {
  ...marketSharer,
  endpoint: 'kogan',
  checks: [...marketSharer.checks, 'excess-rate'],
} as const
const powershopMarket = {
  ...marketSharer,
  endpoint: 'powershop',
  checks: [...marketSharer.checks, 'greenpower'],
} as const
const freeLunch = {
  endpoint: 'globird',
  offerType: 'MARKET',
  effectiveTo: juneEnd,
  meterTypes: ['Type 4'],
  clock: 'LOCAL',
  season: july,
  tail: '0.178756',
  checks: ['type-4-meter', 'offer-end', 'free-window-hours', 'daily-reset', 'general-use'],
} as const
const octoberLunch = {
  ...freeLunch,
  effectiveFrom: '2026-10-01T00:00:00.000Z',
  marketHours: '23:00',
} as const
const decemberLunch = {
  ...freeLunch,
  effectiveFrom: '2026-12-15T00:00:00.000Z',
  marketHours: '11:00',
} as const
const dailyRevisions: readonly DailyRevision[] = [
  {
    offerType: 'STANDING',
    endpoint: 'amber',
    planId: 'AMB1127898SRE1@EME',
    lastUpdated: '2026-07-01T23:27:23.537Z',
    effectiveFrom: '2026-07-02T00:00:00.000Z',
    effectiveTo: null,
    controlledLoadTypes: [],
    meterTypes: ['Type 0'],
    clock: 'LOCAL',
    season: july,
    tail: '0.178756',
    fixedPriceReview: true,
    solarSharer: { period: 'P1D', listedBlockKWh: 24, retailerDailyKWh: 24 },
    checks: [
      'smart-meter',
      'meter-conflict',
      'network-tariff',
      'billing-frequency',
      'direct-debit',
      'self-scheduling',
    ],
  },
  {
    ...aglSharer,
    planId: 'AGL1123054SRE3@EME',
    lastUpdated: '2026-12-09T04:45:15.807Z',
    controlledLoadTypes: [],
  },
  {
    ...aglSharer,
    planId: 'AGL1175154SRE3@EME',
    lastUpdated: '2026-12-09T04:45:24.748Z',
    controlledLoadTypes: ['singleRate'],
  },
  {
    ...aglSharer,
    planId: 'AGL1175153SRE3@EME',
    lastUpdated: '2026-12-09T04:45:16.492Z',
    controlledLoadTypes: ['timeOfUseRates', 'timeOfUseRates', 'timeOfUseRates'],
  },
  {
    offerType: 'STANDING',
    endpoint: 'origin',
    planId: 'ORI1139976SRE4@EME',
    lastUpdated: '2026-09-30T14:06:48.574Z',
    effectiveFrom: '2026-10-01T00:00:00.000Z',
    effectiveTo: null,
    controlledLoadTypes: [],
    meterTypes: meters,
    clock: 'LOCAL',
    season: july,
    tail: null,
    eligibility: 'reviewed-other',
    solarSharer: {
      period: 'P1Y',
      listedBlockKWh: null,
      retailerDailyKWh: 24,
      namedExcess: { band: 'Solar Soak', audPerKWh: '0.17875' },
    },
    checks: ['smart-meter', 'area-availability', 'feed-in-eligibility'],
  },
  {
    ...ovoSharer,
    planId: 'OVO1110158SRE3@EME',
    lastUpdated: '2026-06-30T23:13:30.989Z',
    controlledLoadTypes: [],
  },
  {
    ...ovoSharer,
    planId: 'OVO1110157SRE3@EME',
    lastUpdated: '2026-06-30T23:13:30.896Z',
    controlledLoadTypes: ['singleRate'],
    controlledLoadDates: { from: '2023-07-01', through: '2024-06-30' },
  },
  {
    ...firstEnergy,
    planId: '1ST1123336SRE1@EME',
    lastUpdated: '2026-06-30T14:06:55.093Z',
    effectiveFrom: '2026-07-01T00:00:00.000Z',
    controlledLoadTypes: [],
  },
  {
    ...firstEnergy,
    planId: '1ST1166240SRE1@EME',
    lastUpdated: '2026-09-08T05:03:22.533Z',
    effectiveFrom: '2026-09-08T00:00:00.000Z',
    controlledLoadTypes: ['singleRate'],
    controlledLoadDates: { from: '2026-01-01', through: '2026-12-31' },
  },
  {
    ...alinta,
    planId: 'ALI1138360SRE2@EME',
    lastUpdated: '2026-07-09T05:07:16.348Z',
    controlledLoadTypes: [],
  },
  {
    ...alinta,
    planId: 'ALI1138361SRE2@EME',
    lastUpdated: '2026-07-09T05:07:16.178Z',
    controlledLoadTypes: ['timeOfUseRates', 'timeOfUseRates', 'timeOfUseRates'],
  },
  {
    ...covau,
    planId: 'COV1117999SRE1@EME',
    lastUpdated: '2026-06-30T14:06:51.067Z',
    effectiveFrom: '2026-07-01T00:00:00.000Z',
    controlledLoadTypes: [],
  },
  {
    ...covau,
    planId: 'COV1165753SRE1@EME',
    lastUpdated: '2026-09-08T14:05:21.644Z',
    effectiveFrom: '2026-09-09T00:00:00.000Z',
    controlledLoadTypes: ['timeOfUseRates', 'timeOfUseRates', 'timeOfUseRates'],
    controlledLoadDates: { from: '2026-01-01', through: '2026-12-31' },
  },
  {
    ...diamond,
    planId: 'DIA1122061SRE2@EME',
    lastUpdated: '2026-08-07T03:51:07.057Z',
    controlledLoadTypes: [],
  },
  {
    ...diamond,
    planId: 'DIA1122062SRE2@EME',
    lastUpdated: '2026-08-07T03:51:07.082Z',
    controlledLoadTypes: ['singleRate'],
  },
  {
    ...energyAustralia,
    planId: 'ENE1147744SRE3@EME',
    lastUpdated: '2026-09-30T14:07:41.315Z',
    controlledLoadTypes: [],
  },
  {
    ...energyAustralia,
    planId: 'ENE1147745SRE3@EME',
    lastUpdated: '2026-09-30T14:07:40.874Z',
    controlledLoadTypes: ['timeOfUseRates', 'timeOfUseRates', 'timeOfUseRates'],
  },
  {
    offerType: 'STANDING',
    endpoint: 'flow-power',
    planId: 'FP11199353SRE1@EME',
    lastUpdated: '2026-09-30T14:05:36.076Z',
    effectiveFrom: '2026-10-01T00:00:00.000Z',
    effectiveTo: juneEnd,
    controlledLoadTypes: [],
    meterTypes: ['Type 4'],
    clock: 'LOCAL',
    season: july,
    tail: '0.17875636',
    solarSharer: {
      period: 'P1D',
      listedBlockKWh: 24,
      retailerDailyKWh: 24,
      retailerBatteryCharging: 'included-in-primary-load',
      retainIncompleteTier: true,
    },
    checks: ['type-4-meter', 'smart-meter', 'network-tariff', 'direct-debit', 'offer-end'],
  },
  {
    offerType: 'STANDING',
    endpoint: 'future-x',
    planId: 'FXP1125577SRE1@EME',
    lastUpdated: '2026-07-01T00:32:10.606Z',
    effectiveFrom: '2026-07-01T00:00:00.000Z',
    effectiveTo: juneEnd,
    controlledLoadTypes: [],
    meterTypes: meters,
    clock: 'LOCAL',
    season: july,
    tail: '0.17875636',
    checks: ['meter', 'offer-end'],
  },
  {
    ...globird,
    planId: 'GLO1128316SRE2@EME',
    lastUpdated: '2026-07-03T07:56:30.474Z',
    controlledLoadTypes: [],
  },
  {
    ...globird,
    planId: 'GLO1128317SRE2@EME',
    lastUpdated: '2026-07-03T07:56:30.462Z',
    controlledLoadTypes: ['singleRate'],
  },
  {
    ...daylight,
    planId: 'DIA1122059MRE2@EME',
    lastUpdated: '2026-08-07T03:51:07.076Z',
    controlledLoadTypes: [],
  },
  {
    ...daylight,
    planId: 'DIA1122060MRE2@EME',
    lastUpdated: '2026-08-07T03:51:06.921Z',
    controlledLoadTypes: ['singleRate'],
  },
  {
    ...koganMarket,
    planId: 'KOG1221648MRE1@EME',
    lastUpdated: '2026-12-09T14:05:23.567Z',
    controlledLoadTypes: [],
  },
  {
    ...koganMarket,
    planId: 'KOG1221651MRE1@EME',
    lastUpdated: '2026-12-09T14:05:24.324Z',
    controlledLoadTypes: ['singleRate'],
  },
  {
    ...powershopMarket,
    planId: 'PSH1221610MRE1@EME',
    lastUpdated: '2026-12-09T14:05:24.268Z',
    controlledLoadTypes: [],
  },
  {
    ...powershopMarket,
    planId: 'PSH1221649MRE1@EME',
    lastUpdated: '2026-12-09T14:05:25.189Z',
    controlledLoadTypes: ['singleRate'],
  },
  {
    ...octoberLunch,
    planId: 'GLO1176090MRE2@EME',
    lastUpdated: '2026-09-30T14:05:50.185Z',
    controlledLoadTypes: ['singleRate'],
  },
  {
    ...octoberLunch,
    planId: 'GLO1176091MRE2@EME',
    lastUpdated: '2026-09-30T14:05:49.564Z',
    controlledLoadTypes: [],
  },
  {
    ...decemberLunch,
    planId: 'GLO1176090MRE3@EME',
    lastUpdated: '2026-12-14T23:32:48.584Z',
    controlledLoadTypes: ['singleRate'],
  },
  {
    ...decemberLunch,
    planId: 'GLO1176091MRE3@EME',
    lastUpdated: '2026-12-14T23:32:48.645Z',
    controlledLoadTypes: [],
  },
  {
    ...lumo,
    planId: 'LUM1116702SRE3@EME',
    lastUpdated: '2026-12-14T14:05:26.023Z',
    controlledLoadTypes: [],
  },
  {
    ...lumo,
    planId: 'LUM1116703SRE3@EME',
    controlledLoadDates: { from: '2024-10-31', through: '9999-12-31' },
    lastUpdated: '2026-12-14T14:05:25.554Z',
    controlledLoadTypes: ['singleRate'],
  },
  {
    ...lumo,
    planId: 'LUM1116704SRE3@EME',
    lastUpdated: '2026-12-14T14:05:26.573Z',
    controlledLoadTypes: [],
  },
  {
    ...lumo,
    planId: 'LUM1116705SRE3@EME',
    controlledLoadDates: { from: '2024-07-01', through: '9999-12-31' },
    lastUpdated: '2026-12-14T14:05:25.806Z',
    controlledLoadTypes: ['timeOfUseRates', 'timeOfUseRates', 'timeOfUseRates'],
  },
  {
    ...powershop,
    planId: 'PSH1221614SRE1@EME',
    lastUpdated: '2026-12-09T14:05:24.322Z',
    controlledLoadTypes: [],
  },
  {
    ...powershop,
    planId: 'PSH1221650SRE1@EME',
    lastUpdated: '2026-12-09T14:05:25.109Z',
    controlledLoadTypes: ['singleRate'],
  },
  {
    ...redEnergy,
    planId: 'RED1116698SRE3@EME',
    lastUpdated: '2026-12-14T14:05:46.845Z',
    controlledLoadTypes: [],
  },
  {
    ...redEnergy,
    planId: 'RED1116701SRE3@EME',
    lastUpdated: '2026-12-14T14:05:46.874Z',
    controlledLoadTypes: [],
  },
  {
    ...redEnergy,
    planId: 'RED1116700SRE3@EME',
    lastUpdated: '2026-12-14T14:05:46.864Z',
    controlledLoadTypes: ['singleRate'],
    controlledLoadDates: { from: '2024-10-31', through: '9999-12-31' },
  },
  {
    ...redEnergy,
    planId: 'RED1116699SRE3@EME',
    lastUpdated: '2026-12-14T14:05:46.819Z',
    controlledLoadTypes: ['timeOfUseRates', 'timeOfUseRates', 'timeOfUseRates'],
    controlledLoadDates: { from: '2024-07-01', through: '9999-12-31' },
  },
  {
    ...sumo,
    planId: 'SUM1125533SRE3@EME',
    lastUpdated: '2026-11-18T06:07:50.206Z',
    controlledLoadTypes: [],
  },
  {
    ...sumo,
    planId: 'SUM1125536SRE4@EME',
    lastUpdated: '2026-11-18T06:07:50.540Z',
    controlledLoadTypes: ['timeOfUseRates', 'timeOfUseRates', 'timeOfUseRates'],
    controlledLoadDates: { from: '2026-01-01', through: '2026-12-31' },
  },
  {
    ...tango,
    planId: 'TAN1128312SRE2@EME',
    lastUpdated: '2026-09-30T14:06:49.659Z',
    controlledLoadTypes: [],
  },
  {
    ...tango,
    planId: 'TAN1128313SRE2@EME',
    lastUpdated: '2026-09-30T14:06:48.548Z',
    controlledLoadTypes: ['singleRate'],
    controlledLoadDates: { from: '2026-01-01', through: '2026-12-31' },
  },
]

// Postcode and distributor are fixed by the catalogue. Resolve identity
// before checking terms so conflicting entries cannot authorise each other.
type Identity = { endpoint: string; planId: string; lastUpdated: string }
function findRevision(revisions: readonly DailyRevision[], v: Identity) {
  const [r, duplicate] = revisions.filter(
    (r) => v.endpoint === r.endpoint && v.planId === r.planId && v.lastUpdated === r.lastUpdated,
  )
  return duplicate ? undefined : r
}

/**
 * Find the unique review for the endpoint, full plan ID and update. The profile describes
 * which terms to verify before admitting a captured offer.
 */
export function dailyProfile(identity: Identity) {
  return findRevision(dailyRevisions, identity)
}

function matchesNamedExcess(rule: DailyRevision['solarSharer'], window: DailyFacts['freeWindow']) {
  const named = window.namedExcess
  const expected = rule?.namedExcess
  if (!expected) return named === undefined
  if (named === undefined) return false
  if (named === null) return true // A missing price need not invalidate a verified quantity.
  return (
    !!window.reviewedSolarSharer &&
    named.band === expected.band &&
    named.audPerKWh === expected.audPerKWh
  )
}

function matchesAllowance(review: DailyRevision, window: DailyFacts['freeWindow']) {
  const rule = review.solarSharer
  if (!matchesNamedExcess(rule, window)) return false
  if (!rule)
    return (
      window.period === 'P1D' &&
      window.reviewedSolarSharer === undefined &&
      window.listedBlockKWh === undefined &&
      (window.excessAUDPerKWh === null || window.excessAUDPerKWh === review.tail)
    )

  // An incomplete listing can retain its physical window only on a hold.
  const incomplete = rule.retainIncompleteTier === true && !window.reviewedSolarSharer
  return (
    review.offerType === 'STANDING' &&
    window.reviewedSolarSharer !== undefined &&
    window.period === rule.period &&
    window.assumption === null &&
    window.listedDailyKWh === null &&
    ((window.listedBlockKWh ?? null) === rule.listedBlockKWh ||
      (incomplete && window.listedBlockKWh === undefined)) &&
    (window.excessAUDPerKWh === review.tail || (incomplete && window.excessAUDPerKWh === null))
  )
}

function matchesHours(review: DailyRevision, window: DailyFacts['freeWindow']) {
  // A reviewed market tier can only support the single-day hypothesis.
  if (review.marketHours === 'listed')
    return window.hoursHold === null && window.reviewedMarketTerms === (window.assumption !== null)
  if (window.reviewedMarketTerms !== undefined) return false
  if (review.offerType === 'STANDING') return window.hoursHold === null
  // Losing a disputed incentive must never unlock the structured hours.
  return (
    window.assumption === null &&
    window.hoursHold !== null &&
    (window.hoursHold.reason === 'unverified-hours' ||
      window.hoursHold.incentiveFrom === review.marketHours)
  )
}

function matchesCircuit(review: DailyRevision, facts: DailyFacts) {
  const controlled = review.controlledLoadTypes.length > 0
  return (
    facts.controlledLoadBlocks === review.controlledLoadTypes.length &&
    facts.controlledLoad === controlled &&
    facts.controlledLoadDates?.from === review.controlledLoadDates?.from &&
    facts.controlledLoadDates?.through === review.controlledLoadDates?.through &&
    facts.meterTypes.length === review.meterTypes.length &&
    facts.meterTypes.every((m, i) => m === review.meterTypes[i])
  )
}

/**
 * Admit only a unique exact revision whose timing, tier and circuit match.
 * A failed match cannot supply a free allowance or resolve disputed hours.
 */
export function createDailyLookup(revisions: readonly DailyRevision[]) {
  return (facts: DailyFacts) => {
    const review = findRevision(revisions, facts)
    if (!review) return undefined
    const window = facts.freeWindow
    const matches =
      facts.offerType === review.offerType &&
      (review.fixedPriceReview
        ? facts.fixedOffer !== undefined &&
          (facts.fixedOffer !== null || !window.reviewedSolarSharer)
        : facts.fixedOffer === undefined) &&
      matchesHours(review, window) &&
      facts.effectiveFrom === review.effectiveFrom &&
      facts.effectiveTo === review.effectiveTo &&
      matchesCircuit(review, facts) &&
      window.clock === review.clock &&
      window.season.from === review.season.from &&
      window.season.through === review.season.through &&
      matchesAllowance(review, window)
    return matches ? review : undefined
  }
}

/**
 * Return the matching daily review after checking the projected terms. An unknown or
 * inconsistent revision cannot supply an allowance.
 */
export const dailyRevision = createDailyLookup(dailyRevisions)
