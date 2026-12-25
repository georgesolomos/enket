// Historical arithmetic fixture. The network tariff, customer answers and
// review times are invented for the test. No register is written to disk.
import { canonical, hash } from '../../src/ingest/store.ts'
import { at, home } from './pilot.ts'

const tariff = 'TEST-ONLY'
export const request = {
  profile: { ...home, site: { ...home.site, networkTariff: tariff } },
  conditions: {
    customer: 'existing',
    controlledLoad: false,
    delivery: 'electronic',
    payment: 'direct-debit',
    optionalServices: false,
    benefitEnrolment: false,
  },
  start: '2026-12-25T13:30:00Z',
  end: '2026-12-26T13:30:00Z',
  trace: { intervalMinutes: 1440, importWh: [4000], exportWh: [0] },
}

// The digest binds this local test note only. It cannot establish actual
// customer qualifications or stand in for the retailer's contract.
export const reference = Buffer.from(
  [
    'Historical exercise only. See audit/sapn/README.md, First flat component check.',
    'Scope: Type 4, Adelaide 5000, SA Power Networks, TEST-ONLY tariff, existing customer,',
    'no controlled load, direct debit, electronic bills, no optional services or benefits.',
    'Supply: CDR EnergyPlanTariffPeriodV2, dailySupplyCharge, SINGLE, ex GST.',
    'Imports: same schema, singleRate.rates, KWH default, ex GST, no export or dispatch.',
    'Tax: illustrative 10 percent conversion on the two components together.',
  ].join('\n'),
)

type Pin = { endpoint: string; planId: string; lastUpdated: string; sha256: string }
export function testRegister(pin: Pin) {
  function record(component: 'supply' | 'imports') {
    const supply = component === 'supply'
    const period = '/electricityContract/tariffPeriod/0'
    const decision = {
      id: 'exercise-' + component,
      purpose: 'test',
      component,
      adapter: 1,
      ...pin,
      detailVersion: 3,
      path: period + (supply ? '/dailySupplyCharge' : '/singleRate/rates/0/unitPrice'),
      effect: supply ? 'single-daily-supply' : 'default-missing-kwh',
      clock: 'LOCAL',
      tax: 'exclusive-assume-10-percent',
      scope: {
        distributor: 'SA Power Networks',
        postcode: '5000',
        timeZone: 'Australia/Adelaide',
        meterType: 'Type 4',
        smartMeter: true,
        networkTariff: tariff,
        ...request.conditions,
      },
      signupFrom: '2026-07-01T00:00:00Z',
      signupTo: '2027-06-30T00:00:00Z',
      effectiveFrom: '2026-07-01T00:00:00Z',
      effectiveTo: '2027-06-30T00:00:00Z',
      evidence: [
        {
          document: 'local exercise note',
          sha256: hash(reference),
          retrievedAt: at,
          sections: ['Scope', supply ? 'Supply' : 'Imports', 'Tax'],
        },
      ],
      conflicts: [],
      rationale: 'Apply the CDR v3 field definitions only for the fixed-flow exercise.',
    }
    return {
      decision,
      approval: {
        kind: 'test',
        state: 'approved',
        reviewer: 'synthetic fixture',
        approvedAt: at,
        expiresAt: '2026-12-27T00:00:00Z',
        decisionSha256: hash(canonical(decision)),
      },
    }
  }
  return {
    format: 'enket.components',
    version: 1,
    supply: [record('supply')],
    imports: [record('imports')],
  }
}
