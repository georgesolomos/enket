import type { Profile } from '../profile.ts'
import { ratio } from '../opportunities/bounds.ts'

// Whole Wh cross the AC meter. Inside the battery one Wh has a fixed number
// of units exactly divisible by both charge efficiency's denominator and
// discharge efficiency's numerator. No repeated rounding of stored energy.
export function storage(battery: Profile['battery'], initialWh: number) {
  const charge = ratio(battery?.chargeEfficiency ?? 1)
  const discharge = ratio(battery?.dischargeEfficiency ?? 1)
  const scale = charge.d * discharge.n
  const up = charge.n * discharge.n
  const down = charge.d * discharge.d
  const capacity = battery?.usableWh ?? 0
  const reserve = battery?.reserveWh ?? 0
  const initial = BigInt(initialWh) * scale
  let current = initial
  let minimum = initial

  function wh(units: bigint) {
    // Display values only. A very small efficiency may give an enormous scale.
    return Number(units / scale) + Number(((units % scale) * 10n ** 12n) / scale) / 1e12
  }
  return {
    room(target = capacity) {
      const left = BigInt(target) * scale - current
      return left > 0n ? Number(left / up) : 0
    },
    available(keep = reserve) {
      const usable = current - BigInt(Math.max(keep, reserve)) * scale
      return usable > 0n ? Number(usable / down) : 0
    },
    step(input: number, output: number) {
      current += BigInt(input) * up - BigInt(output) * down
      if (
        current < BigInt(reserve) * scale ||
        current > BigInt(capacity) * scale ||
        (input && output)
      )
        throw Error('Battery state invariant failed')
      if (current < minimum) minimum = current
      return wh(current)
    },
    finish(terminalMinimumWh: number) {
      return {
        minimumBatteryWh: wh(minimum),
        finalBatteryWh: wh(current),
        meetsMinimum: current >= BigInt(terminalMinimumWh) * scale,
        delta: current - initial,
        scale,
      }
    },
  }
}
