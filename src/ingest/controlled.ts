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
