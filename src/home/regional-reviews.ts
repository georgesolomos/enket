// Exact review pins for dated examples. See audit/discovery/regional.md.
// The key for each postcode binds the complete scope and original detail digest.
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
  ],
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
