import { z } from 'zod'
import { eveningLocalTime } from '../comparison/compare.ts'
import { requirements } from '../opportunities/screen.ts'
import { operation } from '../preferences.ts'
import { amount, basis, effort, hold, label, path } from './evidence.ts'

export const count = z.int().nonnegative()
const stored = z.number().nonnegative()
const cents = amount.regex(/^-?\d+\.\d{2}$/)
const date = z.iso.date()
const utc = z.iso.datetime()
const issues = z.array(label).min(1)
export const range = z.strictObject({ start: utc, end: utc, timeZone: label })
const window = z.strictObject({
  start: utc,
  end: utc,
  startMinute: count.max(1439),
  endMinute: count.max(1440),
  path,
  unitPrice: amount,
})
const common = { windows: z.array(window), minutes: count }
const stop = z.strictObject({
  ...common,
  status: z.enum(['unavailable', 'needs-confirmation']),
  reasons: issues,
})
const limits = { inverter: count, connection: count, allowance: count.optional() }
const bound = { wh: count, binding: z.array(label).min(1) }
const charge = z.strictObject({
  ...bound,
  storedWh: count,
  deliverableWh: count,
  limitsWh: z.strictObject({ ...limits, charger: count, headroom: count }),
})
const sale = z.strictObject({
  ...bound,
  limitsWh: z.strictObject({ ...limits, discharge: count, aboveReserve: count }),
})
const physical = { ...common, status: z.literal('physical-only'), reasons: issues }
export const day = z.strictObject({
  range,
  date,
  charge: z.union([
    stop,
    charge.extend({ ...common, status: z.literal('bounded') }),
    z.strictObject({ ...physical, physicalCeiling: charge }),
  ]),
  export: z.union([
    stop,
    sale.extend({ ...common, status: z.literal('bounded'), grossCreditAUD: amount }),
    z.strictObject({ ...physical, physicalCeiling: sale }),
  ]),
})

const localTime = z.literal(eveningLocalTime)
const selected = z.strictObject({
  path,
  unitPrice: amount,
  wh: count,
  solarWh: count,
  batteryWh: count,
})
const flows = {
  importedWh: count,
  exportedWh: count,
  freeGridChargeWh: count,
  freeHouseholdWh: count,
  minimumBatteryWh: stored,
  finalBatteryWh: stored,
  evening: z
    .strictObject({
      localTime,
      reserveWh: count,
      samples: z.array(z.strictObject({ date, at: utc, aboveReserveWh: count.nullable() })),
    })
    .nullable(),
}
const settled = {
  ...flows,
  selectedExport: selected.extend({ creditAUD: amount }).nullable(),
  bill: z.strictObject({
    supplyAUD: amount,
    importAUD: amount,
    exportCreditAUD: amount,
    totalAUD: cents,
  }),
}
// A run can lack a comparison price before or after settlement. A
// settled bill survives a missing terminal value, while an unsettled
// export carries its quantity and a null credit.
const unpriced = { status: z.literal('unpriced'), issues }
const infeasible = { status: z.literal('infeasible'), reason: label }
const result = z.union([
  z.strictObject({
    status: z.enum(['excluded', 'needs-confirmation']),
    code: z.enum(['missing-terms', 'revision-mismatch']).optional(),
  }),
  z.strictObject({ status: z.literal('unresolved'), issues, blockers: z.array(hold) }),
  z.strictObject({ ...infeasible, interval: count, shortfallWh: count }),
  z.strictObject({ ...infeasible, finalBatteryWh: stored }),
  z.strictObject({
    ...unpriced,
    ...flows,
    selectedExport: selected.extend({ creditAUD: z.null() }).nullable(),
  }),
  z.strictObject({ ...unpriced, ...settled }),
  z.strictObject({
    status: z.literal('modelled'),
    ...settled,
    terminalAdjustmentAUD: amount,
    comparisonAUD: cents,
  }),
])
export const run = z.strictObject({ scenarioId: label, result, differenceAUD: cents.nullable() })
const extreme = z.strictObject({ comparisonAUD: cents, scenarioIds: z.array(label).min(1) })
export const summary = z.strictObject({
  coverage: z.strictObject({
    modelled: count,
    total: count,
    missing: z.array(
      z.strictObject({
        scenarioId: label,
        status: z.enum(['excluded', 'needs-confirmation', 'unresolved', 'infeasible', 'unpriced']),
      }),
    ),
    incompatible: z.array(
      z.enum([
        'duration',
        'terminalValueAUDPerKWh',
        'intervalMinutes',
        'initialBatteryWh',
        'terminalMinimumWh',
      ]),
    ),
  }),
  range: z.strictObject({ worst: extreme, best: extreme }).nullable(),
  minimumEveningWh: count.nullable(),
})
const action = operation.or(z.literal('none')).nullable()
export const focus = z.discriminatedUnion('priority', [
  z.strictObject({ priority: z.literal('lowerDownside'), worst: extreme.nullable() }),
  z.strictObject({ priority: z.literal('higherSurplus'), best: extreme.nullable() }),
  z.strictObject({
    priority: z.literal('reserveCoverage'),
    localTime,
    minimumAboveReserveWh: count.nullable(),
  }),
  z.strictObject({
    priority: z.literal('stableRates'),
    fixed: z.boolean().nullable(),
    variationPresent: z.boolean(),
    imports: basis,
    exports: basis,
  }),
  z.strictObject({
    priority: z.literal('simplerOperation'),
    requirements: requirements.nullable(),
    gridCharge: action,
    batteryExport: action,
    effort,
  }),
])
