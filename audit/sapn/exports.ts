// Test-only assumptions, never a retailer decision or a dispatch policy.
import type { SourceKey } from '../../src/components/decisions.ts'
import { canonical, hash } from '../../src/ingest/store.ts'
import { request } from './components.ts'
import { at } from './pilot.ts'

type Clock = 'AEST' | 'LOCAL'
const conditions = {
  ...request.conditions,
  circuit: 'general-supply',
  retailerSolarAgreement: true,
  peakEligible: true,
}

export function exportRequest(clock: Clock) {
  const start = clock === 'LOCAL' ? '2026-12-25T13:30:00Z' : '2026-12-25T14:00:00Z'
  const readings = Array.from({ length: 48 }, (_, i) => ({
    start: new Date(Date.parse(start) + i * 1800000).toISOString(),
    exportWh: 0,
    solarToGrid: 0,
    batteryToGrid: 0,
    unknownWh: 0,
  }))
  // Same nonzero instants under either clock. Only day padding changes.
  for (const time of ['17:30', '18:00', '18:30']) {
    const instant = Date.parse('2026-12-26T' + time + ':00+10:30')
    const r = readings[(instant - Date.parse(start)) / 1800000]!
    r.exportWh = r.solarToGrid = 1000
  }
  return {
    profile: structuredClone(request.profile),
    conditions: { ...conditions },
    start,
    end: new Date(Date.parse(start) + 86400000).toISOString(),
    trace: { intervalMinutes: 30, readings },
  }
}

export function exportExercise(pin: SourceKey, clock: Clock) {
  const note = Buffer.from(
    [
      'Historical test only. No claim of actual eligibility, pricing or permission.',
      'Clock: assume ' +
        clock +
        ' for all bands, inclusive sale dates and final minutes, midnight resets.',
      'Scope: TEST-ONLY tariff, SA Power Networks, Type 4 smart meter qualification met, Adelaide 5000.',
      'Service: existing customer, general supply, electronic direct debit, no controlled load or optional services. Assume retailer solar agreement and peak eligibility only.',
      'Rates: first 30 kWh each evening at entry 0, excess at 1, all other hours at 2. No stacking or government credit.',
      'Origin: direct solar only. No authority for any battery discharge.',
      'Tax: assume GST-exclusive credit without any uplift.',
    ].join('\n'),
  )
  const path = (i: number) =>
    '/electricityContract/solarFeedInTariff/' + i + '/timeVaryingTariffs/0'
  const decision = {
    ...pin,
    id: 'export-' + clock,
    purpose: 'test',
    component: 'exports',
    adapter: 1,
    detailVersion: 3,
    qualification: '/electricityContract/eligibility/0',
    path: path(0),
    tailPath: path(1),
    outsidePath: path(2),
    effect: 'daily-premium-then-tail',
    stacking: 'no-other-benefits',
    origin: 'direct-solar-only',
    clock,
    reset: 'contract-midnight',
    windowEnd: 'inclusive',
    dates: 'inclusive-sale-date',
    tax: 'exclusive-no-uplift',
    scope: {
      distributor: 'SA Power Networks',
      postcode: '5000',
      timeZone: 'Australia/Adelaide',
      meterType: 'Type 4',
      smartMeter: true,
      networkTariff: 'TEST-ONLY',
      ...conditions,
    },
    signupFrom: '2026-10-01T00:00:00Z',
    signupTo: '2027-07-01T00:00:00Z',
    effectiveFrom: '2026-10-01T00:00:00Z',
    effectiveTo: '2027-07-01T00:00:00Z',
    evidence: [
      {
        document: 'test assumptions',
        sha256: hash(note),
        retrievedAt: at,
        sections: ['Clock', 'Scope', 'Service', 'Rates', 'Origin', 'Tax'],
      },
    ],
    conflicts: [
      { issue: 'clock', precedence: clock },
      { issue: 'overlap', precedence: 'successive-tiers' },
      { issue: 'tax', precedence: 'exclusive' },
    ],
    rationale: 'Test successive rates for direct PV under one explicit clock and tax assumption.',
  }
  const approval = {
    kind: 'test',
    state: 'approved',
    reviewer: 'synthetic fixture',
    approvedAt: at,
    expiresAt: '2026-12-27T00:00:00Z',
    decisionSha256: hash(canonical(decision)),
  }
  return {
    note,
    register: {
      format: 'enket.timed-export-exercise',
      version: 1,
      exports: [{ decision, approval }],
    },
  }
}
