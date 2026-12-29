// Exact review pins for dated examples. See audit/discovery/regional.md.
// The key for each postcode binds the complete scope and original detail digest.
const covauExportDates = { from: '2026-07-01', through: '2030-06-30' } as const
const sydney = {
  distributor: 'Ausgrid',
  city: 'Sydney',
  zone: 'Australia/Sydney',
  offerType: 'STANDING',
  basis: 'solar-sharer',
  reviewedOn: '2026-12-28',
  seasons: [
    { from: '11-01', through: '03-31' },
    { from: '04-01', through: '05-31' },
    { from: '06-01', through: '08-31' },
    { from: '09-01', through: '10-31' },
  ] as readonly { from: string; through: string }[],
  window: {
    from: '11:00',
    sourceEnd: '13:59',
    end: 'inclusive',
    until: '14:00',
    period: 'P1D',
    volume: 24,
    unit: 'KWH',
    unitPrice: '0.00',
  },
  exportAUDPerKWh: '0.00',
  listedExportUnitPrice: '0.00',
  checks: [
    'smart-meter',
    'network-tariff',
    'solar-sharer-opt-in',
    'battery-access',
    'export-agreement',
  ],
} as const

export const ausgrid = [
  {
    ...sydney,
    endpoint: 'covau',
    planId: 'COV1117995SRE2@EME',
    name: 'CovaU Solar Sharer',
    exportDates: covauExportDates,
    lastUpdated: '2026-09-08T14:05:20.763Z',
    effectiveFrom: '2026-09-09T00:00:00.000Z',
    effectiveTo: null,
    listedClock: 'AEST',
    meterTypes: ['Type 4', 'Type 4a'],
    checks: [...sydney.checks, 'clock-discrepancy'],
    sha256: '694331d207605b53570e2d899d449ca55064ded4c58512410a8432c8faacd5a8',
    keys: {
      '2000': 'a051426c2b63bc929e9800f7cc3bd1c950314a07cffcde78a1ec69f8cc5f8b81',
      '2250': '3f3f8f9fc98225f9e5e30308e69989b699c1ece410c997ef189010964720dea8',
    },
  },
  {
    ...sydney,
    endpoint: 'globird',
    planId: 'GLO1136645SRE2@EME',
    name: 'GloBird Solar Sharer',
    exportDates: null,
    lastUpdated: '2026-07-03T07:56:28.871Z',
    effectiveFrom: '2026-07-03T00:00:00.000Z',
    effectiveTo: '2027-06-30T00:00:00.000Z',
    listedClock: 'LOCAL',
    meterTypes: ['Type 4'],
    sha256: 'd962e3cbbd01f5f2cbf45f4e97145b287b2a1a50f85f6fed1724f476c596c815',
    keys: {
      '2000': '716fe17cb8c1134a98877c11a1abda239e700248fcdf6d90c1dd481d5d6b1064',
      '2250': 'e9d6aaf9d49fc0914bdbe225f5f08b857f353ee212814fac095fc2a8f7838813',
    },
  },
] as const

const year = [{ from: '01-01', through: '12-31' }] as const
export const energex = {
  distributor: 'Energex',
  zone: 'Australia/Brisbane',
  city: 'Brisbane',
  offerType: 'STANDING',
  basis: 'solar-sharer',
  reviewedOn: '2026-12-28',
  seasons: year,
  window: sydney.window,
  checks: sydney.checks,
  exportAUDPerKWh: '0.00',
  listedExportUnitPrice: '0.00',
  endpoint: 'covau',
  planId: 'COV1117998SRE2@EME',
  name: 'CovaU Solar Sharer',
  exportDates: covauExportDates,
  lastUpdated: '2026-09-08T14:05:20.775Z',
  effectiveFrom: '2026-09-09T00:00:00.000Z',
  effectiveTo: null,
  listedClock: 'AEST',
  meterTypes: ['Type 4', 'Type 4a'],
  sha256: '8b854c55158ef82012b4be0ce4ed99863b602f1d97fae5af924777e13d1f16f8',
  keys: { '4000': 'c991a66b4fd9153ff8822d73752f4f72bf3a5a7f12104a133ffa3002f122cdf0' },
} as const

const victoria = {
  distributor: 'AusNet Services (electricity)',
  zone: 'Australia/Melbourne',
  city: 'Melbourne',
  reviewedOn: '2026-12-28',
  effectiveFrom: '2026-09-30T14:00:00Z',
  effectiveTo: null,
  meterTypes: null,
  exportAUDPerKWh: null,
  exportDates: null,
  checks: ['smart-meter', 'network-tariff', 'battery-access', 'missing-unit', 'export-agreement'],
} as const

export const ausnet = [
  {
    ...victoria,
    endpoint: 'engie',
    planId: 'ENG799830SR@VEC',
    name: 'ENGIE Midday Power Saver',
    listedExportUnitPrice: '0.01',
    offerType: 'STANDING',
    basis: 'midday-power-saver',
    listedClock: 'AEST',
    lastUpdated: '2026-09-20T21:17:01Z',
    window: {
      sourceEnd: '14:00',
      end: 'exclusive',
      until: '14:00',
      unit: null,
      volume: 24,
      period: 'P1D',
      unitPrice: '0.00',
    },
    seasons: [
      { from: '01-01', through: '04-30', start: '10:00' },
      { from: '05-01', through: '09-30', start: '11:00' },
      { from: '10-01', through: '12-31', start: '10:00' },
    ],
    checks: [
      ...victoria.checks,
      'remotely-read-meter',
      'standing-offer-consent',
      'clock-discrepancy',
      'extra-hour-unverified',
    ],
    sha256: '673c77a701db8cecd4209eb68d08171eb905a5f3c20c566c4fdad3734658082f',
    keys: { '3075': 'b704c24abc177e7243a50189e6f656583a9596678a078e117919eaf2eb00675b' },
  },
  {
    ...victoria,
    endpoint: 'globird',
    planId: 'GLO803630MR@VEC',
    name: 'GloBird FREELUNCH',
    listedExportUnitPrice: '0.000001',
    incentive: {
      dailyKWh: 24,
      from: '11:00',
      until: '14:00',
      clock: 'LOCAL',
      controlledLoad: false,
    },
    offerType: 'MARKET',
    basis: 'disputed',
    listedClock: 'LOCAL',
    lastUpdated: '2026-09-27T22:38:08Z',
    window: {
      from: '11:00',
      sourceEnd: '14:00',
      end: 'exclusive',
      until: '14:00',
      unit: null,
      volume: 24,
      period: 'P1D',
      unitPrice: '0.000001',
    },
    seasons: year,
    checks: [
      ...victoria.checks,
      'confirm-eligibility',
      'conflicting-free-claim',
      'confirm-hours',
      'conditional-direct-debit',
      'variable-export-missing-unit',
    ],
    sha256: '7018091f12b0862225a47c10bc12eb616c6a5233700e0ab8766c770174cf9673',
    keys: { '3075': 'f26239af0dfceab4ce43a42c7e9dcf187cc6b92605469fc1461a879b3aeaac31' },
  },
] as const

export const regionalReviews = [...ausgrid, energex, ...ausnet] as const

// Candidate sets include networks without a reviewed file. Check the entire
// list against discovery before accepting any change to the local release.
export const regionalLocations = [
  { postcode: '5000', networks: ['SA Power Networks'] },
  { postcode: '2000', networks: ['Ausgrid'] },
  { postcode: '2250', networks: ['Ausgrid', 'Endeavour'] },
  { postcode: '3075', networks: ['AusNet Services (electricity)'] },
  { postcode: '4000', networks: ['Energex'] },
  { postcode: '7000', networks: ['TasNetworks'] },
  { postcode: '4870', networks: ['Ergon'] },
] as const

// Dates exercise freshness only.
export const regionalSample = {
  generatedAt: '2026-12-28T23:00:00Z',
  observedAt: '2026-12-28T22:00:00Z',
  reviewAfter: '2027-01-05T00:00:00Z',
  locations: regionalLocations,
  reviews: regionalReviews,
}
