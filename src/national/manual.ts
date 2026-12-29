import { householdSchedule } from './request.ts'
import type { Query, Settings } from './request.ts'
import { recurringCosts } from './recurring.ts'

/** Price a household's own GST-inclusive rates on the same repeating load.
 * Never create a catalogue revision or carry a price to a different supply. */
export function manualCosts(
  input: NonNullable<Query['manual']>,
  distributor: string,
  s: Settings,
  date: string,
  at: number,
) {
  if (input.postcode !== s.postcode || input.distributor !== distributor) return null
  return recurringCosts(
    {
      key: 'household',
      requires: [],
      supplyAUD: input.supplyAUD,
      purchaseGST: 'included',
      schedule: householdSchedule(input),
      imports: null,
      importHold: null,
      controlledLoad: false,
      payment: null,
      reward: null,
      sale: null,
      directAUDPerKWh: null,
      creditDates: 'revision',
      expiresAt: null,
      effectiveTo: null,
    },
    s,
    date,
    at,
  )
}
