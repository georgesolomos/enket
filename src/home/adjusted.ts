import type { AdjustedVersion } from './catalogue.ts'
import { hourlyHouse, kWh, min, outputFor, type household } from './day.ts'

type Sample = ReturnType<typeof household>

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
  const hours = Array.from({ length: 4 }, () => ({ house: hourlyHouse(f), room: f.room / 4n }))
  const result = cappedRefill(
    hours,
    f.needed,
    w?.hourlyKWh ? BigInt(w.hourlyKWh) * kWh : null,
    w?.totalKWh ? BigInt(w.totalKWh) * kWh : null,
  )
  if (result.hold) return result
  return { ...result, delivered: outputFor(f.solarCharge + result.freeCharge) }
}
