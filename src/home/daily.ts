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
  tail: string
  checks: readonly string[]
}
type DailyFacts = DailyTerms &
  Pick<DailyVersion, 'controlledLoadBlocks' | 'controlledLoad' | 'meterTypes' | 'freeWindow'>

// Exact historical offers. Matching hours do not establish a
// regulated entitlement, a shared allowance or a right to charge.
const january = { from: '01-01', through: '12-31' }
const july = { from: '07-01', through: '06-30' }
const juneEnd = '2027-06-30T00:00:00.000Z'
const meters = ['Type 4', 'Type 4a']
const dailyRevisions: readonly DailyRevision[] = [
  {
    offerType: 'STANDING',
    endpoint: '1st-energy',
    planId: '1ST1123336SRE1@EME',
    lastUpdated: '2026-06-30T14:06:55.093Z',
    effectiveFrom: '2026-07-01T00:00:00.000Z',
    effectiveTo: null,
    controlledLoadTypes: [],
    meterTypes: meters,
    clock: 'LOCAL',
    season: january,
    tail: '0.17875',
    checks: ['meter'],
  },
  {
    offerType: 'STANDING',
    endpoint: '1st-energy',
    planId: '1ST1166240SRE1@EME',
    lastUpdated: '2026-09-08T05:03:22.533Z',
    effectiveFrom: '2026-09-08T00:00:00.000Z',
    effectiveTo: null,
    controlledLoadTypes: ['singleRate'],
    meterTypes: meters,
    clock: 'LOCAL',
    season: january,
    tail: '0.17875',
    // Only the separate circuit lists an end before the June examples.
    checks: ['meter', 'controlled-load-dates'],
  },
  {
    offerType: 'STANDING',
    endpoint: 'alinta',
    planId: 'ALI1138360SRE2@EME',
    lastUpdated: '2026-07-09T05:07:16.348Z',
    effectiveFrom: '2026-07-09T00:00:00.000Z',
    effectiveTo: null,
    controlledLoadTypes: [],
    meterTypes: [...meters, 'Type 5'],
    clock: 'LOCAL',
    season: january,
    tail: '0.17876',
    checks: ['smart-meter', 'network-tariff', 'contract', 'qualifications'],
  },
  {
    offerType: 'STANDING',
    endpoint: 'alinta',
    planId: 'ALI1138361SRE2@EME',
    lastUpdated: '2026-07-09T05:07:16.178Z',
    effectiveFrom: '2026-07-09T00:00:00.000Z',
    effectiveTo: null,
    controlledLoadTypes: ['timeOfUseRates', 'timeOfUseRates', 'timeOfUseRates'],
    meterTypes: [...meters, 'Type 5'],
    clock: 'LOCAL',
    season: january,
    tail: '0.17876',
    checks: ['smart-meter', 'network-tariff', 'contract', 'qualifications'],
  },
  {
    offerType: 'STANDING',
    endpoint: 'covau',
    planId: 'COV1117999SRE1@EME',
    lastUpdated: '2026-06-30T14:06:51.067Z',
    effectiveFrom: '2026-07-01T00:00:00.000Z',
    effectiveTo: null,
    controlledLoadTypes: [],
    meterTypes: meters,
    clock: 'AEST',
    season: january,
    tail: '0.1787',
    checks: ['smart-meter', 'fixed-aest', 'qualifications'],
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
    offerType: 'STANDING',
    endpoint: 'globird',
    planId: 'GLO1128316SRE2@EME',
    lastUpdated: '2026-07-03T07:56:30.474Z',
    effectiveFrom: '2026-07-03T00:00:00.000Z',
    effectiveTo: juneEnd,
    controlledLoadTypes: [],
    meterTypes: ['Type 4'],
    clock: 'LOCAL',
    season: july,
    tail: '0.178756',
    checks: ['type-4-meter', 'offer-end'],
  },
  {
    offerType: 'STANDING',
    endpoint: 'globird',
    planId: 'GLO1128317SRE2@EME',
    lastUpdated: '2026-07-03T07:56:30.462Z',
    effectiveFrom: '2026-07-03T00:00:00.000Z',
    effectiveTo: juneEnd,
    controlledLoadTypes: ['singleRate'],
    meterTypes: ['Type 4'],
    clock: 'LOCAL',
    season: july,
    tail: '0.178756',
    checks: ['type-4-meter', 'offer-end'],
  },
  {
    offerType: 'MARKET',
    endpoint: 'globird',
    planId: 'GLO1176090MRE3@EME',
    lastUpdated: '2026-12-14T23:32:48.584Z',
    effectiveFrom: '2026-12-15T00:00:00.000Z',
    effectiveTo: juneEnd,
    controlledLoadTypes: ['singleRate'],
    meterTypes: ['Type 4'],
    clock: 'LOCAL',
    season: july,
    tail: '0.178756',
    checks: ['type-4-meter', 'offer-end', 'free-window-hours', 'daily-reset', 'general-use'],
  },
  {
    offerType: 'STANDING',
    endpoint: 'lumo',
    planId: 'LUM1116702SRE3@EME',
    lastUpdated: '2026-12-14T14:05:26.023Z',
    effectiveFrom: '2026-12-15T00:00:00.000Z',
    effectiveTo: null,
    controlledLoadTypes: [],
    meterTypes: meters,
    clock: 'LOCAL',
    season: july,
    tail: '0.17875',
    checks: ['meter', 'meter-clock', 'network-tariff', 'primary-load', 'reasonable-use'],
  },
  {
    offerType: 'STANDING',
    endpoint: 'lumo',
    planId: 'LUM1116703SRE3@EME',
    lastUpdated: '2026-12-14T14:05:25.554Z',
    effectiveFrom: '2026-12-15T00:00:00.000Z',
    effectiveTo: null,
    controlledLoadTypes: ['singleRate'],
    meterTypes: meters,
    clock: 'LOCAL',
    season: july,
    tail: '0.17875',
    checks: ['meter', 'meter-clock', 'network-tariff', 'primary-load', 'reasonable-use'],
  },
  {
    offerType: 'STANDING',
    endpoint: 'lumo',
    planId: 'LUM1116704SRE3@EME',
    lastUpdated: '2026-12-14T14:05:26.573Z',
    effectiveFrom: '2026-12-15T00:00:00.000Z',
    effectiveTo: null,
    controlledLoadTypes: [],
    meterTypes: meters,
    clock: 'LOCAL',
    season: july,
    tail: '0.17875',
    checks: ['meter', 'meter-clock', 'network-tariff', 'primary-load', 'reasonable-use'],
  },
  {
    offerType: 'STANDING',
    endpoint: 'lumo',
    planId: 'LUM1116705SRE3@EME',
    lastUpdated: '2026-12-14T14:05:25.806Z',
    effectiveFrom: '2026-12-15T00:00:00.000Z',
    effectiveTo: null,
    controlledLoadTypes: ['timeOfUseRates', 'timeOfUseRates', 'timeOfUseRates'],
    meterTypes: meters,
    clock: 'LOCAL',
    season: july,
    tail: '0.17875',
    checks: ['meter', 'meter-clock', 'network-tariff', 'primary-load', 'reasonable-use'],
  },
  {
    offerType: 'STANDING',
    endpoint: 'powershop',
    planId: 'PSH1221614SRE1@EME',
    lastUpdated: '2026-12-09T14:05:24.322Z',
    effectiveFrom: '2026-12-10T00:00:00.000Z',
    effectiveTo: null,
    controlledLoadTypes: [],
    meterTypes: [...meters, 'Type 5'],
    clock: 'LOCAL',
    season: july,
    tail: '0.178756',
    checks: ['smart-meter', 'network-tariff', 'qualifications'],
  },
  {
    offerType: 'STANDING',
    endpoint: 'powershop',
    planId: 'PSH1221650SRE1@EME',
    lastUpdated: '2026-12-09T14:05:25.109Z',
    effectiveFrom: '2026-12-10T00:00:00.000Z',
    effectiveTo: null,
    controlledLoadTypes: ['singleRate'],
    meterTypes: [...meters, 'Type 5'],
    clock: 'LOCAL',
    season: july,
    tail: '0.178756',
    checks: ['smart-meter', 'network-tariff', 'qualifications'],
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

export function dailyCircuitTypes(identity: Identity) {
  return findRevision(dailyRevisions, identity)?.controlledLoadTypes
}

export function createDailyLookup(revisions: readonly DailyRevision[]) {
  return (v: DailyFacts) => {
    const r = findRevision(revisions, v)
    if (!r) return undefined
    const controlled = r.controlledLoadTypes.length > 0
    const w = v.freeWindow
    // The only reviewed market revision has disputed hours. Losing the
    // incentive on refresh cannot release a split under the tariff alone.
    const matches =
      v.offerType === r.offerType &&
      (r.offerType === 'MARKET'
        ? w.hoursHold !== null && w.assumption === null
        : w.hoursHold === null) &&
      v.effectiveFrom === r.effectiveFrom &&
      v.effectiveTo === r.effectiveTo &&
      v.controlledLoadBlocks === r.controlledLoadTypes.length &&
      v.controlledLoad === controlled &&
      v.meterTypes.length === r.meterTypes.length &&
      v.meterTypes.every((m, i) => m === r.meterTypes[i]) &&
      w.clock === r.clock &&
      w.season.from === r.season.from &&
      w.season.through === r.season.through &&
      (w.excessAUDPerKWh === null || w.excessAUDPerKWh === r.tail)
    return matches ? r : undefined
  }
}

export const dailyRevision = createDailyLookup(dailyRevisions)
