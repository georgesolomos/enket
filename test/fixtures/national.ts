import { canonical, hash } from '../../src/ingest/store.ts'
import type { Projection } from '../../src/national/regions.ts'
import type { Revision, Recurring, Strategy, Dated } from '../../src/national/terms.ts'
import { assumptions, request, type HomeRequest } from '../../src/national/request.ts'

export const observedAt = '2026-12-28T00:00:00Z'
export const dates = { generatedAt: observedAt, reviewAfter: '2027-01-04T00:00:00Z' }
export const coast = { postcode: '2113', distributor: 'Example Network' }
export type Area = typeof coast
export function identity(area: Area, planId: string, endpoint = 'example', manual = false) {
  const scope = {
    ...area,
    endpoint,
    planId,
    ...(!manual && { lastUpdated: '2026-12-01T00:00:00Z' }),
  }
  const sha256 = hash(planId)
  return {
    ...scope,
    lastUpdated: scope.lastUpdated ?? null,
    sha256,
    key: hash(canonical([scope, sha256])),
    name: planId,
    effectiveFrom: '2026-12-01T00:00:00Z',
    effectiveTo: null,
    offerType: manual ? ('manual' as const) : ('MARKET' as const),
    observedAt,
    reviewedAt: observedAt,
    expiresAt: null,
    failed: false,
    checks: ['meter', 'network-tariff', 'battery-access', 'export-agreement'],
    vpp: 'not-indicated' as const,
    retailerControl: 'not-indicated' as const,
    requires: [],
    controlledLoad: false,
    enrolment: 'conditional' as const,
  }
}
export function recurring(area = coast, id = 'BUY'): Recurring {
  return {
    ...identity(area, id),
    kind: 'recurring',
    clock: 'LOCAL',
    supplyAUD: '1',
    purchaseGST: 'add-10-percent',
    imports: {
      unit: 'KWH',
      midday: '0',
      peak: '0.40',
      night: '0.20',
      shoulder: '0.20',
      window: { from: '11:00', until: '15:00', dailyKWh: 24, excessAUDPerKWh: null },
    },
    importHold: null,
    directAUDPerKWh: '0.04',
    creditDates: { from: '2026-01-01', through: '2028-01-01' },
    sale: null,
    reward: null,
    payment: null,
  }
}
export function timer(area = coast): Dated {
  return {
    ...identity(area, 'TIMER'),
    kind: 'dated',
    basis: 'listed',
    from: '11:00',
    until: '14:00',
    retailerDailyKWh: 24,
    unit: 'KWH',
    listedPrice: '0',
    clock: 'LOCAL',
  }
}
export function strategy(area = coast, id = 'SHIFT'): Strategy {
  return {
    ...identity(area, id),
    kind: 'strategy',
    timing: 'no-time-discount',
    clock: 'LOCAL',
    rates: null,
    checks: ['missing-import-unit', 'confirm-meter'],
    expiresAt: '2027-02-01T00:00:00Z',
  }
}
export function network(projection: Projection) {
  return { projection, termsSha256: hash(canonical(projection)) }
}
export function mixed(rows: Revision[] = [recurring(), timer(), strategy()]): Projection {
  return {
    distributor: coast.distributor,
    sites: [{ postcode: coast.postcode, zone: 'Australia/Sydney', solarYield: null }],
    rows,
    notices: [],
  }
}

export const at = '2026-12-29T04:00:00Z'
export function settings(
  home: Partial<HomeRequest['home']> = {},
  changes: Omit<HomeRequest, 'home' | 'at'> = {},
) {
  return assumptions(
    request.parse({
      at,
      home: { postcode: '2113', solar: true, battery: true, ...home },
      ...changes,
    }),
    mixed().sites[0],
  )
}

// Synthetic identity with the three listed AEST seasons from the AusNet review.
export function seasonalTimer(): Dated {
  return {
    ...timer({ postcode: '3075', distributor: 'AusNet Services (electricity)' }),
    offerType: 'STANDING',
    basis: 'midday-power-saver',
    effectiveFrom: '2026-09-30T14:00:00Z',
    clock: 'AEST',
    unit: 'missing',
    retailerDailyKWh: null,
    from: [
      { from: '01-01', through: '04-30', start: '10:00' },
      { from: '05-01', through: '09-30', start: '11:00' },
      { from: '10-01', through: '12-31', start: '10:00' },
    ],
  }
}

export function missingFeedIn(area = coast, id = 'NOLIST1@EME'): Recurring {
  return {
    ...recurring(area, id),
    checks: ['export credit unresolved'],
    imports: null,
    directAUDPerKWh: null,
    creditDates: null,
    schedule: {
      clock: 'LOCAL',
      buy: { default: '0.20', periods: [] },
      sell: { default: null, periods: [] },
    },
    automatic: {
      missingFeedInTariff: true,
      holds: [],
      changes: null,
      metering: null,
      membership: null,
      guaranteed: null,
      circuits: [],
    },
  }
}
