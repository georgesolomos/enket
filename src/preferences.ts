import { z } from 'zod'

const consent = z.enum(['allow', 'decline', 'ask'])
export const preferences = z.object({
  operatingPreferences: z
    .object({
      vppParticipation: consent.optional(),
      marketExposure: consent.optional(),
      retailerControl: consent,
      gridCharging: consent,
      batteryExport: consent,
      willingness: z.array(z.enum(['manual', 'scheduled', 'dynamicAutomation'])),
    })
    .optional(),
  priorities: z.array(
    z.enum(['lowerDownside', 'higherSurplus', 'stableRates', 'reserveCoverage', 'simplerOperation']),
  ),
})

export type Preferences = z.infer<typeof preferences>
