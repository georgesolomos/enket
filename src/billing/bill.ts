import { z } from 'zod'
import type { Schedule } from './schedule.ts'
import { minuteMs, minutesPerDay } from './clock.ts'
import { displayAUD, priceUnits, scale } from './money.ts'

const series = z.array(z.int().nonnegative()).min(1)
export const meterTrace = z.strictObject({
  intervalMinutes: z.int().positive().max(minutesPerDay),
  importWh: series,
  exportWh: series,
  allocation: z.enum(['uniform', 'exact']).default('exact'),
})

export type MeterTrace = z.input<typeof meterTrace>

/**
 * Bill a complete meter trace in Wh starting at the first schedule instant.
 * Use a schedule compiled in this process. A saved report cannot supply one.
 */
export function bill(schedule: Schedule, input: MeterTrace) {
  return settle(schedule, input).bill
}

/**
 * Settle meter flows independently of the battery controller. Keep exact
 * cost numerators for terminal adjustments and tax before rounding. Only
 * the bill is JSON data. Blocked components have no amount.
 * @throws When readings do not cover the range or include disabled exports.
 */
export function settle(schedule: Schedule, input: MeterTrace) {
  const { intervalMinutes, importWh, exportWh, allocation } = meterTrace.parse(input)
  const start = Date.parse(schedule.start)
  const minutes = (Date.parse(schedule.end) - start) / minuteMs
  if (importWh.length !== exportWh.length || importWh.length * intervalMinutes !== minutes)
    throw Error('Trace lengths must cover the entire billing range')
  const disabled = schedule.terms.exportOption === 'disabled'
  if (disabled && exportWh.some((wh) => wh !== 0)) throw Error('Trace contains disabled exports')

  const blockers = [...schedule.blockers]
  // A reading is Wh across the full interval. Keep the fraction of
  // each interval and the Wh-to-kWh conversion in one denominator.
  const multiplier = 1000n * BigInt(intervalMinutes)
  const denominator = scale * multiplier
  const blocked = (side: 'imports' | 'exports' | 'supply') =>
    !schedule.segments.length || blockers.some((b) => b.affects === side)

  function energy(side: 'imports' | 'exports', readings: number[]) {
    if (blocked(side)) return null
    if (side === 'exports' && disabled) return 0n
    let sum = 0n
    let previous: bigint | undefined
    for (const segment of schedule.segments) {
      const price = priceUnits(segment[side]!.unitPrice)!
      let cursor = (Date.parse(segment.start) - start) / minuteMs
      const stop = (Date.parse(segment.end) - start) / minuteMs
      const first = Math.floor(cursor / intervalMinutes)
      // Exact allocation is still possible for a zero reading or an
      // unchanged price across an internal schedule boundary.
      const splitsReading = cursor % intervalMinutes !== 0 && readings[first] !== 0
      if (allocation === 'exact' && splitsReading && price !== previous) {
        blockers.push({
          affects: side,
          path: segment[side]!.path,
          reason:
            'Non-zero interval crosses a price change at ' +
            segment.start +
            '. Supply finer readings or assume uniform flow.',
        })
        return null
      }

      while (cursor < stop) {
        const index = Math.floor(cursor / intervalMinutes)
        const until = Math.min(stop, (index + 1) * intervalMinutes)
        sum += price * BigInt(readings[index]!) * BigInt(until - cursor)
        cursor = until
      }
      previous = price
    }
    return sum
  }

  const supply = blocked('supply')
    ? null
    : schedule.days.reduce((sum, day) => sum + priceUnits(day.supply!.unitPrice)! * multiplier, 0n)
  const imports = energy('imports', importWh)
  const exports = energy('exports', exportWh)
  const display = (v: bigint | null) => (v === null ? null : displayAUD(v, denominator, 12))
  const net =
    blockers.length || supply === null || imports === null || exports === null
      ? null
      : supply + imports - exports
  const bill = {
    allocation,
    supplyAUD: display(supply),
    importAUD: display(imports),
    exportCreditAUD: display(exports),
    totalAUD: net === null ? null : displayAUD(net, denominator, 2),
    blockers,
  }
  return { bill, net, denominator, supply, imports }
}
