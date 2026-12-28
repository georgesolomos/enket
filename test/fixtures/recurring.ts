import type { Offer } from '../../src/home/catalogue.ts'

type Fixed = Extract<Offer, { family: 'free4' | 'anytime' }>

// Synthetic projected terms. No archive, correction or implied export rate.
export function freeWindow(overrides: Partial<Fixed> = {}): Fixed {
  return {
    family: 'free4',
    vpp: { participation: 'not-indicated' },
    key: 'a'.repeat(64),
    planId: 'TEST1@EME',
    endpoint: 'example',
    lastUpdated: '2026-12-01T00:00:00Z',
    effectiveFrom: '2026-12-01T00:00:00Z',
    effectiveTo: null,
    controlledLoad: false,
    fairUseExampleKWh: 24,
    supplyAUD: '1',
    purchases: { peak: '0.40', midnightTo6: '0.40', shoulder: '0.40', midday: '0', unit: 'KWH' },
    retailer: { basis: 'unresolved', reason: 'missing-retailer' },
    government: [],
    ...overrides,
  }
}
