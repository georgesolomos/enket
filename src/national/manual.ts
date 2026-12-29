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
  const ordinary = input.usageAUDPerKWh
  return recurringCosts(
    {
      key: 'household',
      requires: [],
      supplyAUD: input.supplyAUD,
      purchaseGST: 'included',
      imports: {
        unit: 'KWH',
        midday: ordinary,
        peak: input.peakAUDPerKWh ?? ordinary,
        night: ordinary,
        shoulder: ordinary,
        window: null,
      },
      importHold: null,
      controlledLoad: false,
      payment: null,
      reward: null,
      sale: null,
      directAUDPerKWh: input.directAUDPerKWh ?? null,
      creditDates: 'revision',
      expiresAt: null,
      effectiveTo: null,
    },
    s,
    date,
    at,
  )
}
