import { allocate, input, kWh, min, output, positive, rate, type Day } from './day.ts'
import type { Settings } from './request.ts'
import type { Recurring } from './terms.ts'

type Rates = NonNullable<Recurring['imports']>
function midday(d: Day, r: Rates, s: Settings) {
  if (!r.window)
    return {
      freeHouse: 0n,
      freeCharge: 0n,
      excess: 0n,
      before: 0n,
      cost: d.midday * rate(r.midday),
    }
  const before = r.window.from === '12:00' ? d.sun.imports : 0n
  const hours = r.window.from === '12:00' ? 3n : 4n
  const useful = s.freeCharging === 'decline' ? 0n : min(d.needed, d.room * hours)
  const split = allocate(d.midday - before, useful, r.window.dailyKWh)
  if (!split) return { hold: 'missing-fair-use' } as const
  const excessRate = r.window.excessAUDPerKWh
  if (split.excess && excessRate === null) return { ...split, before, cost: null }
  const cost =
    before * rate(r.shoulder) + (excessRate === null ? 0n : split.excess * rate(excessRate))
  return { ...split, before, cost }
}

function paidRefill(d: Day, s: Settings, r: Rates, freeCharge: bigint) {
  const night = rate(r.night)
  if (s.strategy === 'set-and-forget' || night * 400n >= rate(r.peak) * 361n) return 0n
  const needed = positive(input(d.peakTarget) - d.solarCharge - freeCharge)
  return min(needed, min(d.nightRoom, d.needed - freeCharge))
}

type Flows = {
  freeHouse: bigint
  freeCharge: bigint
  excess: bigint
  shoulder: bigint
  paidCharge: bigint
  delivered: bigint
  peak: bigint
  night: bigint
  reward: bigint
}
type Purchases =
  | (Flows & { cost: bigint; hold?: never })
  | (Flows & { cost?: never; hold: 'unknown-excess' })
  | ({
      hold:
        | 'import-limit'
        | 'adjusted-imports'
        | 'import-terms'
        | 'monthly-allowance-and-retailer-control'
        | 'missing-fair-use'
      cost?: never
    } & Partial<Record<keyof Flows, never>>)

/** Price a repeating day without assuming an unserved load disappears.
 * Only a strictly cheaper refill after both losses displaces a peak purchase. */
export function purchases(
  r: Pick<Recurring, 'imports' | 'importHold' | 'purchaseGST' | 'reward' | 'key'>,
  d: Day,
  s: Settings,
): Purchases {
  if (!r.imports)
    return {
      hold:
        r.importHold === 'subscription' ? 'monthly-allowance-and-retailer-control' : r.importHold!,
    } as const
  if (d.sun.imports > d.connection) return { hold: 'import-limit' } as const
  const split = midday(d, r.imports, s)
  if (split.hold) return { hold: split.hold } as const
  const { freeHouse, freeCharge } = split
  const paidCharge = paidRefill(d, s, r.imports, freeCharge)
  const delivered = output(d.solarCharge + freeCharge + paidCharge)
  const served = min(delivered, d.peakTarget)
  const peak = d.evening - served
  const night = d.night - (delivered - served)
  if (peak > d.connection * 4n || night > d.connection * 4n)
    return { hold: 'import-limit' } as const
  const factor = r.purchaseGST === 'included' ? 10n : 11n
  const reward =
    peak === 0n && r.reward
      ? (rate(r.reward.noEveningImportsAUD) *
          kWh *
          10n *
          BigInt(s.rewardPercent[r.key] ?? r.reward.examplePercent)) /
        100n
      : 0n
  const flows = {
    freeHouse,
    freeCharge,
    excess: split.excess,
    shoulder: split.before,
    paidCharge,
    delivered,
    peak,
    night,
    reward,
  }
  if (split.cost === null) return { ...flows, hold: 'unknown-excess' } as const
  const cost =
    split.cost + peak * rate(r.imports.peak) + (night + paidCharge) * rate(r.imports.night)
  return { ...flows, cost: cost * factor }
}
