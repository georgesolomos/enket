import { buildRegionalRelease } from '../../src/national/build.ts'
import type { Recurring, Revision, Shift, Strategy } from '../../src/national/terms.ts'
import { dates, identity, network, strategy, recurring } from '../fixtures/national.ts'
import { edition } from '../helpers/edition.ts'

export const area = { postcode: '5000', distributor: 'SA Power Networks' }
export function appliances(): Strategy {
  return {
    ...strategy(area, 'MOVE1@EME'),
    name: 'Move appliances',
    checks: ['meter'],
    timing: 'time-of-use',
    rates: {
      dailyAUD: '1',
      middayAUDPerKWh: '0.2',
      eveningAUDPerKWh: '0.4',
      nightAUDPerKWh: '0.2',
    },
  }
}

export function shift(): Shift {
  return {
    ...identity(area, 'SHIFT1@EME'),
    name: 'Noon shift',
    kind: 'shift',
    date: '2027-01-12',
    clock: 'LOCAL',
    unit: 'missing',
    noon: '0.12',
    evening: '0.30',
    demandCharge: true,
  }
}

export async function localEdition(rows: Revision[], previous?: string, withdrawn: string[] = []) {
  const { postcode, distributor } = area
  const release = await buildRegionalRelease({
    ...dates,
    locations: [{ postcode, networks: [distributor] }],
    networks: [
      network({
        distributor,
        sites: [{ postcode, zone: 'Australia/Adelaide', solarYield: Array<number>(12).fill(5) }],
        rows,
        notices: withdrawn.map((key) => ({ postcode, key, reason: 'withdrawn' })),
      }),
    ],
  })
  return edition(release, previous)
}

export function scheduled(allowance: 'uncapped' | null): Recurring {
  return {
    ...recurring(area, allowance ? 'OPEN1@EME' : 'UNKNOWN1@EME'),
    name: allowance ? 'Open hours' : 'Check hours',
    purchaseGST: 'included',
    imports: null,
    directAUDPerKWh: null,
    creditDates: 'revision',
    schedule: {
      clock: 'LOCAL',
      buy: {
        default: '0.30',
        periods: [{ days: 'daily', from: '11:00', until: '15:00', price: '0', allowance }],
      },
      sell: {
        default: '0.04',
        periods: [{ days: 'daily', from: '09:00', until: '15:00', price: '0.12' }],
      },
    },
  }
}
