import { z } from 'zod'
import { maxTraceMinutes } from '../billing/schedule.ts'
import { minuteMs, minutesPerDay } from '../billing/clock.ts'

const wh = z.int().nonnegative()
const price = z.string().regex(/^-?\d+(?:\.\d{1,18})?$/)
const positivePrice = price.refine((v) => !v.startsWith('-') && /[1-9]/.test(v))
const label = z.string().trim().min(1)
const series = z.array(wh).min(1).max(maxTraceMinutes)

// AC-side household demand and available solar before dispatch. Both series
// start at the same UTC instant, including across a change of contract clock.
export const scenario = z
  .strictObject({
    id: label,
    label,
    provenance: label,
    start: z.iso.datetime().refine((t) => Date.parse(t) % minuteMs === 0 && !/\.\d*[1-9]/.test(t)),
    intervalMinutes: z.int().positive().max(minutesPerDay),
    loadWh: series,
    solarWh: series,
    // Source array and optional evidence of available AC output before the
    // shared inverter constraint. Keep the origin in scenario provenance.
    solarBasis: z
      .strictObject({
        arrayPeakW: z.int().positive(),
        maxAvailableACW: z.int().positive().optional(),
        // Optional weather provenance. Never use this instant to select tariffs.
        sourceStart: z.iso.datetime().optional(),
      })
      .optional(),
    initialBatteryWh: wh,
    terminalMinimumWh: wh,
    terminalValueAUDPerKWh: positivePrice.optional(),
  })
  .refine((s) => s.loadWh.length === s.solarWh.length, 'Load and solar lengths differ')
  .refine(
    (s) => s.loadWh.length * s.intervalMinutes <= maxTraceMinutes,
    'Scenario exceeds billing horizon',
  )

export type Scenario = z.infer<typeof scenario>

/**
 * Derive the exclusive end from elapsed intervals. The site time zone locates tariff
 * boundaries without changing the trace duration.
 */
export function scenarioRange(trace: Scenario, timeZone: string) {
  const duration = trace.loadWh.length * trace.intervalMinutes * minuteMs
  return {
    start: trace.start,
    end: new Date(Date.parse(trace.start) + duration).toISOString(),
    timeZone,
  }
}

/**
 * Flag a mismatched array or an implausible AC reading. Clipping to the inverter rating
 * could conceal a trace from a different installation.
 */
export function solarIssue(trace: Scenario, sitePeakW: number) {
  const { solarBasis, intervalMinutes, solarWh } = trace
  if (solarBasis && solarBasis.arrayPeakW !== sitePeakW)
    return `Solar trace is for a ${solarBasis.arrayPeakW} W array. Supply a trace for the ${sitePeakW} W site.`
  const explicit = solarBasis?.maxAvailableACW
  const watts = explicit ?? sitePeakW
  // Round up once to allow whole Wh readings at the edge of an interval.
  const maxWh = Number((BigInt(watts) * BigInt(intervalMinutes) + 59n) / 60n)
  const i = solarWh.findIndex((wh) => wh > maxWh)
  if (i === -1) return null
  const reading = `Solar interval ${i} has ${solarWh[i]} Wh over ${intervalMinutes} minutes. `
  return (
    reading +
    (explicit === undefined
      ? `Above the ${watts} W array rating. Confirm the source array and maximum available AC power.`
      : `Check the trace against its stated ${watts} W maximum available AC power.`)
  )
}

const charge = z.strictObject({ targetWh: wh, maxAUDPerKWh: price })
const selfConsumption = z.strictObject({ kind: z.literal('self-consumption') })
const scheduled = z.strictObject({ kind: z.literal('scheduled'), charge })
const selective = z.strictObject({
  kind: z.literal('selective-export'),
  keepWh: wh,
  charge: charge.nullable(),
})
export const policy = z.discriminatedUnion('kind', [selfConsumption, scheduled, selective])
export type Policy = z.infer<typeof policy>

// A window can cross a tier boundary within one reading. The next Wh determines the
// applicable price even when the clock stays in the same band.
export const blockPolicy = z.discriminatedUnion('kind', [
  selfConsumption,
  scheduled,
  selective.extend({ minAUDPerKWh: positivePrice }),
])
