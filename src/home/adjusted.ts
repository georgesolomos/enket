import type { AdjustedVersion } from './terms.ts'
import { hourlyHouse, kWh, min, outputFor, type household } from './day.ts'

type Sample = ReturnType<typeof household>

/**
 * Allocate household use before battery charging under both hourly and whole-window
 * limits. Unused hourly energy expires. Use one integer energy unit throughout. Missing
 * caps matter only if the home or battery could draw energy.
 */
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

/**
 * Estimate energy delivered despite unpriced imports. A confirmed absence of free hours
 * leaves stored solar available. An unknown window can prevent the refill estimate.
 */
export function refill(v: AdjustedVersion, f: Sample) {
  const w = v.freeWindow
  if (w === 'none') return { freeHouse: 0n, freeCharge: 0n, delivered: outputFor(f.solarCharge) }
  if (!w && (f.midday > 0n || (f.needed > 0n && f.room > 0n)))
    return { hold: 'free-window' } as const
  // Identical hours let us enforce the cap four times without inventing an hourly load
  // profile.
  const hours = Array.from({ length: 4 }, () => ({ house: hourlyHouse(f), room: f.room / 4n }))
  const result = cappedRefill(
    hours,
    f.needed,
    w?.hourlyKWh != null ? BigInt(w.hourlyKWh) * kWh : null,
    w?.totalKWh != null ? BigInt(w.totalKWh) * kWh : null,
  )
  if (result.hold) return result
  return { ...result, delivered: outputFor(f.solarCharge + result.freeCharge) }
}
