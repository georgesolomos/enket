import { z } from 'zod'
import { clockSpans, iso, minuteMs } from './clock.ts'
import { displayAUD, priceUnits, scale } from './money.ts'
import { billingRange, type BillingRange } from './schedule.ts'

const wh = z.int().nonnegative()
const price = z.string().regex(/^-?\d+(?:\.\d{1,18})?$/)
const window = z
  .strictObject({
    startMinute: z.int().min(0).max(1439),
    endMinute: z.int().min(1).max(1440),
  })
  .refine((w) => w.startMinute < w.endMinute, 'Split overnight windows at midnight')

// One shared daily allowance per direction. All three prices are complete
// rates. An inclusive incentive replaces the base credit for its first Wh.
const block = z.strictObject({
  windows: window.array().min(1).max(1440),
  dailyWh: wh,
  firstAUDPerKWh: price,
  tailAUDPerKWh: price,
  outsideAUDPerKWh: price,
})
const contract = z.strictObject({
  kind: z.literal('synthetic-daily-blocks'),
  clock: z.enum(['LOCAL', 'AEST']),
  imports: block,
  exports: block,
})
type Block = z.infer<typeof block>
export type BlockTerms = z.infer<typeof contract>

const trace = z.strictObject({
  intervalMinutes: z.int().positive().max(1440),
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
    .max(367 * 1440),
})
export type FlowTrace = z.infer<typeof trace>

function add(a: number, b: number) {
  const total = a + b
  if (!Number.isSafeInteger(total)) throw Error('Energy exceeds safe whole Wh')
  return total
}

function membership(terms: Block) {
  const active = new Uint8Array(1440)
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
function calendar(range: BillingRange, clock: BlockTerms['clock'], input: FlowTrace) {
  const start = Date.parse(range.start) / minuteMs
  const end = Date.parse(range.end) / minuteMs
  const { intervalMinutes, readings } = input
  if (readings.length * intervalMinutes !== end - start)
    throw Error('Readings must cover the entire range')
  for (const [i, r] of readings.entries()) {
    if (Date.parse(r.start) !== (start + i * intervalMinutes) * minuteMs)
      throw Error('Expected consecutive UTC readings at index ' + i)
    if ((r.gridToLoad || r.gridToBattery) && (r.solarToGrid || r.batteryToGrid))
      throw Error('Opposing grid flows in reading ' + i)
  }
  const minutes = new Uint16Array(end - start)
  const days: { date: string; from: number; to: number }[] = []
  for (const span of clockSpans(start, end, clock, range.timeZone)) {
    const offset = span.midnight - start
    const from = offset + span.startMinute
    const to = offset + span.endMinute
    if (
      (from === 0 && span.startMinute !== 0) ||
      (to === minutes.length && span.endMinute !== 1440)
    )
      throw Error('Daily blocks require complete contract days')
    for (let i = from; i < to; i++) minutes[i] = i - offset
    const previous = days.at(-1)
    if (previous?.date === span.date) previous.to = to
    else {
      if (from % intervalMinutes)
        throw Error('Align readings to contract midnight at ' + iso(start + from))
      days.push({ date: span.date, from, to })
    }
  }
  return { days, minutes }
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
  const first = bucket(),
    tail = bucket(),
    outside = bucket()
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
    // Only this reading can compete for the remaining Wh. Later PV or
    // household demand cannot take back a previously consumed allowance.
    const used = Math.min(unusedWh, volume)
    const min = Math.max(0, used - existing)
    const max = Math.min(used, battery)
    allocate(first, used, min, max)
    allocate(tail, volume - used, battery - max, battery - min)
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
  const a = describe(first, terms.firstAUDPerKWh)
  const b = describe(tail, terms.tailAUDPerKWh)
  const c = describe(outside, terms.outsideAUDPerKWh)
  const amount = a.amount + b.amount + c.amount
  return {
    amount,
    value: {
      ...totals,
      status: 'priced' as const,
      crossing: null,
      first: a.value,
      tail: b.value,
      outside: c.value,
      unusedWh,
      exhaustedIn,
      amountAUD: display(amount),
    },
  }
}

function accumulate(running: bigint | null, amount: bigint | null): bigint | null {
  return running === null || amount === null ? null : running + amount
}

// A fixed-flow experiment. Never infer a block, a battery action or an
// entitlement from a captured offer, a review note or a dispatch cap.
export function settleDailyBlocks(
  rangeInput: BillingRange,
  termsInput: BlockTerms,
  traceInput: FlowTrace,
) {
  const range = billingRange.parse(rangeInput)
  const terms = contract.parse(termsInput)
  const input = trace.parse(traceInput)
  const buying = membership(terms.imports)
  const selling = membership(terms.exports)
  const timeline = calendar(range, terms.clock, input)
  let cost: bigint | null = 0n
  let credit: bigint | null = 0n
  const days = []
  for (const { date, from, to } of timeline.days) {
    const imports = direction('imports', terms.imports, buying, input, timeline.minutes, from, to)
    const exports = direction('exports', terms.exports, selling, input, timeline.minutes, from, to)
    days.push({ date, minutes: to - from, imports: imports.value, exports: exports.value })
    cost = accumulate(cost, imports.amount)
    credit = accumulate(credit, exports.amount)
  }
  return {
    range,
    terms,
    intervalMinutes: input.intervalMinutes,
    days,
    importAUD: display(cost),
    exportCreditAUD: display(credit),
    netEnergyAUD:
      cost === null || credit === null ? null : displayAUD(cost - credit, denominator, 2),
  }
}
