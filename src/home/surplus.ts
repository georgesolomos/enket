import { z } from 'zod'
import { price } from './terms.ts'
import {
  aud,
  creditFor,
  kWh,
  min,
  outputFor,
  quantity,
  storedSaleVeto,
  type Settings,
} from './day.ts'

// The dated sale examples move one spare kWh over a single half-hour.
// Both panel and inverter power must support this before comparing prices.
export const salePowerKW = 2

/**
 * Check whether the home can store one spare AC kWh above reserve. Passing this check
 * leaves permission to export unresolved.
 */
export function storedSaleHold(settings: Settings) {
  if (!settings.usableKWh) return 'no-battery'
  const veto = storedSaleVeto(settings)
  if (veto) return veto
  if (settings.usableKWh < settings.reserveKWh + settings.efficiencyEachWay) return 'reserve'
  return null
}

// A single quoted rate is an assumption for this one sale only. For
// successive tiers the caller must explicitly supply the remaining balance.
const later = z
  .union([
    z.strictObject({ sampleAUDPerKWh: price }),
    z.strictObject({
      remainingWh: z.int().nonnegative(),
      firstAUDPerKWh: price.nullable(),
      tailAUDPerKWh: price.nullable(),
    }),
  ])
  .nullable()

function storedCredit(delivered: bigint, terms: z.infer<typeof later>) {
  if (!terms) return null
  if ('sampleAUDPerKWh' in terms) return creditFor(delivered, terms.sampleAUDPerKWh)
  const { remainingWh, firstAUDPerKWh, tailAUDPerKWh } = terms
  const first = min(BigInt(remainingWh) * (kWh / 1000n), delivered)
  const tail = delivered - first
  if ((first && firstAUDPerKWh === null) || (tail && tailAUDPerKWh === null)) return null
  return (
    (first ? creditFor(first, firstAUDPerKWh!) : 0n) + (tail ? creditFor(tail, tailAUDPerKWh!) : 0n)
  )
}

/**
 * Compare selling one spare AC kWh now with selling 0.9025 kWh after storage losses.
 * Positive shiftGainAUD favours waiting. Withhold credits that require a missing price.
 */
export function surplusKWh(directAUDPerKWh: string | null, laterTerms: z.infer<typeof later>) {
  const now = price.nullable().parse(directAUDPerKWh)
  const direct = now === null ? null : creditFor(kWh, now)
  const delivered = outputFor(kWh)
  const stored = storedCredit(delivered, later.parse(laterTerms))
  return {
    directPermission: 'unknown' as const,
    storedPermission: 'unknown' as const,
    directKWh: '1',
    storedExportKWh: quantity(delivered, 1),
    directCreditAUD: direct === null ? null : aud(direct),
    storedCreditAUD: stored === null ? null : aud(stored),
    shiftGainAUD: direct === null || stored === null ? null : aud(stored - direct),
  }
}
