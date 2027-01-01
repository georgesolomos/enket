import { z } from 'zod'
import { preferences } from './preferences.ts'

const label = z.string().trim().min(1)
// Require a named zone so local tariff dates follow seasonal clock
// changes. Some Intl implementations also accept bare numeric offsets.
export const timeZone = label.refine((zone) => {
  try {
    new Intl.DateTimeFormat('en', { timeZone: zone })
    return !/^[+-]/.test(zone)
  } catch {
    return false
  }
}, 'Expected an IANA time zone')
const efficiency = z.number().positive().max(1)
const battery = z
  .object({
    usableWh: z.int().positive(),
    reserveWh: z.int().nonnegative(),
    maxChargeW: z.int().nonnegative(),
    maxDischargeW: z.int().nonnegative(),
    chargeEfficiency: efficiency,
    dischargeEfficiency: efficiency,
    gridChargingEnabled: z.boolean(),
    exportEnabled: z.boolean(),
  })
  .refine((b) => b.reserveWh <= b.usableWh, {
    path: ['reserveWh'],
    message: 'Reserve exceeds usable capacity',
  })

export const profile = preferences.extend({
  format: z.literal('enket.profile'),
  version: z.literal(1),
  site: z.object({
    postcode: z.string().regex(/^\d{4}$/),
    distributor: label.nullish(),
    networkTariff: label.nullish(),
    meterType: label.nullish(),
    smartMeter: z.boolean().nullish(),
    governmentFit: z.boolean().nullish(),
    totalInverterW: z.int().nonnegative().nullish(),
    timeZone,
    importLimitW: z.int().nonnegative().nullish(),
    exportLimitW: z.int().nonnegative().nullable(),
    solarPeakW: z.int().nonnegative(),
  }),
  battery: battery.nullable(),
})

export type Profile = z.infer<typeof profile>
