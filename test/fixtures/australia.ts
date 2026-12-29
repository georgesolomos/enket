import { assembleAdelaide, buildRegionalRelease } from '../../src/ingest/regional-release.ts'
import { canonical, hash } from '../../src/ingest/store.ts'
import type { RegionalReview } from '../../src/home/regional-review.ts'
import type { StrategyReview } from '../../src/home/strategy-region.ts'
import type { Version } from '../../src/home/terms.ts'

// Synthetic contracts. The regional-5 wire format forces endpoint and family
// constants for certain shapes. Never import an actual product or selection.
const observedAt = '2026-12-28T00:00:00Z'
const lastUpdated = '2026-12-01T00:00:00Z'
const effectiveFrom = '2026-12-01T00:00:00Z'
const dates = { effectiveFrom, effectiveTo: null }
const review = { reviewedAt: observedAt, expiresAt: '2027-02-01T00:00:00Z' }
const access = ['smart-meter', 'network-tariff', 'battery-access', 'export-agreement'] as const
const keyFor = (scope: object, sha: string) => hash(canonical([scope, sha]))

export const town = { distributor: 'Horizon Power', confirmArea: 'Town supply only' }
const split = ['Ausgrid', 'Endeavour']
const essential = 'Essential Energy Far West'
const vic = 'AusNet Services (electricity)'
const sa = 'SA Power Networks'
const west = 'Western Power'
const north = 'Power and Water'

const single = [
  ['2601', 'Evoenergy'],
  ['2113', 'Endeavour'],
  ['2648', essential],
  ['4810', 'Ergon'],
  ['7004', 'TasNetworks'],
  ['3002', 'Citipower'],
  ['3040', 'Jemena'],
  ['3350', 'Powercor'],
  ['3150', 'United Energy'],
] as const
const locations = [
  ...single
    .filter(([code]) => !['2113', '2648'].includes(code))
    .map(([postcode, name]) => ({ postcode, networks: [name] })),
  { postcode: '2113', networks: split },
  { postcode: '2648', networks: [essential, 'Essential Energy Standard', 'Essential Energy'] },
  { postcode: '4005', networks: ['Energex'] },
  { postcode: '3062', networks: [vic, 'Jemena'] },
  { postcode: '5000', networks: [sa] },
  { postcode: '5006', networks: [sa] },
  { postcode: '6000', networks: [west] },
  { postcode: '0800', networks: [north] },
  { postcode: '6725', networks: [town.distributor], confirmArea: town.confirmArea },
]

function flat(postcode: string, distributor: string, revision: number): StrategyReview {
  const endpoint = 'example'
  const planId = 'CASE' + postcode + 'SRE' + revision + (postcode.startsWith('3') ? '@VEC' : '@EME')
  const scope = { endpoint, planId, postcode, distributor, lastUpdated }
  const sha256 = hash(planId)
  return {
    ...scope,
    ...dates,
    ...review,
    sha256,
    key: keyFor(scope, sha256),
    source: 'single-rate',
    name: 'Ordinary supply',
    offerType: 'STANDING',
    listedClock: 'LOCAL',
    meterTypes: [],
    listedPrice: '0.21',
    unit: 'missing',
    exportUnit: 'missing',
    listedExportPrice: '0.07',
  }
}

function manual(postcode: string, distributor: string, timed: boolean): StrategyReview {
  const nt = distributor === north
  const endpoint = nt ? 'jacana' : distributor === west ? 'synergy' : 'horizon-power'
  const planId = timed ? 'example-timed' : 'example-flat'
  const scope = { postcode, distributor, endpoint, planId } as const
  const sha256 = hash(canonical(scope))
  const ordinary = {
    dailyAUD: '1.20',
    middayAUDPerKWh: '0.27',
    eveningAUDPerKWh: '0.27',
    nightAUDPerKWh: '0.27',
  }
  const cheaper = nt
    ? { dailyAUD: '1', middayAUDPerKWh: '0.16', eveningAUDPerKWh: '0.32', nightAUDPerKWh: '0.32' }
    : {
        dailyAUD: '1.10',
        middayAUDPerKWh: '0.08',
        eveningAUDPerKWh: '0.48',
        nightAUDPerKWh: '0.20',
      }
  return {
    ...scope,
    ...review,
    effectiveFrom,
    effectiveTo: nt ? '2027-06-30T14:30:00Z' : null,
    source: 'manual',
    name: timed ? 'Day saver' : 'One price',
    sha256,
    key: keyFor(scope, sha256),
    zone: nt ? 'Australia/Darwin' : 'Australia/Perth',
    schedule: timed ? (nt ? 'domestic-tou' : 'midday-saver') : 'flat',
    rates: timed ? cheaper : ordinary,
  }
}

function timer(postcode: string, distributor: string): RegionalReview {
  const endpoint = 'example'
  const planId = 'CASE' + postcode + (distributor === vic ? 'MR@VEC' : 'SRE2@EME')
  const scope = { endpoint, planId, lastUpdated, distributor, postcode }
  const sha256 = hash(planId)
  const common = {
    endpoint,
    planId,
    lastUpdated,
    ...dates,
    name: 'Midday test',
    sha256,
    keys: { [postcode]: keyFor(scope, sha256) },
    reviewedOn: '2026-12-28',
    listedExportUnitPrice: '0.05',
    seasons: [{ from: '01-01', through: '12-31' }],
    exportDates: null,
  }
  const band = { from: '11:00', until: '14:00', volume: 24, period: 'P1D' } as const
  if (distributor === vic)
    return {
      ...common,
      distributor: vic,
      city: 'Melbourne',
      zone: 'Australia/Melbourne',
      basis: 'disputed',
      offerType: 'MARKET',
      meterTypes: null,
      exportAUDPerKWh: null,
      listedClock: 'LOCAL',
      window: { ...band, sourceEnd: '14:00', end: 'exclusive', unit: null, unitPrice: '0.12' },
      checks: [
        ...access,
        'missing-unit',
        'confirm-eligibility',
        'conflicting-free-claim',
        'confirm-hours',
        'conditional-direct-debit',
        'variable-export-missing-unit',
      ],
      incentive: {
        from: '11:00',
        until: '14:00',
        dailyKWh: 24,
        clock: 'LOCAL',
        controlledLoad: false,
      },
    }
  const fixed = distributor === 'Ausgrid'
  return {
    ...common,
    basis: 'solar-sharer',
    offerType: 'STANDING',
    meterTypes: ['Type 4'],
    distributor: fixed ? 'Ausgrid' : 'Energex',
    city: fixed ? 'Sydney' : 'Brisbane',
    zone: fixed ? 'Australia/Sydney' : 'Australia/Brisbane',
    listedClock: fixed ? 'AEST' : 'LOCAL',
    exportAUDPerKWh: '0.05',
    checks: fixed
      ? [...access, 'solar-sharer-opt-in', 'clock-discrepancy']
      : [...access, 'solar-sharer-opt-in'],
    window: { ...band, sourceEnd: '13:59', end: 'inclusive', unit: 'KWH', unitPrice: '0.00' },
  }
}

// Only 5000 can carry recurring fixtures through the current loader.
function recurring() {
  function identity(endpoint: string, planId: string) {
    const scope = { endpoint, planId, lastUpdated, postcode: '5000', distributor: sa }
    return {
      endpoint,
      planId,
      lastUpdated,
      ...dates,
      key: keyFor(scope, hash(planId)),
      supplyAUD: '1',
      government: [] as [],
      controlledLoad: false as const,
      fairUseExampleKWh: null,
    }
  }
  const purchases = {
    unit: 'KWH',
    midday: '0',
    peak: '0.40',
    shoulder: '0.20',
    midnightTo6: '0.20',
  } as const
  const requires = ['solar', 'battery', 'smart-meter'] as const
  const vpp = { participation: 'not-indicated' } as const
  const retailer = {
    basis: 'listed',
    audPerKWh: '0.04',
    applies: { from: '2026-01-01', through: '2028-01-01' },
  } as const
  const evening = {
    firstKWh: 2,
    firstAUDPerKWh: '0.30',
    tailAUDPerKWh: '0.10',
    dailyOrder: 'volume-first',
  } as const
  const rows: Version[] = [
    ...['BASE', 'EXPORT'].map(
      (id): Version => ({
        ...identity('ovo-energy', id + '1@EME'),
        family: 'free4',
        purchases,
        fairUseExampleKWh: 24,
        vpp,
        supplyAUD: id === 'BASE' ? '1' : '1.10',
        retailer: { ...retailer, audPerKWh: id === 'BASE' ? '0.04' : '0.10' },
      }),
    ),
    {
      ...identity('ovo-energy', 'FREE1@EME'),
      family: 'free4',
      purchases,
      fairUseExampleKWh: 24,
      retailer,
      vpp: { participation: 'assumed-required' },
    },
    {
      ...identity('ovo-energy', 'CIRCUIT1@EME'),
      family: 'free4',
      purchases,
      controlledLoad: true,
      retailer,
      vpp,
    },
    {
      ...identity('globird', 'DISCOUNT1@EME'),
      family: 'four4free',
      purchases,
      freeWindow: { from: '11:00', until: '15:00', listedDailyKWh: 16, excessAUDPerKWh: '0.20' },
      payment: {
        basis: 'gross-supply-and-usage',
        onTimePercent: 5,
        additionalOnTimeDebitPercent: 5,
      },
      signupNote: null,
      retailer: {
        basis: 'timed',
        listedPeriod: 'P1Y',
        outsideAUDPerKWh: '0',
        listedOutside: { from: '23:00', until: '24:00', audPerKWh: '0' },
        evening: { ...evening, from: '16:00', until: '23:00' },
      },
    },
    {
      ...identity('globird', 'REWARD1@EME'),
      family: 'zerohero',
      purchases,
      requires: [...requires],
      noonWindow: {
        from: '12:00',
        until: '15:00',
        listedDailyKWh: 24,
        excessAUDPerKWh: '0.20',
        conflictingPeriodDays: 28,
      },
      vpp: {
        participation: 'optional',
        signUpCheckbox: 'required',
        connection: 'separate-inverter-details',
        selfScheduling: true,
        eventCredit: 'excluded',
      },
      lowImport: { from: '18:00', until: '21:00', audPerDay: '0.80', maxKWhPerHour: '0.03' },
      retailer: {
        basis: 'timed',
        outsideAUDPerKWh: '0',
        base: { from: '16:00', until: '23:00', audPerKWh: '0.05' },
        inclusive: { from: '18:00', until: '21:00', audPerKWh: '0.15', firstKWh: 2 },
      },
    },
    ...['DISPUTED', 'CLOSED'].map(
      (id): Version => ({
        ...identity('flow-power', id + '1@EME'),
        family: 'happy-hour',
        vpp,
        requires: id === 'CLOSED' ? [...requires, 'ev', 'existing-customer'] : [...requires],
        purchases: null,
        importBasis: 'adjusted',
        usage: 'TIME_OF_USE',
        freeWindow: 'none',
        retailer: {
          basis: 'timed',
          outsideAUDPerKWh: '0',
          evening: { ...evening, from: '17:30', until: '21:30' },
        },
      }),
    ),
    {
      ...identity('engie', 'MANAGED1@EME'),
      endpoint: 'engie',
      family: 'managed-subscription',
      offerType: 'MARKET',
      timedControlledLoadBlocks: 0,
      meterTypes: ['Type 4', 'Type 4a'],
      requires: [...requires],
      listedClock: 'AEST',
      listedZeroBands: 3,
      purchases: null,
      retailer: { basis: 'listed', audPerKWh: '0.00', applies: null },
      subscription: {
        feePeriod: 'weekly',
        gridAllowance: 'monthly',
        includesVppCharging: true,
        carryForward: 'until-anniversary',
        fairUseBufferPercent: 10,
      },
      vpp: {
        participation: 'required',
        retailerControl: 'required',
        retailerActions: ['grid-charge', 'pause', 'export'],
        backupReserve: 'confirm-for-system',
        selfScheduling: false,
      },
    },
  ]
  const bundle = assembleAdelaide(
    observedAt,
    rows.map((version) => ({ version, sourceSha256: hash(version.planId) })),
  )
  return { ...bundle, termsSha256: hash(canonical([bundle.pilot.catalogueId, []])) }
}

export async function australianEdition(previous?: string) {
  const entries = [
    ...single.map(([code, network]) => flat(code, network, previous && code === '2601' ? 2 : 1)),
    manual('6000', west, false),
    ...(previous ? [] : [manual('6000', west, true)]),
    manual('0800', north, false),
    manual('0800', north, true),
    manual('6725', town.distributor, false),
  ]
  const { files, manifest } = await buildRegionalRelease({
    ...recurring(),
    observedAt,
    generatedAt: observedAt,
    reviewAfter: '2027-01-04T00:00:00Z',
    locations,
    reviews: [timer('2113', 'Ausgrid'), timer('4005', 'Energex'), timer('3062', vic)],
    strategies: [...Map.groupBy(entries, (r) => r.distributor)].map(([distributor, rows]) => ({
      distributor,
      rows,
      strategySha256: hash(canonical(rows)),
    })),
  })
  const raw = canonical({
    manifest,
    schema: 'static-1',
    coverage: 'partial',
    attribution: ['Synthetic tests'],
  })
  const responses = new Map([
    [
      '/v1/latest.json',
      canonical({
        schema: 'static-1',
        sequence: previous ? 2 : 1,
        previous: previous ?? null,
        snapshot: hash(raw),
      }),
    ],
  ])
  for (const body of [raw, ...Object.values(files)])
    responses.set('/v1/objects/' + hash(body), body)
  return responses
}
