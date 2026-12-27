// Internal catalogue facts only. The private adapter verifies membership
// of the regulated standing offer before passing these to the worker.
// Electricity Retail Code ss 11A and 18, DMO 2026–27 table 10.1.
// See audit/sapn/study.md for the source links and reviewed scope.
import { z } from 'zod'

const terms = z.strictObject({
  distributor: z.enum([
    'Ausgrid',
    'Endeavour Energy',
    'Essential Energy',
    'Energex',
    'SA Power Networks',
  ]),
  // Only a separately verified retailer quantity can extend the guarantee.
  // Null leaves the treatment of consumption above the guarantee open.
  retailerDailyKWh: z.int().positive().nullable(),
})
export type SolarSharerTerms = z.infer<typeof terms>

export function solarSharerWindow(reviewed: SolarSharerTerms | null, localDate: string) {
  const offer = terms.safeParse(reviewed).data
  if (
    !offer ||
    !z.iso.date().safeParse(localDate).success ||
    localDate < '2026-07-01' ||
    localDate > '2027-06-30'
  )
    return null
  const minimumDailyKWh = 24
  const sa = offer.distributor === 'SA Power Networks'
  return {
    basis: 'solar-sharer-2026-27' as const,
    clock: 'LOCAL' as const,
    from: sa ? '12:00' : '11:00',
    until: sa ? '15:00' : '14:00',
    minimumDailyKWh,
    retailerDailyKWh: offer.retailerDailyKWh,
    dailyKWh: Math.max(minimumDailyKWh, offer.retailerDailyKWh ?? minimumDailyKWh),
  }
}
