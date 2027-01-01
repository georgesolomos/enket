import type { Profile } from '../profile.ts'
import { ratio } from '../opportunities/bounds.ts'

/**
 * Track whole AC Wh using an internal scale that preserves both efficiency ratios.
 * Rounding the stored balance after each interval would accumulate error. Discard the
 * display fraction for whole-Wh decisions. Invalid flows leave state unchanged.
 */
export function storage(battery: Profile['battery'], initialWh: number) {
  const charge = ratio(battery?.chargeEfficiency ?? 1)
  const discharge = ratio(battery?.dischargeEfficiency ?? 1)
  const scale = charge.d * discharge.n
  // One incoming Wh adds at most one stored Wh. Delivering one Wh
  // consumes the reciprocal discharge efficiency on this same scale.
  const storedPerInputWh = charge.n * discharge.n
  const spentPerOutputWh = charge.d * discharge.d
  const capacity = battery?.usableWh ?? 0
  const reserve = battery?.reserveWh ?? 0
  const initial = BigInt(initialWh) * scale
  let current = initial
  let minimum = initial

  function safeFlow(value: bigint) {
    return value > BigInt(Number.MAX_SAFE_INTEGER) ? Number.MAX_SAFE_INTEGER : Number(value)
  }
  function wh(units: bigint) {
    // Display values only. A very small efficiency may give an enormous scale.
    const whole = Number(units / scale)
    const value = whole + Number(((units % scale) * 10n ** 12n) / scale) / 1e12
    // Float addition can round a fraction across the next Wh boundary.
    return value < whole + 1 ? value : Math.max(whole, value - value * Number.EPSILON)
  }
  return {
    wholeWh: () => Number(current / scale),
    room(target = capacity) {
      const left = BigInt(target) * scale - current
      return left > 0n ? safeFlow(left / storedPerInputWh) : 0
    },
    available(keep = reserve) {
      const usable = current - BigInt(Math.max(keep, reserve)) * scale
      return usable > 0n ? safeFlow(usable / spentPerOutputWh) : 0
    },
    step(input: number, output: number) {
      const validInput = Number.isSafeInteger(input) && input >= 0
      const validOutput = Number.isSafeInteger(output) && output >= 0
      if (!validInput || !validOutput || (input && output))
        throw Error('Battery state invariant failed: invalid flows')
      const next = current + BigInt(input) * storedPerInputWh - BigInt(output) * spentPerOutputWh
      if (next < BigInt(reserve) * scale || next > BigInt(capacity) * scale)
        throw Error('Battery state invariant failed')
      current = next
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
