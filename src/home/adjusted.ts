import { priceUnits } from '../billing/money.ts'
import type { AdjustedVersion } from './catalogue.ts'
import { creditFor, inputFor, kWh, min, outputFor, type household } from './day.ts'

type Sample = ReturnType<typeof household>
type Tiers = NonNullable<AdjustedVersion['retailer']['evening']>

// All values use the caller's integer energy unit. House use takes priority
// in its hour and across the window. Never bank an unused hourly allowance.
export function cappedRefill(
  hours: readonly { house: bigint; room: bigint }[],
  needed: bigint,
  hourly: bigint | null,
  total: bigint | null,
) {
  const freeHouse = hours.reduce((sum, h) => sum + h.house, 0n)
  if (freeHouse === 0n && (needed === 0n || hours.every((h) => h.room === 0n)))
    return { freeHouse, freeCharge: 0n }
  if (hourly === null) return { hold: 'missing-hourly-limit' } as const
  if (total === null) return { hold: 'missing-total-limit' } as const
  if (freeHouse > total || hours.some((h) => h.house > hourly))
    return { hold: 'unknown-excess' } as const
  const room = hours.reduce((sum, h) => sum + min(h.room, hourly - h.house), 0n)
  return { freeHouse, freeCharge: min(needed, min(room, total - freeHouse)) }
}

export function refill(v: AdjustedVersion, f: Sample) {
  const w = v.freeWindow
  if (w === 'none') return { freeHouse: 0n, freeCharge: 0n, delivered: outputFor(f.solarCharge) }
  if (!w && (f.midday > 0n || (f.needed > 0n && f.room > 0n)))
    return { hold: 'free-window' } as const
  // The current example has four identical hours of demand and generation.
  const hours = Array.from({ length: 4 }, () => ({ house: f.midday / 4n, room: f.room / 4n }))
  const result = cappedRefill(
    hours,
    f.needed,
    w?.hourlyKWh ? BigInt(w.hourlyKWh) * kWh : null,
    w?.totalKWh ? BigInt(w.totalKWh) * kWh : null,
  )
  if (result.hold) return result
  return { ...result, delivered: outputFor(f.solarCharge + result.freeCharge) }
}

// Non-stacking daily tiers. Missing prices hold only positive dependent
// quantities. Never shift energy for an explicitly zero return.
export function eveningSale(offered: bigint, tiers: Tiers | null) {
  const none = { sold: 0n, credit: 0n }
  if (offered === 0n) return none
  if (!tiers?.dailyOrder) return { hold: 'evening-tiers' } as const
  const { firstAUDPerKWh: first, tailAUDPerKWh: tail } = tiers
  if (first === null) return { hold: 'first-price' } as const
  if (priceUnits(first) === 0n) return none
  const block = BigInt(tiers.firstKWh) * kWh
  const base = min(block, offered)
  const credit = creditFor(base, first)
  if (offered === base) return { sold: base, credit }
  if (tail === null) return { hold: 'tail-price' } as const
  if (priceUnits(tail) === 0n) return { sold: base, credit }
  return { sold: offered, credit: credit + creditFor(offered - base, tail) }
}

export function solarSale(r: AdjustedVersion['retailer'], f: Sample) {
  if (f.offered > 0n && r.outsideAUDPerKWh === null) return { hold: 'daytime-price' } as const
  const sale = eveningSale(f.offered, r.evening)
  if ('hold' in sale) return sale
  return { ...sale, direct: f.direct - inputFor(sale.sold) }
}
