// Internal catalogue facts only. The private adapter verifies membership
// of the regulated standing offer before passing these to the worker.
// Electricity Retail Code ss 11A and 18, DMO 2026–27 table 10.1.
// See audit/sapn/solar-sharer.md for the source links and reviewed scope.
import { z } from 'zod'

const terms = z.strictObject({
  distributor: z.enum([
    'Ausgrid',
    'Endeavour Energy',
    'Essential Energy',
    'Energex',
    'SA Power Networks',
  ]),
  // Only a separately verified daily quantity can extend the daily guarantee.
  retailerDailyKWh: z.int().positive().nullable(),
  // Averaging can cover higher-use days. Without the rest of the bill it
  // supplies neither a larger daily quantity nor a remaining balance.
  billingPeriodAverageKWhPerDay: z.int().positive().optional(),
  // Explicit retailer guidance about the shared tier. The household's
  // connection, eligibility and willingness to charge remain separate.
  retailerBatteryCharging: z.literal('included-in-primary-load').optional(),
})
export type SolarSharerTerms = z.infer<typeof terms>

// Inclusive local dates of the reviewed determination, shared with edition validation.
export const solarSharerPeriod = Object.freeze({ from: '2026-07-01', through: '2027-06-30' })

/**
 * Return the regional minimum and local hours for a covered date in 2026–27. The reference
 * can explain a clock discrepancy without proving that an offer qualifies.
 */
export function solarSharerReference(
  distributor: SolarSharerTerms['distributor'],
  localDate: string,
) {
  if (
    !terms.shape.distributor.safeParse(distributor).success ||
    !z.iso.date().safeParse(localDate).success ||
    localDate < solarSharerPeriod.from ||
    localDate > solarSharerPeriod.through
  )
    return null
  const minimumDailyKWh = 24
  const sa = distributor === 'SA Power Networks'
  return {
    basis: 'solar-sharer-2026-27' as const,
    clock: 'LOCAL' as const,
    from: sa ? '12:00' : '11:00',
    until: sa ? '15:00' : '14:00',
    minimumDailyKWh,
  }
}

/**
 * Apply the higher of the regional minimum and a verified retailer daily quantity. Keep
 * billing-period averages separate because the remaining balance depends on earlier use.
 * Return null outside the reviewed scope.
 */
export function solarSharerWindow(reviewed: SolarSharerTerms | null, localDate: string) {
  const offer = terms.safeParse(reviewed).data
  if (!offer) return null
  const reference = solarSharerReference(offer.distributor, localDate)
  if (!reference) return null
  const { minimumDailyKWh } = reference
  return {
    ...reference,
    retailerDailyKWh: offer.retailerDailyKWh,
    ...(offer.billingPeriodAverageKWhPerDay !== undefined && {
      billingPeriodAverageKWhPerDay: offer.billingPeriodAverageKWhPerDay,
    }),
    ...(offer.retailerBatteryCharging && {
      retailerBatteryCharging: offer.retailerBatteryCharging,
    }),
    dailyKWh: Math.max(minimumDailyKWh, offer.retailerDailyKWh ?? minimumDailyKWh),
  }
}
