import { z } from 'zod'
import { clockSpans, iso, minuteMs, minutesPerDay } from './clock.ts'
import { displayAUD, priceUnits, scale } from './money.ts'
import { billingRange, maxTraceMinutes, type BillingRange } from './schedule.ts'

const wh = z.int().nonnegative()
const price = z.string().regex(/^-?\d+(?:\.\d{1,18})?$/)
const window = z
  .strictObject({
    startMinute: z
      .int()
      .min(0)
      .max(minutesPerDay - 1),
    endMinute: z.int().min(1).max(minutesPerDay),
  })
  .refine((w) => w.startMinute < w.endMinute, 'Split overnight windows at midnight')

// One shared daily allowance per direction. All three prices are complete
// rates. An inclusive incentive replaces the base credit for its first Wh.
const block = z.strictObject({
  windows: window.array().min(1).max(minutesPerDay),
  dailyWh: wh,
  firstAUDPerKWh: price,
  tailAUDPerKWh: price,
  outsideAUDPerKWh: price,
})
export const blockTerms = z.strictObject({
  kind: z.literal('synthetic-daily-blocks'),
  clock: z.enum(['LOCAL', 'AEST']),
  imports: block,
  exports: block,
})
type Block = z.infer<typeof block>
export type BlockTerms = z.infer<typeof blockTerms>

const trace = z.strictObject({
  intervalMinutes: z.int().positive().max(minutesPerDay),
  readings: z
    .array(
      z.strictObject({
        start: z.iso.datetime().refine((s) => !/\.\d*[1-9]/.test(s)),
        gridToLoad: wh,
        gridToBattery: wh,
        solarToGrid: wh,
        batteryToGrid: wh,
      }),
    )
    .min(1)
    .max(maxTraceMinutes),
})
export type FlowTrace = z.infer<typeof trace>

function add(a: number, b: number) {
  const total = a + b
  if (!Number.isSafeInteger(total)) throw Error('Energy exceeds safe whole Wh')
  return total
}

function membership(terms: Block) {
  const active = new Uint8Array(minutesPerDay)
  for (const { startMinute, endMinute } of terms.windows) {
    for (let i = startMinute; i < endMinute; i++) {
      if (active[i]) throw Error('Overlapping daily block windows')
      active[i] = 1
    }
  }
  return active
}

// Build one wall-minute index per elapsed minute. Skipped minutes consume
// nothing. Repeated minutes have distinct positions under the same date.
function calendar(range: BillingRange, clock: BlockTerms['clock'], intervalMinutes: number) {
  const start = Date.parse(range.start) / minuteMs
  const end = Date.parse(range.end) / minuteMs
  const minutes = new Uint16Array(end - start)
  const days: { date: string; from: number; to: number }[] = []
  for (const span of clockSpans(start, end, clock, range.timeZone)) {
    const offset = span.midnight - start
    const from = offset + span.startMinute
    const to = offset + span.endMinute
    if ((from === 0 && !span.startsDay) || (to === minutes.length && !span.endsDay))
      return 'Daily blocks require complete contract days'
    for (let i = from; i < to; i++) minutes[i] = i - offset
    const previous = days.at(-1)
    if (previous?.date === span.date) previous.to = to
    else {
      if (from % intervalMinutes)
        return 'Align readings to contract midnight at ' + iso(start + from)
      days.push({ date: span.date, from, to })
    }
  }
  return { days, minutes }
}

/**
 * Map elapsed minutes to contract days so a repeated hour cannot reset a tier twice.
 * Reject partial days and readings that straddle contract midnight.
 */
export function blockCalendar(range: BillingRange, terms: BlockTerms, intervalMinutes: number) {
  const timeline = calendar(range, terms.clock, intervalMinutes)
  if (typeof timeline === 'string') throw Error(timeline)
  return { ...timeline, buying: membership(terms.imports), selling: membership(terms.exports) }
}

const denominator = scale * 1000n
const display = (amount: bigint | null) =>
  amount === null ? null : displayAUD(amount, denominator, 12)

function bucket() {
  return { wh: 0, batteryWh: { min: 0, max: 0 } }
}
type Bucket = ReturnType<typeof bucket>
function allocate(b: Bucket, volume: number, min: number, max: number) {
  b.wh = add(b.wh, volume)
  b.batteryWh.min += min
  b.batteryWh.max += max
}
function describe(b: Bucket, unitPrice: string) {
  const amount = BigInt(b.wh) * priceUnits(unitPrice)!
  return {
    amount,
    value: {
      ...b,
      existingWh: { min: b.wh - b.batteryWh.max, max: b.wh - b.batteryWh.min },
      unitPrice,
      amountAUD: display(amount),
    },
  }
}

function direction(
  side: 'imports' | 'exports',
  terms: Block,
  active: Uint8Array,
  input: FlowTrace,
  minutes: Uint16Array,
  from: number,
  to: number,
) {
  const first = bucket()
  const tail = bucket()
  const outside = bucket()

  let unusedWh = terms.dailyWh
  let exhaustedIn: string | null = null
  let totalWh = 0
  let batteryWh = 0
  let crossing: string | null = null
  const step = input.intervalMinutes
  for (let i = from; i < to; i += step) {
    const r = input.readings[i / step]!
    const existing = side === 'imports' ? r.gridToLoad : r.solarToGrid
    const battery = side === 'imports' ? r.gridToBattery : r.batteryToGrid
    const volume = add(existing, battery)
    if (!volume) continue
    totalWh = add(totalWh, volume)
    batteryWh += battery

    // Keep counting physical energy after a crossing. A meter interval
    // spanning two bands cannot be assigned a defensible tier price.
    const inside = active[minutes[i]!]
    for (let j = i + 1; j < i + step; j++) {
      if (active[minutes[j]!] !== inside) {
        crossing ??= r.start
        break
      }
    }
    if (crossing) continue
    if (!inside) {
      allocate(outside, volume, battery, battery)
      continue
    }

    // Meter readings do not reveal which load used the last Wh within an interval. Bound the
    // battery’s share there. Later intervals cannot reclaim that allowance.
    const used = Math.min(unusedWh, volume)
    const minimumBatteryWh = Math.max(0, used - existing)
    const maximumBatteryWh = Math.min(used, battery)
    allocate(first, used, minimumBatteryWh, maximumBatteryWh)
    allocate(tail, volume - used, battery - maximumBatteryWh, battery - minimumBatteryWh)
    unusedWh -= used
    if (used && !unusedWh) exhaustedIn = r.start
  }

  const totals = { totalWh, batteryWh, existingWh: totalWh - batteryWh }
  if (crossing)
    return {
      amount: null,
      value: {
        ...totals,
        status: 'held' as const,
        crossing,
        first: null,
        tail: null,
        outside: null,
        unusedWh: null,
        exhaustedIn: null,
        amountAUD: null,
      },
    }
  const firstTier = describe(first, terms.firstAUDPerKWh)
  const excessTier = describe(tail, terms.tailAUDPerKWh)
  const outsideWindow = describe(outside, terms.outsideAUDPerKWh)
  const amount = firstTier.amount + excessTier.amount + outsideWindow.amount
  return {
    amount,
    value: {
      ...totals,
      status: 'priced' as const,
      crossing: null,
      first: firstTier.value,
      tail: excessTier.value,
      outside: outsideWindow.value,
      unusedWh,
      exhaustedIn,
      amountAUD: display(amount),
    },
  }
}

function accumulate(running: bigint | null, amount: bigint | null): bigint | null {
  return running === null || amount === null ? null : running + amount
}

function traceError(range: BillingRange, input: FlowTrace) {
  const start = Date.parse(range.start) / minuteMs
  const end = Date.parse(range.end) / minuteMs
  const { intervalMinutes, readings } = input
  if (readings.length * intervalMinutes !== end - start)
    return Error('Readings must cover the entire range')
  for (const [i, r] of readings.entries()) {
    if (Date.parse(r.start) !== (start + i * intervalMinutes) * minuteMs)
      return Error('Expected consecutive UTC readings at index ' + i)
    if ((r.gridToLoad || r.gridToBattery) && (r.solarToGrid || r.batteryToGrid))
      return Error('Opposing grid flows in reading ' + i)
  }
  return null
}

/**
 * Settle only the export side of a fixed trace. Return a reason if the trace cannot
 * support a daily split. The caller must check energy origin and export rights separately.
 */
export function settleExportBlock(
  rangeInput: BillingRange,
  clock: BlockTerms['clock'],
  termsInput: Block,
  traceInput: FlowTrace,
) {
  const range = billingRange.parse(rangeInput)
  const terms = block.parse(termsInput)
  const input = trace.parse(traceInput)
  if (traceError(range, input) || input.readings.some((r) => r.gridToLoad || r.gridToBattery))
    return 'invalid-export-trace'
  const timeline = calendar(range, blockTerms.shape.clock.parse(clock), input.intervalMinutes)
  if (typeof timeline === 'string') return 'incomplete-contract-day'
  const active = membership(terms)
  const days = []
  let credit = 0n
  for (const { date, from, to } of timeline.days) {
    const sale = direction('exports', terms, active, input, timeline.minutes, from, to)
    if (sale.value.status === 'held' || sale.amount === null) return 'unaligned-trace'
    days.push({ date, minutes: to - from, ...sale.value })
    credit += sale.amount
  }
  return { days, amountAUD: displayAUD(credit, denominator, 12) }
}

/**
 * Price fixed meter flows against explicit daily tiers. The order of readings determines
 * which energy earns the first rate. A dispatch cap alone cannot supply these prices.
 */
export function settleDailyBlocks(range: BillingRange, terms: BlockTerms, trace: FlowTrace) {
  return settleBlocksExact(range, terms, trace).settlement
}

/**
 * Retain the exact net fraction for terminal valuation. A held direction leaves the net
 * unknown. Serialise only the settlement, which contains no bigint values.
 */
export function settleBlocksExact(
  rangeInput: BillingRange,
  termsInput: BlockTerms,
  traceInput: FlowTrace,
) {
  const range = billingRange.parse(rangeInput)
  const terms = blockTerms.parse(termsInput)
  const input = trace.parse(traceInput)
  const invalid = traceError(range, input)
  if (invalid) throw invalid
  const { intervalMinutes } = input
  const { buying, selling, days: dates, minutes } = blockCalendar(range, terms, intervalMinutes)
  let cost: bigint | null = 0n
  let credit: bigint | null = 0n
  const days = []
  for (const { date, from, to } of dates) {
    const imports = direction('imports', terms.imports, buying, input, minutes, from, to)
    const exports = direction('exports', terms.exports, selling, input, minutes, from, to)
    days.push({ date, minutes: to - from, imports: imports.value, exports: exports.value })
    cost = accumulate(cost, imports.amount)
    credit = accumulate(credit, exports.amount)
  }
  const net = cost === null || credit === null ? null : cost - credit
  const settlement = {
    range,
    terms,
    intervalMinutes: input.intervalMinutes,
    days,
    importAUD: display(cost),
    exportCreditAUD: display(credit),
    netEnergyAUD: net === null ? null : displayAUD(net, denominator, 2),
  }
  return { settlement, net, denominator }
}
