// These questions are tied to the four checked responses. They can neither
// replace the contract clock nor supply dispatch or billing assumptions.
import type { WindowStudy } from '../../src/comparison/windows.ts'
import { pins } from './pilot.ts'

const imports = '/electricityContract/tariffPeriod/0/timeOfUseRates/'
const exports = '/electricityContract/solarFeedInTariff/'
const scope = { distributor: 'SA Power Networks', windowEnd: 'inclusive' } as const

export const studies: WindowStudy[] = [
  {
    ...scope,
    ...pins.solarMax,
    clocks: ['AEST', 'LOCAL'],
    reference: 'audit/sapn/README.md#solarmax',
    questions: [
      { kind: 'charge', path: imports + '3', allowance: 'daily' },
      {
        kind: 'export',
        path: exports + '0/timeVaryingTariffs/0',
        tailPath: exports + '1/timeVaryingTariffs/0',
        allowance: 'daily',
      },
    ],
  },
  {
    ...scope,
    ...pins.free4,
    clocks: ['LOCAL'],
    reference: 'audit/sapn/README.md#free-4',
    questions: [{ kind: 'charge', path: imports + '3', allowance: 'unknown', fairUseWh: 24000 }],
  },
  {
    ...scope,
    ...pins.zeroHero,
    clocks: ['LOCAL'],
    reference: 'audit/sapn/README.md#zerohero',
    questions: [
      { kind: 'charge', path: imports + '1', allowance: 'conflicting-periods' },
      { kind: 'inclusive-export', path: '/electricityContract/incentives/2/description' },
    ],
  },
]

export const heating = {
  label: 'Daytime heating and independent evening export',
  charge: { startWh: 2000, inverterAvailableW: 5000, houseImportW: 3700 },
  export: { startWh: 13500, inverterAvailableW: 5000, netLoadW: 500 },
}
