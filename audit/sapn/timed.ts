// Counterfactual test decisions. The two clocks are separate runs, never
// simultaneous approvals. No private records or reviewer files are written.
import { canonical, hash } from '../../src/ingest/store.ts'
import type { SourceKey } from '../../src/components/decisions.ts'
import { at } from './pilot.ts'
import { request } from './components.ts'

type Clock = 'AEST' | 'LOCAL'
const conditions = {
  ...request.conditions,
  circuit: 'general-supply',
  origin: 'household-load-only',
  overnightEligible: true,
}

// Keep all nonzero readings at identical UTC instants. Only the leading
// and trailing zero readings differ to cover a full day on each clock.
export function timedRequest(clock: Clock) {
  const start = clock === 'LOCAL' ? '2026-12-25T13:30:00Z' : '2026-12-25T14:00:00Z'
  const importWh = Array<number>(48).fill(0)
  for (const hour of ['02', '08', '11', '12', '16']) {
    const instant = Date.parse('2026-12-26T' + hour + ':00:00+10:30')
    importWh[(instant - Date.parse(start)) / 1800000] = 1000
  }
  return {
    profile: structuredClone(request.profile),
    conditions: { ...conditions },
    start,
    end: new Date(Date.parse(start) + 86400000).toISOString(),
    trace: { intervalMinutes: 30, importWh, exportWh: Array<number>(48).fill(0) },
  }
}

export function exercise(pin: SourceKey, clock: Clock) {
  const note = Buffer.from(
    [
      'Historical test only. No evidence of real customer eligibility or clock precedence.',
      'Clock: assume ' + clock + ' for all bands and midnight resets, inclusive final minutes.',
      'Scope: TEST-ONLY tariff, SA Power Networks, Type 4 smart meter qualification met, Adelaide 5000.',
      'Service: existing household load on general supply, electronic direct debit, no controlled load, battery charging, exports, optional services or other benefits.',
      'Rates: assume overnight eligibility. First 50 kWh per day free during midday, excess at listed off-peak rate.',
      'Tax: assume import prices exclude GST and illustrate 10 percent once.',
    ].join('\n'),
  )
  const path = '/electricityContract/tariffPeriod/0/timeOfUseRates/3'
  const decision = {
    ...pin,
    id: 'timed-' + clock,
    purpose: 'test',
    component: 'imports',
    adapter: 1,
    detailVersion: 3,
    path,
    effect: 'daily-free-then-off-peak',
    qualification: '/electricityContract/eligibility/0',
    clock,
    windowEnd: 'inclusive',
    reset: 'contract-midnight',
    tailPath: path + '/rates/1',
    stacking: 'no-other-benefits',
    tax: 'exclusive-assume-10-percent',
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
        sections: ['Clock', 'Scope', 'Service', 'Rates', 'Tax'],
      },
    ],
    conflicts: [
      { issue: 'clock', precedence: clock },
      { issue: 'tax', precedence: 'exclusive' },
    ],
    rationale:
      'Exercise one interpretation of the conflicting clock and GST evidence in isolation.',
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
      format: 'enket.timed-import-exercise',
      version: 1,
      imports: [{ decision, approval }],
    },
  }
}
