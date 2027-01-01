import { z } from 'zod'

// CDR EnergyPlanControlledLoad v3 detail, 1 January 2027. The optional
// daily fee belongs to the circuit. Absence does not prove zero cost.
// https://consumerdatastandardsaustralia.github.io/standards/#energy-apis
const amount = z.string().regex(/^\d{1,12}(?:\.\d{1,18})?$/)
const circuit = z.object({
  rateBlockUType: z.literal('singleRate'),
  timeOfUseRates: z.never().optional(),
  startDate: z.iso.date().optional(),
  endDate: z.iso.date().optional(),
  singleRate: z.object({
    dailySupplyCharge: amount.optional(),
    rates: z.tuple([
      z.strictObject({
        unitPrice: amount,
        measureUnit: z.literal('KWH').optional(),
      }),
    ]),
  }),
})

/**
 * Extract each separately metered observation in source order, in AUD/day
 * and AUD/kWh before GST. Retain dates even when ended. Never add circuits
 * together or make their energy available to general use or battery timers.
 */
export function controlledRates(value: unknown) {
  if (!Array.isArray(value) || !value.length) return null
  return value.map((raw: unknown, index) => {
    const parsed = circuit.safeParse(raw)
    if (!parsed.success) return { index, rate: null }
    const { startDate, endDate, singleRate } = parsed.data
    if (startDate && endDate && startDate > endDate) return { index, rate: null }
    const { unitPrice, measureUnit } = singleRate.rates[0]
    return {
      index,
      rate: {
        from: startDate ?? null,
        through: endDate ?? null,
        supplyAUD: singleRate.dailySupplyCharge ?? null,
        unitPrice,
        defaultKWh: measureUnit === undefined,
      },
    }
  })
}

// Only the overnight part is consumed in the automatic household.
// Check every contract half-hour overlapping local midnight to 04:00,
// on a local clock. Fixed clocks need a site-specific date conversion.
const timed = z
  .array(
    z.object({
      rateBlockUType: z.literal('timeOfUseRates'),
      singleRate: z.never().optional(),
      startDate: z.iso.date().optional(),
      endDate: z.iso.date().optional(),
      timeOfUseRates: z.tuple([
        z.object({
          dailySupplyCharge: amount,
          rates: z.tuple([
            z.strictObject({ unitPrice: amount, measureUnit: z.literal('KWH').optional() }),
          ]),
          timeOfUse: z
            .array(
              z.object({
                days: z
                  .array(z.enum(['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']))
                  .length(7)
                  .refine((d) => new Set(d).size === 7),
                startTime: z.string().regex(/^(?:[01]\d|2[0-3]):(?:00|30)$/),
                endTime: z.string().regex(/^(?:[01]\d|2[0-3]):(?:00|29|30|59)$/),
              }),
            )
            .min(1),
        }),
      ]),
    }),
  )
  .min(1)
/** Identify one dedicated rate covering the overnight example every day.
 * No meter fee can be missing, doubled, or inferred from a second band. */
export function overnightRate(value: unknown, clock: unknown) {
  const entries = timed.safeParse(value).data
  if (!entries || clock !== 'LOCAL') return
  const chosen = new Set<number>()
  for (let minute = 15; minute < 240; minute += 30) {
    const time = '0' + Math.floor(minute / 60) + ':' + (minute % 60)
    const matches = entries.flatMap((e, index) =>
      e.timeOfUseRates[0].timeOfUse.flatMap((w) => {
        const { startTime: a, endTime: b } = w
        if (a === b) return []
        return (a < b ? a <= time && time < b : a <= time || time < b) ? [index] : []
      }),
    )
    if (matches.length !== 1) return
    chosen.add(matches[0]!)
  }
  if (chosen.size !== 1 || entries.some((e) => /[1-9]/.test(e.timeOfUseRates[0].dailySupplyCharge)))
    return
  const [index] = chosen
  const entry = entries[index!]!
  const { dailySupplyCharge, rates } = entry.timeOfUseRates[0]
  return {
    index: index!,
    rate: {
      from: entry.startDate ?? null,
      through: entry.endDate ?? null,
      supplyAUD: dailySupplyCharge,
      unitPrice: rates[0].unitPrice,
      defaultKWh: rates[0].measureUnit === undefined,
    },
  }
}
